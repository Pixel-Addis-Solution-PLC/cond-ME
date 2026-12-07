import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { LogframeNode, LogframeNodeType, MeasuringUnit } from "../entities/LogframeNode";
import { ActivityDisaggregation } from "../entities/ActivityDisaggregation";
import { Indicator, IndicatorDataType, IndicatorDirection } from "../entities/Indicator";
import { Project } from "../entities/Project";
import { User } from "../entities/User";
import { sendActivityCompletedEmail, sendActivityAssignedEmail } from "../services/emailService";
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
  /** Activity measuring unit / target — must be accepted on create (was stripped by Zod before). */
  unit: z.nativeEnum(MeasuringUnit).optional().nullable(),
  targetValue: z.coerce.number().optional().nullable(),
  actualValue: z.coerce.number().optional().nullable(),
});

export class LogframeController {
  private nodeRepository = AppDataSource.getRepository(LogframeNode);
  private indicatorRepository = AppDataSource.getRepository(Indicator);
  private disaggregationRepository = AppDataSource.getRepository(ActivityDisaggregation);

  /** Avoid stale trees/nodes after creates or deletes (proxies/CDNs may cache GET). */
  private noStoreJson(res: Response) {
    res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
  }

  async getOne(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const node = await this.nodeRepository.findOne({
        where: { id },
        relations: ["indicators", "disaggregations"],
      });
      
      if (!node) return res.status(404).json({ message: "Node not found" });
      this.noStoreJson(res);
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
        relations: ["indicators", "disaggregations"],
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
      this.noStoreJson(res);
      return res.json(tree);
    } catch (error) {
      console.error("Error fetching logframe tree:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = nodeSchema.parse(req.body);
      const node = Object.assign(new LogframeNode(), validatedData);
      const result = await this.nodeRepository.save(node);

      // Send assignment notification for new activities with responsibles
      if (result.type === LogframeNodeType.ACTIVITY) {
        this.sendAssignmentNotification(result).catch((err: unknown) =>
          console.error("[Notifications] Failed to send assignment email:", err)
        );
      }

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
        "BaselineDate",
        "Target",
        "Unit",
        "Frequency",
        "DataType",
        "Direction",
        "Description"
      ];
      
      const sampleRows = [
        ["GOAL", "", "G1", "Reduce regional poverty and increase socio-economic resilience", "", "", "", "", "", "", "", "Main goal for poverty reduction"],
        ["OUTCOME", "G1", "OC1", "Increased access to quality primary education", "", "", "", "", "", "", "", "Education outcome"],
        ["INDICATOR", "OC1", "", "% of youth completing primary education", "45", "2024-01-01", "85", "%", "Annual", "PERCENTAGE", "INCREASING", "Percentage of youth aged 12-18 completing primary education"],
        ["OUTPUT", "OC1", "OP1", "New eco-friendly schools constructed and equipped", "", "", "", "", "", "", "", "School construction output"],
        ["INDICATOR", "OP1", "", "Number of classrooms built", "0", "2024-01-01", "12", "Classrooms", "Quarterly", "NUMBER", "INCREASING", "Total number of new classrooms constructed"],
        ["ACTIVITY", "OP1", "A1", "Site selection and environmental impact assessment", "", "", "", "", "", "", "", "Initial site assessment activity"],
      ];

      const csvContent = [
        headers.join(","),
        ...sampleRows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      ].join("\n");

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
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
        const { Type, ParentCode, Code, Title, Baseline, BaselineDate, Target, Unit, Frequency, DataType, Direction, Description } = row;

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

          const metadata: any = {};
          if (BaselineDate) metadata.baselineDate = BaselineDate;

          const indicator = this.indicatorRepository.create({
            nodeId: parentNodeId,
            name: Title,
            baselineValue: parseFloat(Baseline) || 0,
            targetValue: parseFloat(Target) || 0,
            unit: Unit || "",
            frequency: Frequency || "Quarterly",
            dataType: (DataType?.toUpperCase() as any) || IndicatorDataType.NUMBER,
            direction: (Direction?.toUpperCase() as any) || IndicatorDirection.INCREASING,
            description: Description || "",
            metadata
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

  async exportNodes(req: Request, res: Response) {
    try {
      const projectId = req.params.projectId as string;
      
      const nodes = await this.nodeRepository.find({
        where: { projectId },
        order: { order: "ASC" },
        relations: ["indicators", "project"],
      });

      if (nodes.length === 0) {
        return res.status(404).json({ message: "No data found for this project" });
      }

      const rows: string[][] = [];
      const headers = [
        "Type",
        "ParentCode",
        "Code",
        "Title",
        "Baseline",
        "BaselineDate",
        "Target",
        "Unit",
        "Frequency",
        "DataType",
        "Direction",
        "Description"
      ];
      rows.push(headers);

      const nodeCodeMap = new Map<string, string>();
      nodes.forEach(node => {
        if (node.code) nodeCodeMap.set(node.id, node.code);
      });

      const processNode = (node: LogframeNode) => {
        const parentCode = node.parentId ? nodeCodeMap.get(node.parentId) || "" : "";
        rows.push([
          node.type,
          parentCode,
          node.code || "",
          node.title,
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          ""
        ]);

        if (node.indicators && node.indicators.length > 0) {
          node.indicators.forEach(indicator => {
            rows.push([
              "INDICATOR",
              node.code || "",
              "",
              indicator.name,
              String(indicator.baselineValue || 0),
              indicator.metadata?.baselineDate || "",
              String(indicator.targetValue || 0),
              indicator.unit || "",
              indicator.frequency || "Quarterly",
              indicator.dataType || "NUMBER",
              indicator.direction || "INCREASING",
              indicator.description || ""
            ]);
          });
        }
      };

      nodes.forEach(processNode);

      const csvContent = rows.map(row => 
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      ).join("\n");

      const projectName = nodes[0]?.project?.title || "project";
      const sanitizedName = projectName.replace(/[^a-zA-Z0-9]/g, "_");
      const timestamp = new Date().toISOString().split('T')[0];

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="logframe_${sanitizedName}_${timestamp}.csv"`);
      return res.send(csvContent);
    } catch (error) {
      console.error("Error exporting logframe:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async duplicateNode(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { title, code, includeItems } = req.body;
      const items = Array.isArray(includeItems) ? includeItems : [];

      const sourceNode = await this.nodeRepository.findOneBy({ id });
      if (!sourceNode) return res.status(404).json({ message: "Source node not found" });

      const metadata: Record<string, any> = {};
      if (sourceNode.metadata) {
        if (items.includes("Assignee")) metadata.assignee = sourceNode.metadata.assignee;
        if (items.includes("Locations")) metadata.locations = sourceNode.metadata.locations;
        if (items.includes("Coordinates")) metadata.coordinates = sourceNode.metadata.coordinates;
        if (items.includes("Activity Types")) metadata.activityTypes = sourceNode.metadata.activityTypes;
        if (items.includes("Responsible(s)")) metadata.responsible = sourceNode.metadata.responsible;
        if (items.includes("Status and statuses history")) metadata.status = sourceNode.metadata.status;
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
      const { content, author } = z.object({
        content: z.string().min(1),
        author: z.string().optional()
      }).parse(req.body);

      const node = await this.nodeRepository.findOneBy({ id });
      if (!node) return res.status(404).json({ message: "Node not found" });

      const comments = node.metadata?.comments || [];
      const newComment = {
        id: Math.random().toString(36).substring(2, 11),
        content,
        author: author || "Team Member",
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
      if (data.unit !== undefined) node.unit = data.unit;
      if (data.targetValue !== undefined) node.targetValue = data.targetValue;
      if (data.actualValue !== undefined) node.actualValue = data.actualValue;
      
      // Detect status change to "Completed" and capture old status before merge
      const oldStatus = node.metadata?.status;
      const newStatus = data.metadata?.status;

      // Merge or overwrite metadata
      if (data.metadata !== undefined) {
        let currentMetadata = node.metadata || {};
        if (typeof currentMetadata === "string") {
          try {
            currentMetadata = JSON.parse(currentMetadata);
          } catch (e) {
            currentMetadata = {};
          }
        }
        node.metadata = {
          ...currentMetadata,
          ...data.metadata
        };
      }

      const result = await this.nodeRepository.save(node);

      // Fire-and-forget completion notification
      if (newStatus === "Completed" && oldStatus !== "Completed") {
        this.sendCompletionNotification(result).catch(err =>
          console.error("[Notifications] Failed to send completion email:", err)
        );
      }

      return res.json(result);
    } catch (error) {
      console.error("Error updating logframe node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  private async sendCompletionNotification(node: LogframeNode): Promise<void> {
    // Collect responsible persons
    const responsibles: string[] = [];
    if (Array.isArray(node.metadata?.responsibles)) {
      for (const r of node.metadata.responsibles) {
        if (typeof r === "string" && r.trim()) responsibles.push(r.trim());
      }
    }
    if (typeof node.metadata?.responsible === "string" && node.metadata.responsible.trim()) {
      responsibles.push(node.metadata.responsible.trim());
    }

    if (responsibles.length === 0) {
      console.log(`[Notifications] Activity "${node.title}" completed but has no responsibles — skipping email`);
      return;
    }

    // Resolve names → emails
    const userRepo = AppDataSource.getRepository(User);
    const allUsers = await userRepo.find({ where: { isActive: true } });

    const recipients: { email: string; name: string }[] = [];
    const seen = new Set<string>();

    for (const responsible of responsibles) {
      let email: string | undefined;
      let name = responsible;

      if (responsible.includes("@")) {
        email = responsible;
        const user = allUsers.find(u => u.email.toLowerCase() === responsible.toLowerCase());
        if (user) name = user.name;
      } else {
        const user = allUsers.find(u => u.name.toLowerCase() === responsible.toLowerCase());
        if (user) {
          email = user.email;
          name = user.name;
        }
      }

      if (email && !seen.has(email)) {
        seen.add(email);
        recipients.push({ email, name });
      }
    }

    if (recipients.length === 0) {
      console.log(`[Notifications] Could not resolve emails for activity "${node.title}" responsibles`);
      return;
    }

    // Get project info
    let projectTitle = "Unknown Project";
    let projectLabel = "";
    const project = await AppDataSource.getRepository(Project).findOneBy({ id: node.projectId });
    if (project) {
      projectTitle = project.title;
      projectLabel = project.code || "";
    }

    const completedDate = new Date().toISOString().slice(0, 10);

    for (const recipient of recipients) {
      try {
        await sendActivityCompletedEmail({
          to: recipient.email,
          recipientName: recipient.name,
          activityTitle: node.title,
          activityCode: node.code || "",
          projectLabel,
          projectTitle,
          completedDate,
          actualValue: node.actualValue ? Number(node.actualValue) : undefined,
          targetValue: node.targetValue ? Number(node.targetValue) : undefined,
        });
        console.log(`[Notifications] ✅ Sent completion email for "${node.title}" → ${recipient.email}`);
      } catch (emailErr) {
        console.error(`[Notifications] ❌ Failed to send completion email to ${recipient.email}:`, emailErr);
      }
    }
  }

  private async sendAssignmentNotification(node: LogframeNode): Promise<void> {
    // Collect responsible persons from metadata
    const responsibles: string[] = [];
    if (Array.isArray(node.metadata?.responsibles)) {
      for (const r of node.metadata.responsibles) {
        if (typeof r === "string" && r.trim()) responsibles.push(r.trim());
      }
    }
    if (typeof node.metadata?.responsible === "string" && node.metadata.responsible.trim()) {
      responsibles.push(node.metadata.responsible.trim());
    }

    if (responsibles.length === 0) {
      return; // No responsibles assigned — nothing to notify
    }

    // Resolve names → emails
    const userRepo = AppDataSource.getRepository(User);
    const allUsers = await userRepo.find({ where: { isActive: true } });

    const recipients: { email: string; name: string }[] = [];
    const seen = new Set<string>();

    for (const responsible of responsibles) {
      let email: string | undefined;
      let name = responsible;

      if (responsible.includes("@")) {
        email = responsible;
        const user = allUsers.find(u => u.email.toLowerCase() === responsible.toLowerCase());
        if (user) name = user.name;
      } else {
        const user = allUsers.find(u => u.name.toLowerCase() === responsible.toLowerCase());
        if (user) {
          email = user.email;
          name = user.name;
        }
      }

      if (email && !seen.has(email)) {
        seen.add(email);
        recipients.push({ email, name });
      }
    }

    if (recipients.length === 0) {
      console.log(`[Notifications] Could not resolve emails for activity "${node.title}" responsibles`);
      return;
    }

    // Get project info
    let projectTitle = "Unknown Project";
    let projectLabel = "";
    const project = await AppDataSource.getRepository(Project).findOneBy({ id: node.projectId });
    if (project) {
      projectTitle = project.title;
      projectLabel = project.code || "";
    }

    for (const recipient of recipients) {
      try {
        await sendActivityAssignedEmail({
          to: recipient.email,
          recipientName: recipient.name,
          activityTitle: node.title,
          activityCode: node.code || "",
          projectLabel,
          projectTitle,
          startDate: node.metadata?.startDate || node.metadata?.plannedTimeline?.[0]?.startDate,
          endDate: node.metadata?.endDate || node.metadata?.plannedTimeline?.[0]?.endDate,
          status: node.metadata?.status || "Not Started",
          targetValue: node.targetValue ? Number(node.targetValue) : undefined,
          unit: node.unit || undefined,
        });
        console.log(`[Notifications] ✅ Sent assignment email for "${node.title}" → ${recipient.email}`);
      } catch (emailErr: unknown) {
        console.error(`[Notifications] ❌ Failed to send assignment email to ${recipient.email}:`, emailErr);
      }
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const result = await this.nodeRepository.delete({ id });
      if (!result.affected) {
        return res.status(404).json({ message: "Node not found" });
      }
      this.noStoreJson(res);
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting logframe node:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async saveDisaggregations(req: Request, res: Response) {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const nodeId = req.params.id as string;
      const { disaggregations } = z.object({
        disaggregations: z.array(z.object({
          type: z.string(),
          category: z.string(),
          value: z.number()
        }))
      }).parse(req.body);

      // Clear existing disaggregations for this node
      await queryRunner.manager.delete(ActivityDisaggregation, { nodeId });

      // Insert new ones
      const newItems = disaggregations.map(d => 
        this.disaggregationRepository.create({
          nodeId,
          type: d.type,
          category: d.category,
          value: d.value
        })
      );
      
      await queryRunner.manager.save(ActivityDisaggregation, newItems);
      await queryRunner.commitTransaction();

      return res.json({ message: "Disaggregations saved successfully" });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error("Error saving disaggregations:", error);
      return res.status(500).json({ message: "Internal server error" });
    } finally {
      await queryRunner.release();
    }
  }
}
