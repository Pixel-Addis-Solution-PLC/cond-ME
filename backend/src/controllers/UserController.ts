import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entities/User";
import { z } from "zod";

const userSchema = z.object({
  email: z.string().email("Invalid email address"),
  name: z.string().min(1, "Name is required"),
  password: z.string().min(4).optional(),
  isActive: z.boolean().default(true),
  roleId: z.string().uuid().optional(),
  avatar: z.string().optional(),
});

export class UserController {
  private userRepository = AppDataSource.getRepository(User);

  async getAll(req: Request, res: Response) {
    try {
      const users = await this.userRepository.find({
        relations: ["role"],
        order: { createdAt: "DESC" },
      });
      return res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = userSchema.parse(req.body);
      const user = this.userRepository.create(validatedData);
      const result = await this.userRepository.save(user);
      const savedUser = await this.userRepository.findOne({
        where: { id: result.id },
        relations: ["role"]
      });
      return res.status(201).json(savedUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const user = await this.userRepository.findOneBy({ id });
      if (!user) return res.status(404).json({ message: "User not found" });
      const validatedData = userSchema.partial().parse(req.body);
      this.userRepository.merge(user, validatedData);
      const result = await this.userRepository.save(user);
      const updatedUser = await this.userRepository.findOne({
        where: { id: result.id },
        relations: ["role"]
      });
      return res.json(updatedUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // Admin resets another user's password
  async resetPassword(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { password } = z.object({ password: z.string().min(4) }).parse(req.body);
      const user = await this.userRepository.findOneBy({ id });
      if (!user) return res.status(404).json({ message: "User not found" });
      user.password = password;
      await this.userRepository.save(user);
      return res.json({ message: "Password reset successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // User changes their own password (requires current password)
  async changePassword(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { currentPassword, newPassword } = z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(4),
      }).parse(req.body);
      const user = await this.userRepository.findOneBy({ id });
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.password !== currentPassword) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      user.password = newPassword;
      await this.userRepository.save(user);
      return res.json({ message: "Password changed successfully" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const result = await this.userRepository.delete(req.params.id);
      if (result.affected === 0) return res.status(404).json({ message: "User not found" });
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
