import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Role } from "../entities/Role";
import { z } from "zod";

const roleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  permissionIds: z.array(z.string().uuid()).optional().default([]),
});

export class RoleController {
  private roleRepository = AppDataSource.getRepository(Role);

  async getAll(req: Request, res: Response) {
    try {
      const roles = await this.roleRepository.find({
        relations: ["permissions", "users"],
        order: { name: "ASC" },
      });
      return res.json(roles);
    } catch (error) {
      console.error("Error fetching roles:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = roleSchema.parse(req.body);
      const { permissionIds, ...roleData } = validatedData;

      const role = this.roleRepository.create(roleData);
      
      if (permissionIds.length > 0) {
        role.permissions = permissionIds.map(id => ({ id } as any));
      }

      const result = await this.roleRepository.save(role);
      
      const savedRole = await this.roleRepository.findOne({
        where: { id: result.id },
        relations: ["permissions"]
      });
      
      return res.status(201).json(savedRole);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating role:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const role = await this.roleRepository.findOneBy({ id });
      if (!role) {
        return res.status(404).json({ message: "Role not found" });
      }

      const validatedData = roleSchema.partial().parse(req.body);
      const { permissionIds, ...roleData } = validatedData;

      this.roleRepository.merge(role, roleData);
      
      if (permissionIds) {
        role.permissions = permissionIds.map(id => ({ id } as any));
      }

      const result = await this.roleRepository.save(role);
      
      const updatedRole = await this.roleRepository.findOne({
        where: { id: result.id },
        relations: ["permissions"]
      });
      
      return res.json(updatedRole);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating role:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const result = await this.roleRepository.delete(req.params.id);
      if (result.affected === 0) {
        return res.status(404).json({ message: "Role not found" });
      }
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting role:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
