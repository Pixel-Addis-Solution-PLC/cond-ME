import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Indicator, IndicatorDataType, IndicatorDirection } from "../entities/Indicator";
import { IndicatorResult } from "../entities/IndicatorResult";
import { z } from "zod";

const indicatorSchema = z.object({
  nodeId: z.string().uuid(),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  dataType: z.nativeEnum(IndicatorDataType),
  direction: z.nativeEnum(IndicatorDirection),
  baselineValue: z.number().optional(),
  targetValue: z.number().optional(),
  unit: z.string().optional(),
  frequency: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

const resultSchema = z.object({
  indicatorId: z.string().uuid(),
  periodStartDate: z.string().transform(val => new Date(val)),
  periodEndDate: z.string().transform(val => new Date(val)),
  actualValue: z.number(),
  comment: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

export class IndicatorController {
  private indicatorRepository = AppDataSource.getRepository(Indicator);
  private resultRepository = AppDataSource.getRepository(IndicatorResult);

  async addIndicator(req: Request, res: Response) {
    try {
      const validatedData = indicatorSchema.parse(req.body);
      const indicator = this.indicatorRepository.create(validatedData as any);
      const result = await this.indicatorRepository.save(indicator);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error adding indicator:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getAllByProject(req: Request, res: Response) {
      try {
          const { projectId } = req.params;
          const indicators = await this.indicatorRepository.createQueryBuilder("indicator")
            .innerJoin("indicator.node", "node")
            .where("node.projectId = :projectId", { projectId })
            .leftJoinAndSelect("indicator.results", "results")
            .getMany();
          
          return res.json(indicators);
      } catch (error) {
          console.error("Error fetching indicators:", error);
          return res.status(500).json({ message: "Internal server error" });
      }
  }

  async getIndicator(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const indicator = await this.indicatorRepository.findOne({
        where: { id: id as string },
        relations: ["results"]
      });
      if (!indicator) return res.status(404).json({ message: "Indicator not found" });
      return res.json(indicator);
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async addResult(req: Request, res: Response) {
    try {
      const validatedData = resultSchema.parse(req.body);
      const resultEntity = this.resultRepository.create(validatedData as any);
      const result = await this.resultRepository.save(resultEntity);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error adding result:", error);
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

      const indicator = await this.indicatorRepository.findOneBy({ id });
      if (!indicator) return res.status(404).json({ message: "Indicator not found" });

      const comments = indicator.metadata?.comments || [];
      const newComment = {
        id: Math.random().toString(36).substring(2, 11),
        text,
        author,
        createdAt: new Date().toISOString()
      };

      indicator.metadata = {
        ...indicator.metadata,
        comments: [...comments, newComment]
      };

      await this.indicatorRepository.save(indicator);
      return res.json(newComment);
    } catch (error) {
      console.error("Error adding comment to indicator:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateIndicator(req: Request, res: Response) {
      try {
          const id = req.params.id as string;
          const indicator = await this.indicatorRepository.findOneBy({ id });
          if (!indicator) return res.status(404).json({ message: "Indicator not found" });

          const validatedData = indicatorSchema.partial().parse(req.body);
      this.indicatorRepository.merge(indicator, validatedData as any);
      const result = await this.indicatorRepository.save(indicator);
      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: error.issues });
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async deleteIndicator(req: Request, res: Response) {
    try {
      await this.indicatorRepository.delete(req.params.id as string);
      return res.status(204).send();
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async deleteResult(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const result = await this.resultRepository.findOneBy({ id: id as string });
      if (!result) return res.status(404).json({ message: "Result not found" });

      await this.resultRepository.delete(id);
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting indicator result:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateResult(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const result = await this.resultRepository.findOneBy({ id: id as string });
      if (!result) return res.status(404).json({ message: "Result not found" });

      const validatedData = resultSchema.partial().parse(req.body);
      this.resultRepository.merge(result, validatedData as any);
      const updatedResult = await this.resultRepository.save(result);
      return res.json(updatedResult);
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: error.issues });
      console.error("Error updating indicator result:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
