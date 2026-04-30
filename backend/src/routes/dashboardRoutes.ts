import { Router } from "express";
import { DashboardController } from "../controllers/DashboardController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const controller = new DashboardController();

router.get("/stats", requirePermission("dashboard.view"), (req, res) => controller.getStats(req, res));
router.get("/projects", requirePermission("dashboard.view"), (req, res) => controller.getRecentProjects(req, res));

export default router;
