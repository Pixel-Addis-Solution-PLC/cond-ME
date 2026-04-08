import { Router } from "express";
import { DashboardController } from "../controllers/DashboardController";

const router = Router();
const controller = new DashboardController();

router.get("/stats", (req, res) => controller.getStats(req, res));
router.get("/projects", (req, res) => controller.getRecentProjects(req, res));

export default router;
