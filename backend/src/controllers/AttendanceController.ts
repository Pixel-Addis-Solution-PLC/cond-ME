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
        .leftJoin("record.node", "node")
        .leftJoin("node.project", "project");

      if (nodeId) {
        // Activity-specific: filter by nodeId directly
        query = query.where("record.nodeId = :nodeId", { nodeId });
      } else if (projectId) {
        // Project-specific: filter by project
        query = query.where("node.projectId = :projectId", { projectId });
      }
      // else: global — no filter

      const records = await query.getMany();

      // Aggregate data
      const stats = {
        gender: { Male: 0, Female: 0 },
        age: { "Under 30": 0, "30 and Above": 0 },
        disability: { None: 0, Visual: 0, Mental: 0, Physical: 0, Hearing: 0, "Speech/Other": 0 },
        organization: {} as Record<string, number>,
        total: records.length,
        scope: nodeId ? "activity" : projectId ? "project" : "global"
      };

      records.forEach(r => {
        // Gender
        if (r.gender && (stats.gender as any)[r.gender] !== undefined) (stats.gender as any)[r.gender]++;
        
        // Age
        if (r.age) {
          if (r.age < 30) stats.age["Under 30"]++;
          else stats.age["30 and Above"]++;
        }

        // Disability
        if (r.disabilityStatus && (stats.disability as any)[r.disabilityStatus] !== undefined) (stats.disability as any)[r.disabilityStatus]++;

        // Organization (responsibility field)
        if (r.responsibility) {
          stats.organization[r.responsibility] = (stats.organization[r.responsibility] || 0) + 1;
        }
      });

      return res.json(stats);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
