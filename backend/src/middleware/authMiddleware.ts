import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entities/User";

export const requirePermission = (permissionName: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req.headers["x-user-id"] || req.query.userId) as string;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({
      where: { id: userId, isActive: true },
      relations: ["role", "role.permissions"],
    });

    if (!user || !user.role) {
      return res.status(403).json({ message: "Forbidden: No valid role assigned" });
    }

    const hasPermission = user.role.permissions.some(p => p.name === permissionName);

    if (!hasPermission) {
      return res.status(403).json({ message: `Forbidden: Missing permission ${permissionName}` });
    }

    // Attach user to request for further use
    (req as any).user = user;
    next();
  };
};
