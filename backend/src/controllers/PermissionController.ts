import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Permission } from "../entities/Permission";
import { z } from "zod";

const permissionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export class PermissionController {
  private permissionRepository = AppDataSource.getRepository(Permission);

  async getAll(req: Request, res: Response) {
    try {
      const permissions = await this.permissionRepository.find({
        order: { name: "ASC" },
      });
      return res.json(permissions);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = permissionSchema.parse(req.body);
      const permission = this.permissionRepository.create(validatedData);
      const result = await this.permissionRepository.save(permission);
      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating permission:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const permission = await this.permissionRepository.findOneBy({ id });
      if (!permission) {
        return res.status(404).json({ message: "Permission not found" });
      }

      const validatedData = permissionSchema.partial().parse(req.body);
      this.permissionRepository.merge(permission, validatedData);
      const result = await this.permissionRepository.save(permission);
      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating permission:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const result = await this.permissionRepository.delete(req.params.id);
      if (result.affected === 0) {
        return res.status(404).json({ message: "Permission not found" });
      }
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting permission:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
