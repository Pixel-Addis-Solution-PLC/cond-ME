import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { LogframeNode, LogframeNodeType } from "../entities/LogframeNode";
import { Indicator, IndicatorDataType, IndicatorDirection } from "../entities/Indicator";
import { z } from "zod";
import { IsNull } from "typeorm";
import { Readable } from "stream";
import csvParser from "csv-parser";

const nodeSchema = z.object({
  projectId: z.string().uuid(),
  parentId: z.string().uuid().optional().nullable(),
  type: z.nativeEnum(LogframeNodeType),
  code: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  order: z.number().optional().default(0),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

export class LogframeController {
  private nodeRepository = AppDataSource.getRepository(LogframeNode);
  private indicatorRepository = AppDataSource.getRepository(Indicator);

  async getOne(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const node = await this.nodeRepository.findOne({
        where: { id },
        relations: ["indicators"],
      });
      
      if (!node) return res.status(404).json({ message: "Node not found" });
      return res.json(node);
    } catch (error) {
      console.error("Error fetching logframe node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getTree(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId as string;
      
      const nodes = await this.nodeRepository.find({
        where: { projectId },
        order: { order: "ASC" },
        relations: ["indicators"],
      });

      const buildTree = (parentId: string | null = null): any[] => {
        return nodes
          .filter(node => node.parentId === parentId)
          .map(node => ({
            ...node,
            children: buildTree(node.id)
          }));
      };

      const tree = buildTree(null);
      return res.json(tree);
    } catch (error) {
      console.error("Error fetching logframe tree:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = nodeSchema.parse(req.body);
      const node = this.nodeRepository.create(validatedData as any);
      const result = await this.nodeRepository.save(node);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async generateTemplate(req: Request, res: Response) {
    try {
      const headers = [
        "Type",
        "ParentCode",
        "Code",
        "Title",
        "Baseline",
        "Target",
        "Unit",
        "Frequency",
        "DataType"
      ];
      
      const sampleRows = [
        ["GOAL", "", "G1", "Reduce regional poverty and increase socio-economic resilience", "", "", "", "", ""],
        ["OUTCOME", "G1", "OC1", "Increased access to quality primary education", "", "", "", "", ""],
        ["INDICATOR", "OC1", "", "% of youth completing primary education", "45", "85", "%", "Annual", "PERCENTAGE"],
        ["OUTPUT", "OC1", "OP1", "New eco-friendly schools constructed and equipped", "", "", "", "", ""],
        ["INDICATOR", "OP1", "", "Number of classrooms built", "0", "12", "Classrooms", "Quarterly", "NUMBER"],
        ["ACTIVITY", "OP1", "A1", "Site selection and environmental impact assessment", "", "", "", "", ""],
      ];

      const csvContent = [
        headers.join(","),
        ...sampleRows.map(row => row.join(","))
      ].join("\n");

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", 'attachment; filename="logframe_template.csv"');
      return res.send(csvContent);
    } catch (error) {
      console.error("Error generating template:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async importNodes(req: Request, res: Response) {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const projectId = req.params.projectId as string;
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });

      const results: any[] = [];
      const stream = Readable.from(req.file.buffer);

      await new Promise((resolve, reject) => {
        stream
          .pipe(csvParser())
          .on("data", (data) => results.push(data))
          .on("end", resolve)
          .on("error", reject);
      });

      console.log(`Starting import for project ${projectId}. Total rows: ${results.length}`);

      const codeToIdMap = new Map<string, string>();
      let lastCreatedNodeId: string | null = null;

      for (let i = 0; i < results.length; i++) {
        const row = results[i];
        const { Type, ParentCode, Code, Title, Baseline, Target, Unit, Frequency, DataType } = row;

        if (!Type || !Title) {
          console.warn(`Skipping invalid row ${i + 1}: Missing Type or Title`);
          continue;
        }

        if (Type.toUpperCase() === "INDICATOR") {
          let parentNodeId = lastCreatedNodeId;
          if (ParentCode && codeToIdMap.has(ParentCode)) {
            parentNodeId = codeToIdMap.get(ParentCode)!;
          }

          if (!parentNodeId) {
            console.warn(`Skipping indicator row ${i + 1}: No parent node found`);
            continue;
          }

          const indicator = this.indicatorRepository.create({
            nodeId: parentNodeId,
            name: Title,
            baselineValue: parseFloat(Baseline) || 0,
            targetValue: parseFloat(Target) || 0,
            unit: Unit || "",
            frequency: Frequency || "Quarterly",
            dataType: (DataType?.toUpperCase() as any) || IndicatorDataType.NUMBER,
            direction: IndicatorDirection.INCREASING
          });
          await queryRunner.manager.save(Indicator, indicator);
        } else {
          let parentId = null;
          if (ParentCode && codeToIdMap.has(ParentCode)) {
            parentId = codeToIdMap.get(ParentCode);
          }

          const node = this.nodeRepository.create({
            projectId,
            parentId,
            type: (Type.toUpperCase() as LogframeNodeType),
            code: Code || "",
            title: Title,
            order: i,
            metadata: {}
          });

          const savedNode = await queryRunner.manager.save(LogframeNode, node);
          if (Code) codeToIdMap.set(Code, savedNode.id);
          lastCreatedNodeId = savedNode.id;
        }
      }

      await queryRunner.commitTransaction();
      console.log(`Import completed successfully for project ${projectId}`);
      return res.json({ message: "Import successful", count: results.length });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error("Import failed:", error);
      return res.status(500).json({ message: "Import failed", error: String(error) });
    } finally {
      await queryRunner.release();
    }
  }

  async duplicateNode(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { title, code, includeItems } = req.body;
      
      const sourceNode = await this.nodeRepository.findOneBy({ id });
      if (!sourceNode) return res.status(404).json({ message: "Source node not found" });

      const metadata: Record<string, any> = {};
      if (sourceNode.metadata) {
        if (includeItems.includes("Assignee")) metadata.assignee = sourceNode.metadata.assignee;
        if (includeItems.includes("Locations")) metadata.locations = sourceNode.metadata.locations;
        if (includeItems.includes("Coordinates")) metadata.coordinates = sourceNode.metadata.coordinates;
        if (includeItems.includes("Activity Types")) metadata.activityTypes = sourceNode.metadata.activityTypes;
        if (includeItems.includes("Responsible(s)")) metadata.responsible = sourceNode.metadata.responsible;
        if (includeItems.includes("Status and statuses history")) metadata.status = sourceNode.metadata.status;
      }

      const newNode = this.nodeRepository.create({
        projectId: sourceNode.projectId,
        parentId: sourceNode.parentId,
        type: sourceNode.type,
        code: code || sourceNode.code,
        title: title || `${sourceNode.title} (Copy)`,
        order: sourceNode.order + 1,
        metadata
      });

      const result = await this.nodeRepository.save(newNode);
      return res.status(201).json(result);
    } catch (error) {
      console.error("Error duplicating node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async addComment(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { text, author } = z.object({
        text: z.string().min(1),
        author: z.string().min(1)
      }).parse(req.body);

      const node = await this.nodeRepository.findOneBy({ id });
      if (!node) return res.status(404).json({ message: "Node not found" });

      const comments = node.metadata?.comments || [];
      const newComment = {
        id: Math.random().toString(36).substring(2, 11),
        text,
        author,
        createdAt: new Date().toISOString()
      };

      node.metadata = {
        ...node.metadata,
        comments: [...comments, newComment]
      };

      await this.nodeRepository.save(node);
      return res.json(newComment);
    } catch (error) {
      console.error("Error adding comment:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getComments(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const node = await this.nodeRepository.findOneBy({ id });
      if (!node) return res.status(404).json({ message: "Node not found" });

      const comments = node.metadata?.comments || [];
      return res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async reorder(req: Request, res: Response) {
    try {
      const { nodeId, parentId, newOrder } = z.object({
        nodeId: z.string().uuid(),
        parentId: z.string().uuid().nullable(),
        newOrder: z.number(),
      }).parse(req.body);

      const node = await this.nodeRepository.findOneBy({ id: nodeId });
      if (!node) return res.status(404).json({ message: "Node not found" });

      node.parentId = parentId;
      node.order = newOrder;
      await this.nodeRepository.save(node);

      return res.json({ message: "Node reordered successfully" });
    } catch (error) {
      console.error("Error reordering node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const data = req.body;

      const node = await this.nodeRepository.findOneBy({ id });
      if (!node) return res.status(404).json({ message: "Node not found" });

      // Partial update node properties
      if (data.title !== undefined) node.title = data.title;
      if (data.code !== undefined) node.code = data.code;
      if (data.parentId !== undefined) node.parentId = data.parentId;
      if (data.order !== undefined) node.order = data.order;
      if (data.type !== undefined) node.type = data.type;
      
      // Merge or overwrite metadata
      if (data.metadata !== undefined) {
        node.metadata = {
          ...(node.metadata || {}),
          ...data.metadata
        };
      }

      const result = await this.nodeRepository.save(node);
      return res.json(result);
    } catch (error) {
      console.error("Error updating logframe node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      await this.nodeRepository.delete(id);
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting logframe node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
