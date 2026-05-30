import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Project } from "../entities/Project";
import { Indicator } from "../entities/Indicator";
import { IndicatorResult } from "../entities/IndicatorResult";
import { LogframeNode, LogframeNodeType } from "../entities/LogframeNode";
import { z } from "zod";

const projectSchema = z.object({
  code: z.string().min(1, "Code is required"),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  startDate: z.string().transform((val) => new Date(val)),
  endDate: z.string().transform((val) => new Date(val)),
  status: z.string().default("In Design"),
  divisions: z.array(z.string()).optional(),
  photo: z.string().optional(),
  locations: z.array(z.object({
    region: z.string(),
    city: z.string().optional(),
    woreda: z.string().optional(),
    kebele: z.string().optional(),
  })).optional(),
  donors: z.array(z.string()).optional(),
  sectors: z.array(z.string()).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  budget: z.number().optional(),
  mainContact: z.string().optional(),
  implementingPartners: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

export class ProjectController {
  private projectRepository = AppDataSource.getRepository(Project);
  private indicatorRepository = AppDataSource.getRepository(Indicator);
  private resultRepository = AppDataSource.getRepository(IndicatorResult);
  private nodeRepository = AppDataSource.getRepository(LogframeNode);

  /** Progress from indicator results (latest actual / target per indicator). */
  private async calcIndicatorProgress(projectId: string): Promise<number | null> {
    const indicators = await this.indicatorRepository
      .createQueryBuilder("ind")
      .innerJoin("ind.node", "node")
      .where("node.projectId = :projectId", { projectId })
      .andWhere("ind.targetValue IS NOT NULL")
      .andWhere("ind.targetValue > 0")
      .select(["ind.id", "ind.targetValue"])
      .getMany();

    if (indicators.length === 0) return null;

    const ratios = await Promise.all(indicators.map(async (ind) => {
      const latest = await this.resultRepository
        .createQueryBuilder("r")
        .where("r.indicatorId = :id", { id: ind.id })
        .orderBy("r.periodEndDate", "DESC")
        .select("r.actualValue")
        .getOne();

      if (!latest) return 0;
      return Math.min(1, Number(latest.actualValue) / Number(ind.targetValue));
    }));

    const avg = ratios.reduce((sum, r) => sum + r, 0) / ratios.length;
    return Math.round(avg * 100);
  }

  /** Progress from logframe activities (actual / target per activity). */
  private async calcActivityProgress(projectId: string): Promise<number> {
    const activities = await this.nodeRepository.find({
      where: { projectId, type: LogframeNodeType.ACTIVITY },
      select: ["targetValue", "actualValue"],
    });

    const withTarget = activities.filter(
      (a) => a.targetValue != null && Number(a.targetValue) > 0,
    );

    if (withTarget.length === 0) return 0;

    const ratios = withTarget.map((a) =>
      Math.min(1, Number(a.actualValue ?? 0) / Number(a.targetValue)),
    );

    const avg = ratios.reduce((sum, r) => sum + r, 0) / ratios.length;
    return Math.round(avg * 100);
  }

  private async calcProgress(projectId: string): Promise<number> {
    const fromIndicators = await this.calcIndicatorProgress(projectId);
    if (fromIndicators !== null) return fromIndicators;
    return this.calcActivityProgress(projectId);
  }

  async getAll(req: Request, res: Response) {
    try {
      const projects = await this.projectRepository
        .createQueryBuilder("project")
        .leftJoin("project.nodes", "node")
        .leftJoin("node.indicators", "indicator")
        .select("project")
        .addSelect("COUNT(indicator.id)", "indicatorCount")
        .groupBy("project.id")
        .orderBy("project.createdAt", "DESC")
        .getRawAndEntities();

      const result = await Promise.all(projects.entities.map(async (project, index) => ({
        ...project,
        indicatorCount: parseInt(projects.raw[index].indicatorCount || "0", 10),
        progress: await this.calcProgress(project.id),
      })));

      return res.json(result);
    } catch (error) {
      console.error("Error fetching projects:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getOne(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const project = await this.projectRepository
        .createQueryBuilder("project")
        .leftJoin("project.nodes", "node")
        .leftJoin("node.indicators", "indicator")
        .where("project.id = :id", { id })
        .select("project")
        .addSelect("COUNT(indicator.id)", "indicatorCount")
        .groupBy("project.id")
        .getRawAndEntities();

      if (!project.entities[0]) {
        return res.status(404).json({ message: "Project not found" });
      }

      const result = {
        ...project.entities[0],
        indicatorCount: parseInt(project.raw[0].indicatorCount || "0", 10),
        progress: await this.calcProgress(project.entities[0].id),
      };

      return res.json(result);
    } catch (error) {
      console.error("Error fetching project:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = projectSchema.parse(req.body);
      const project = this.projectRepository.create(validatedData as any);
      const result = await this.projectRepository.save(project);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating project:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const project = await this.projectRepository.findOneBy({ id });
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      const validatedData = projectSchema.partial().parse(req.body);
      this.projectRepository.merge(project, validatedData as any);
      const result = await this.projectRepository.save(project);
      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating project:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const project = await this.projectRepository.findOneBy({ id });
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      // Hard delete from DB (no soft-delete). Related rows with ON DELETE CASCADE
      // (e.g. logframe_nodes, attachments) are removed by the database.
      await this.projectRepository.remove(project);
      return res.status(204).send();
    } catch (error: unknown) {
      const err = error as { code?: string; errno?: number; message?: string };
      // MySQL: ER_ROW_IS_REFERENCED_2 — FK blocks delete when CASCADE is missing on a child table
      if (err.errno === 1451 || err.code === "ER_ROW_IS_REFERENCED_2") {
        console.error("Project delete blocked by foreign key:", err.message);
        return res.status(409).json({
          message:
            "Cannot delete this project while other records still reference it. Check database foreign keys and migrations.",
        });
      }
      console.error("Error deleting project:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
