import { Router } from "express";
import { PermissionController } from "../controllers/PermissionController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const permissionController = new PermissionController();

router.get("/", (req, res) => permissionController.getAll(req, res));
router.post("/", requirePermission("roles.edit"), (req, res) => permissionController.create(req, res));
router.put("/:id", requirePermission("roles.edit"), (req, res) => permissionController.update(req, res));
router.delete("/:id", requirePermission("roles.edit"), (req, res) => permissionController.delete(req, res));

export default router;
