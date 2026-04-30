import { Request, Response } from "express";
import { In, IsNull } from "typeorm";
import { AppDataSource } from "../data-source";
import { Indicator, IndicatorDataType, IndicatorDirection } from "../entities/Indicator";
import { IndicatorResult } from "../entities/IndicatorResult";
import { FormRecord } from "../entities/FormRecord";
import { z } from "zod";

const indicatorSchema = z.object({
  nodeId: z.string().uuid(),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  dataType: z.nativeEnum(IndicatorDataType),
  direction: z.nativeEnum(IndicatorDirection),
  baselineValue: z.number().nullable().optional(),
  targetValue: z.number().nullable().optional(),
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
  private formRecordRepository = AppDataSource.getRepository(FormRecord);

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
          
          // Explicitly handle undefined values to clear fields
          if ('targetValue' in req.body && req.body.targetValue === undefined) {
            (indicator as any).targetValue = null;
          }
          if ('baselineValue' in req.body && req.body.baselineValue === undefined) {
            (indicator as any).baselineValue = null;
          }
          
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

  async calculateProjectIndicators(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const { startDate, endDate } = req.query;
      
      const calcStartDate = startDate ? new Date(`${startDate as string}T00:00:00Z`) : new Date();
      const calcEndDate = endDate ? new Date(`${endDate as string}T23:59:59Z`) : new Date();

      const indicators = await this.indicatorRepository.createQueryBuilder("indicator")
        .innerJoin("indicator.node", "node")
        .where("node.projectId = :projectId", { projectId })
        .leftJoinAndSelect("indicator.results", "results")
        .getMany();

      const results = [];

      for (const indicator of indicators) {
        if (!indicator.metadata?.linkCustomForm || !indicator.metadata?.selectedFormId) continue;

        const { 
          selectedFormId, 
          calculationMethod, 
          calculationField, 
          formFilters = [],
          disaggregations,
          selectedDisaggregationIds = [],
          disaggregationFieldMappings = {},
          categoryMappings = {}
        } = indicator.metadata;

        // Fetch form records - include records for this project OR general records (projectId: null)
        const records = await this.formRecordRepository.find({
          where: { 
            formId: selectedFormId
            // projectId: In([projectId as string, null as any]) 
          }
        });

        console.log(`[calculate] Found ${records.length} total records for form ${selectedFormId} and project ${projectId}`);

        // Helper to apply filters
        const applyFilters = (recordList: FormRecord[], filters: any[], periodStart?: Date, periodEnd?: Date) => {
          return recordList.filter(record => {
             // Period check
             if (periodStart && periodEnd) {
               const recordDate = new Date(record.createdAt);
               if (recordDate < periodStart || recordDate > periodEnd) return false;
             }

             for (const filter of filters) {
               const val = record.data[filter.fieldId];
               // Simple implementation of operators
               if (filter.operator === "==" && val != filter.value) return false;
               if (filter.operator === "!=" && val == filter.value) return false;
               if (filter.operator === ">" && Number(val) <= Number(filter.value)) return false;
               if (filter.operator === "<" && Number(val) >= Number(filter.value)) return false;
               if (filter.operator === ">=" && Number(val) < Number(filter.value)) return false;
               if (filter.operator === "<=" && Number(val) > Number(filter.value)) return false;
               if (filter.operator === "contains" && !String(val).toLowerCase().includes(filter.value.toLowerCase())) return false;
             }
             return true;
          });
        };

        const filteredRecords = applyFilters(records, formFilters);
        let finalValue = 0;

        if (calculationMethod === "Percentage") {
          const numFilters = indicator.metadata.numeratorFilters || [];
          const denFilters = indicator.metadata.denominatorFilters || [];
          const numRecords = applyFilters(records, numFilters);
          const denRecords = applyFilters(records, denFilters);
          
          const getVal = (recList: FormRecord[], method: string, field: string) => {
             if (method === "Count") return recList.length;
             const sum = recList.reduce((acc, r) => acc + (Number(r.data[field]) || 0), 0);
             return method === "Average" ? (recList.length ? sum / recList.length : 0) : sum;
          };

          const num = getVal(numRecords, indicator.metadata.numeratorCalcMethod, indicator.metadata.numeratorValueField);
          const den = getVal(denRecords, indicator.metadata.denominatorCalcMethod, indicator.metadata.denominatorValueField);
          finalValue = den ? (num / den) * 100 : 0;
        } else {
          if (calculationMethod === "Count") {
            finalValue = filteredRecords.length;
          } else {
            const sum = filteredRecords.reduce((acc, r) => acc + (Number(r.data[calculationField]) || 0), 0);
            finalValue = calculationMethod === "Average" ? (filteredRecords.length ? sum / filteredRecords.length : 0) : sum;
          }
        }

        // Handle Disaggregations (simplified: store in metadata for grid retrieval)
        const disaggregatedResults: Record<string, number> = {};
        if (disaggregations && selectedDisaggregationIds.length > 0) {
           for (const listId of selectedDisaggregationIds) {
             const fieldId = disaggregationFieldMappings[listId];
             const mappings = categoryMappings[listId] || {};
             if (fieldId) {
               for (const categoryId in mappings) {
                 const mappedValue = mappings[categoryId];
                 const catRecords = filteredRecords.filter(r => r.data[fieldId] === mappedValue);
                 
                 let catValue = 0;
                 if (calculationMethod === "Count") catValue = catRecords.length;
                 else {
                    const cSum = catRecords.reduce((acc, r) => acc + (Number(r.data[calculationField]) || 0), 0);
                    catValue = calculationMethod === "Average" ? (catRecords.length ? cSum / catRecords.length : 0) : cSum;
                 }
                 disaggregatedResults[`${listId}:${categoryId}`] = catValue;
               }
             }
           }
        }

        // Update result for specific period or create new one
        const periodStartStr = calcStartDate.toISOString().split('T')[0];
        const periodEndStr = calcEndDate.toISOString().split('T')[0];

        let resultEntity = indicator.results?.find(r => 
          new Date(r.periodStartDate).toISOString().split('T')[0] === periodStartStr &&
          new Date(r.periodEndDate).toISOString().split('T')[0] === periodEndStr
        );

        if (!resultEntity) {
          resultEntity = this.resultRepository.create({
            indicatorId: indicator.id,
            periodStartDate: calcStartDate,
            periodEndDate: calcEndDate,
            actualValue: finalValue,
            metadata: { disaggregatedResults }
          });
        } else {
          resultEntity.actualValue = finalValue;
          resultEntity.metadata = { ...resultEntity.metadata, disaggregatedResults };
        }
        
        await this.resultRepository.save(resultEntity);
        results.push({ 
          indicatorId: indicator.id, 
          indicatorName: indicator.name,
          value: finalValue,
          details: {
            recordCount: filteredRecords.length,
            totalRecordsFound: records.length,
            calculationMethod: calculationMethod,
            calculationField: calculationField,
            period: {
              start: periodStartStr,
              end: periodEndStr
            }
          }
        });
      }

      return res.json({ message: "Calculation complete", results });
    } catch (error) {
      console.error("Error calculating indicators:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
