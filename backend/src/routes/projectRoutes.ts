import { Router } from "express";
import { ProjectController } from "../controllers/ProjectController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const controller = new ProjectController();

router.get("/", requirePermission("projects.view"), (req, res) => controller.getAll(req, res));
router.get("/:id", requirePermission("projects.view"), (req, res) => controller.getOne(req, res));
router.post("/", requirePermission("projects.create"), (req, res) => controller.create(req, res));
router.put("/:id", requirePermission("projects.edit"), (req, res) => controller.update(req, res));
router.delete("/:id", requirePermission("projects.delete"), (req, res) => controller.delete(req, res));

export default router;
