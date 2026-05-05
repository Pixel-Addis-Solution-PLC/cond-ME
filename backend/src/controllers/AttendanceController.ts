import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { AttendanceRecord } from "../entities/AttendanceRecord";
import { z } from "zod";

const recordSchema = z.object({
  no: z.number(),
  name: z.string().min(1),
  gender: z.string().optional(),
  age: z.number().optional(),
  disabilityStatus: z.string().optional(),
  responsibility: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  signature: z.string().optional(),
  remark: z.string().optional(),
  organization: z.string().optional(),
});

export class AttendanceController {
  private recordRepo = AppDataSource.getRepository(AttendanceRecord);

  async getRecordsByNode(req: Request, res: Response) {
    try {
      const nodeId = req.params.nodeId as string;
      const records = await this.recordRepo.find({
        where: { nodeId: nodeId as any },
        order: { no: "ASC" },
      });
      return res.json(records);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async upsertRecordsByNode(req: Request, res: Response) {
    try {
      const nodeId = req.params.nodeId as string;
      const rows = z.array(recordSchema).parse(req.body);

      // Simple bulk upsert: delete existing and re-insert
      await this.recordRepo.delete({ nodeId: nodeId as any });
      const records = rows.map((r) => this.recordRepo.create({ ...r, nodeId } as any));
      const result = await this.recordRepo.save(records as any[]);
      return res.json(result);
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: e.issues });
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getAggregateReports(req: Request, res: Response) {
    try {
      const { projectId, nodeId } = req.query;
      
      let query = this.recordRepo.createQueryBuilder("record")
        .leftJoinAndSelect("record.node", "node")
        .leftJoin("node.project", "project");

      if (nodeId) {
        query = query.where("record.nodeId = :nodeId", { nodeId });
      } else if (projectId) {
        query = query.where("node.projectId = :projectId", { projectId });
      }

      // Dynamic Attribute Filters
      const { filters } = req.query;
      if (filters) {
        try {
          const parsedFilters = JSON.parse(filters as string);
          parsedFilters.forEach((filter: any, index: number) => {
            const { field, operator, value } = filter;
            if (!field || !operator) return;

            // Map field names to database columns
            let dbField = "";
            if (field === "gender") dbField = "record.gender";
            else if (field === "disabilityStatus") dbField = "record.disabilityStatus";
            else if (field === "metadata.activityTypes") dbField = "node.metadata"; // We'll handle this with JSON functions if possible, or post-filtering
            else return;

            const paramName = `val${index}`;
            
            if (field === "metadata.activityTypes") {
                // SQLite/Postgres JSON check
                query = query.andWhere(`node.metadata LIKE :${paramName}`, { [paramName]: `%${value}%` });
            } else {
                switch (operator) {
                  case "equal": query = query.andWhere(`${dbField} = :${paramName}`, { [paramName]: value }); break;
                  case "not_equal": query = query.andWhere(`${dbField} != :${paramName}`, { [paramName]: value }); break;
                  case "contains": query = query.andWhere(`${dbField} LIKE :${paramName}`, { [paramName]: `%${value}%` }); break;
                }
            }
          });
        } catch (e) {
          console.error("Filter parse error", e);
        }
      }

      const records = await query.getMany();
      console.log(`Aggregating ${records.length} records...`);
      if (records.length > 0) {
         console.log("Sample record node:", JSON.stringify(records[0].node, null, 2));
      }

      // Aggregate data
      const stats = {
        gender: { Male: 0, Female: 0 },
        age: { "Under 30": 0, "30 and Above": 0 },
        disability: { None: 0, Visual: 0, Mental: 0, Physical: 0, Hearing: 0, "Speech/Other": 0 },
        organization: {} as Record<string, number>,
        activityType: {} as Record<string, number>,
        total: records.length,
        scope: nodeId ? "activity" : projectId ? "project" : "global"
      };

      records.forEach((r, idx) => {
        // Gender
        if (r.gender && (stats.gender as any)[r.gender] !== undefined) (stats.gender as any)[r.gender]++;
        
        // Age
        if (r.age) {
          if (r.age < 30) stats.age["Under 30"]++;
          else stats.age["30 and Above"]++;
        }

        // Disability
        if (r.disabilityStatus && (stats.disability as any)[r.disabilityStatus] !== undefined) (stats.disability as any)[r.disabilityStatus]++;

        // Organization
        if (r.organization) {
          stats.organization[r.organization] = (stats.organization[r.organization] || 0) + 1;
        }

        // Activity Type
        let nodeMetadata = (r as any).node?.metadata;
        if (typeof nodeMetadata === "string") {
           try { nodeMetadata = JSON.parse(nodeMetadata); } catch(e) { nodeMetadata = null; }
        }

        if (idx < 5) {
           console.log(`Record ${idx} node metadata:`, nodeMetadata);
        }
        if (nodeMetadata) {
           const types = nodeMetadata.activityTypes || nodeMetadata.activityType;
           if (types) {
              (Array.isArray(types) ? types : [types]).forEach((t: string) => {
                 stats.activityType[t] = (stats.activityType[t] || 0) + 1;
              });
           }
        }
      });
      
      console.log("Aggregated activityType stats:", stats.activityType);

      return res.json(stats);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
