import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Report } from "../entities/Report";
import { User } from "../entities/User";
import { Indicator } from "../entities/Indicator";
import { IndicatorResult } from "../entities/IndicatorResult";
import { FormRecord } from "../entities/FormRecord";
import { FormDefinition } from "../entities/FormDefinition";
import { Project } from "../entities/Project";
import { z } from "zod";

const reportSchema = z.object({
  title: z.string().min(1, "Title is required"),
  dataset: z.string().min(1, "Dataset is required"),
  outputType: z.string().min(1, "Output type is required"),
  metadata: z.any().optional(),
});

const reportUpdateSchema = z.object({
  title: z.string().optional(),
  dataset: z.string().optional(),
  outputType: z.string().optional(),
  metadata: z.any().optional(),
});

export class ReportController {
  private get reportRepository() { return AppDataSource.getRepository(Report); }
  private get indicatorRepository() { return AppDataSource.getRepository(Indicator); }
  private get recordRepository() { return AppDataSource.getRepository(FormRecord); }
  private get projectRepository() { return AppDataSource.getRepository(Project); }
  private get userRepository() { return AppDataSource.getRepository(User); }
  private get formRepository() { return AppDataSource.getRepository(FormDefinition); }

  async getAll(req: Request, res: Response) {
    try {
      const reports = await this.reportRepository.find({
        order: { createdAt: "DESC" },
        relations: ["createdBy"]
      });
      return res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = reportSchema.parse(req.body);
      
      const creator = await this.userRepository.findOne({ where: {} as any });

      const report = this.reportRepository.create({
        ...validatedData,
        createdById: creator?.id
      });

      const result = await this.reportRepository.save(report);
      
      const savedReport = await this.reportRepository.findOne({
        where: { id: result.id } as any,
        relations: ["createdBy"]
      });

      return res.status(201).json(savedReport);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating report:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const report = await this.reportRepository.findOneBy({ id } as any);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      const validatedData = reportUpdateSchema.parse(req.body);
      this.reportRepository.merge(report, validatedData);
      
      const result = await this.reportRepository.save(report);
      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating report:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async execute(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const report = await this.reportRepository.findOneBy({ id } as any);
      
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      let data: any[] = [];
      let formDefinition: any = null;

      switch (report.dataset) {
        case "Indicator Values": {
          const indicators = await this.indicatorRepository.find({
            relations: ["results", "node", "node.project"],
            order: { name: "ASC" }
          });
          
          // Flatten results for multi-row reporting
          const results: any[] = [];
          indicators.forEach(indicator => {
             const baseData = {
                indicatorId: indicator.id,
                indicatorName: indicator.name,
                indicatorType: indicator.dataType,
                indicatorUnit: indicator.unit,
                targetValue: Number(indicator.targetValue || 0),
                baselineValue: Number(indicator.baselineValue || 0),
                projectName: indicator.node?.project?.title,
                nodeName: indicator.node?.title,
                projectId: indicator.node?.projectId
             };

             if (indicator.results && indicator.results.length > 0) {
                indicator.results.forEach(res => {
                   const actual = Number(res.actualValue || 0);
                   const target = baseData.targetValue;
                   results.push({
                      ...baseData,
                      ...res,
                      actualValue: actual,
                      variance: actual - target,
                      achievement: target > 0 ? (actual / target) * 100 : 0,
                      // Time parts for easy grouping
                      year: new Date(res.periodStartDate).getFullYear().toString(),
                      month: new Date(res.periodStartDate).toLocaleString('default', { month: 'long' }),
                      quarter: `Q${Math.floor(new Date(res.periodStartDate).getMonth() / 3) + 1}`
                   });
                });
             } else {
                // If no results, still add one row with 0 actuals for the indicator
                results.push({
                   ...baseData,
                   actualValue: 0,
                   variance: -baseData.targetValue,
                   achievement: 0
                });
             }
          });
          data = results;
          break;
        }
        case "Project List":
          data = await this.projectRepository.find();
          break;
        case "Sector Distribution": {
          const projects = await this.projectRepository.find();
          const sectorsCount: Record<string, number> = {};
          projects.forEach(p => {
             p.sectors?.forEach(s => {
                sectorsCount[s] = (sectorsCount[s] || 0) + 1;
             });
          });
          data = Object.keys(sectorsCount).map(s => ({ sector: s, count: sectorsCount[s] }));
          break;
        }
        case "Activity List":
          data = await AppDataSource.getRepository("LogframeNode").find({
             where: { type: "ACTIVITY" as any },
             relations: ["project", "parent"]
          });
          break;
        default:
          // Try to handle dynamic form names or IDs
          formDefinition = await this.formRepository.findOneBy({ title: report.dataset } as any);
          if (!formDefinition) {
             formDefinition = await this.formRepository.findOneBy({ id: report.dataset } as any);
          }

          if (formDefinition) {
            const formRecords = await this.recordRepository.find({
              where: { form: { id: formDefinition.id } as any },
              relations: ["submittedBy"]
            });
            // Map JSON data for easier reporting
            data = formRecords.map(r => ({
               ...r,
               ...r.data // Extract fields from the JSON column
            }));
          }
      }

      // Define Dimensions and Measures based on dataset
      const metadata: { dimensions: any[], measures: any[] } = { dimensions: [], measures: [] };
      
      switch (report.dataset) {
        case "Indicator Values":
          metadata.dimensions = [
            { id: "year", label: "Year", type: "string" },
            { id: "quarter", label: "Quarter", type: "string" },
            { id: "month", label: "Month", type: "string" },
            { id: "indicatorName", label: "Indicator", type: "string" },
            { id: "projectName", label: "Project", type: "string" },
            { id: "nodeName", label: "Logframe Level", type: "string" }
          ];
          metadata.measures = [
            { id: "actualValue", label: "Actual Value", type: "number" },
            { id: "targetValue", label: "Target Value", type: "number" },
            { id: "variance", label: "Variance", type: "number" },
            { id: "achievement", label: "Achievement %", type: "percentage" }
          ];
          break;
        case "Project List":
          metadata.dimensions = [
            { id: "status", label: "Status", type: "string" },
            { id: "division", label: "Division", type: "string" }
          ];
          metadata.measures = [
            { id: "budget", label: "Total Budget", type: "currency" }
          ];
          break;
        case "Sector Distribution":
          metadata.dimensions = [
            { id: "sector", label: "Sector", type: "string" }
          ];
          metadata.measures = [
            { id: "count", label: "Project Count", type: "number" }
          ];
          break;
        case "Activity List":
           metadata.dimensions = [
             { id: "project.title", label: "Project", type: "string" },
             { id: "project.status", label: "Project Status", type: "string" }
           ];
           metadata.measures = [];
           break;
        default:
          if (formDefinition) {
             const dims: any[] = [];
             const meas: any[] = [{ id: "record_count", label: "Record Count", type: "number" }];
             
             formDefinition.sections?.forEach((s: any) => {
                s.fields?.forEach((f: any) => {
                   if (['dropdown', 'radio', 'checkbox'].includes(f.type)) {
                      dims.push({ id: f.name || f.id, label: f.label || f.title, type: "string" });
                   } else if (f.type === 'number') {
                      meas.push({ id: f.name || f.id, label: f.label || f.title, type: "number" });
                   }
                });
             });
             metadata.dimensions = dims;
             metadata.measures = meas;
          }
      }

      return res.json({
        report,
        data,
        formDefinition,
        availableFields: metadata
      });
    } catch (error) {
      console.error("Error executing report:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const result = await this.reportRepository.delete(id);
      
      if (result.affected === 0) {
        return res.status(404).json({ message: "Report not found" });
      }
      
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting report:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
