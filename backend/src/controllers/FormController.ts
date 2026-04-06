import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { FormDefinition, FormStatus } from "../entities/FormDefinition";
import { FormRecord, RecordStatus } from "../entities/FormRecord";
import { z } from "zod";

const fieldSchema = z.object({
  id: z.string(),
  type: z.string(),
  label: z.string(),
  placeholder: z.string().optional(),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(),
  config: z.record(z.string(), z.any()).optional(),
});

const sectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  order: z.number(),
  fields: z.array(fieldSchema),
});

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  sections: z.array(sectionSchema).optional(),
  status: z.nativeEnum(FormStatus).optional(),
  projectId: z.string().uuid().optional().nullable(),
  metadata: z.record(z.string(), z.any()).optional(),
  shareSlug: z.string().optional().nullable(),
  shareConfig: z.record(z.string(), z.any()).optional().nullable(),
});

const recordSchema = z.object({
  formId: z.string().uuid(),
  projectId: z.string().uuid().optional().nullable(),
  data: z.record(z.string(), z.any()),
  submittedById: z.string().uuid().optional(),
  status: z.nativeEnum(RecordStatus).default(RecordStatus.PENDING),
});

export class FormController {
  private formRepository = AppDataSource.getRepository(FormDefinition);
  private recordRepository = AppDataSource.getRepository(FormRecord);

  // --- Form Definitions ---

  async getAllForms(req: Request, res: Response) {
    try {
      const forms = await this.formRepository.find({
        order: { createdAt: "DESC" },
        relations: ["project"],
      });
      
      // Add record count for each form
      const formsWithCounts = await Promise.all(forms.map(async (form) => {
        const recordCount = await this.recordRepository.countBy({ formId: form.id });
        return { ...form, recordCount };
      }));

      return res.json(formsWithCounts);
    } catch (error) {
      console.error("Error fetching forms:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getForm(req: Request, res: Response) {
    try {
      const form = await this.formRepository.findOne({
        where: { id: req.params.id as string },
        relations: ["project"],
      });
      if (!form) {
        return res.status(404).json({ message: "Form not found" });
      }
      return res.json(form);
    } catch (error) {
      console.error("Error fetching form:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async createForm(req: Request, res: Response) {
    try {
      const validatedData = formSchema.parse(req.body);
      
      // Handle the removal of Zod defaults by providing them here
      const formToCreate = {
        ...validatedData,
        sections: validatedData.sections ?? [],
        status: validatedData.status ?? FormStatus.DRAFT,
        metadata: validatedData.metadata ?? {},
      };
      
      const form = this.formRepository.create(formToCreate as any);
      const result = await this.formRepository.save(form);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating form:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateForm(req: Request, res: Response) {
    try {
      const form = await this.formRepository.findOneBy({ id: req.params.id as string });
      if (!form) {
        return res.status(404).json({ message: "Form not found" });
      }

      const validatedData = formSchema.partial().parse(req.body);
      this.formRepository.merge(form, validatedData as any);
      const result = await this.formRepository.save(form);
      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating form:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async deleteForm(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      
      // Delete associated records first (cascade manual handle if needed, 
      // but TypeORM might handle it if defined. Let's be safe).
      await this.recordRepository.delete({ formId: id });
      
      const result = await this.formRepository.delete(id);
      if (result.affected === 0) {
        return res.status(404).json({ message: "Form not found" });
      }
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting form:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async cloneForm(req: Request, res: Response) {
    try {
      const sourceForm = await this.formRepository.findOneBy({ id: req.params.id as string });
      if (!sourceForm) {
        return res.status(404).json({ message: "Form not found" });
      }

      const { id, shareSlug, createdAt, updatedAt, ...cloneData } = sourceForm as any;
      const newForm = this.formRepository.create({
        ...cloneData,
        title: `${cloneData.title} (Copy)`,
        status: FormStatus.DRAFT,
        shareConfig: {
          ...cloneData.shareConfig,
          isPublic: false // Reset public access for safety
        }
      });

      const result = await this.formRepository.save(newForm);
      return res.status(201).json(result);
    } catch (error) {
      console.error("Error cloning form:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // --- Form Records ---

  async getRecords(req: Request, res: Response) {
    try {
      const { formId } = req.query;
      const where: any = {};
      if (formId) where.formId = formId;

      const records = await this.recordRepository.find({
        where,
        order: { createdAt: "DESC" },
        relations: ["submittedBy", "form"],
      });
      return res.json(records);
    } catch (error) {
      console.error("Error fetching records:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async createRecord(req: Request, res: Response) {
    try {
      const validatedData = recordSchema.parse(req.body);
      const record = this.recordRepository.create(validatedData as any);
      const result = await this.recordRepository.save(record);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating record:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async deleteRecord(req: Request, res: Response) {
    try {
      const result = await this.recordRepository.delete(req.params.id as string);
      if (result.affected === 0) {
        return res.status(404).json({ message: "Record not found" });
      }
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting record:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateRecord(req: Request, res: Response) {
    try {
      const record = await this.recordRepository.findOneBy({ id: req.params.id as string });
      if (!record) {
        return res.status(404).json({ message: "Record not found" });
      }

      const validatedData = recordSchema.partial().parse(req.body);
      this.recordRepository.merge(record, validatedData as any);
      const result = await this.recordRepository.save(record);
      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating record:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // --- Public Forms ---

  async getPublicForm(req: Request, res: Response) {
    try {
      const slug = req.params.slug as string;
      console.log(`[DEBUG] getPublicForm called with slug: "${slug}"`);
      
      const form = await this.formRepository.findOne({
        where: [
          { shareSlug: slug },
          { id: slug }
        ],
      });

      if (!form) {
        console.log(`[DEBUG] Form not found for slug: "${slug}"`);
        return res.status(404).json({ message: "Public form not found" });
      }

      console.log(`[DEBUG] Form found: ${form.title} (ID: ${form.id})`);

      // Return limited info for public access
      return res.json({
        id: form.id,
        title: form.title,
        description: form.description,
        sections: form.sections,
        shareConfig: form.shareConfig
      });
    } catch (error) {
      console.error("Error fetching public form:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async submitPublicRecord(req: Request, res: Response) {
    try {
      const form = await this.formRepository.findOneBy({ shareSlug: req.params.slug as string });
      if (!form) {
        return res.status(404).json({ message: "Form not found" });
      }

      const recordData = {
        formId: form.id,
        data: req.body.data,
        status: RecordStatus.PENDING,
      };

      const record = this.recordRepository.create(recordData);
      const result = await this.recordRepository.save(record);
      return res.status(201).json(result);
    } catch (error) {
      console.error("Error submitting public record:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
