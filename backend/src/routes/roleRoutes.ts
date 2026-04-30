import { Router } from "express";
import { RoleController } from "../controllers/RoleController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const roleController = new RoleController();

router.get("/", (req, res) => roleController.getAll(req, res));
router.post("/", requirePermission("roles.create"), (req, res) => roleController.create(req, res));
router.put("/:id", requirePermission("roles.edit"), (req, res) => roleController.update(req, res));
router.delete("/:id", requirePermission("roles.delete"), (req, res) => roleController.delete(req, res));

export default router;
