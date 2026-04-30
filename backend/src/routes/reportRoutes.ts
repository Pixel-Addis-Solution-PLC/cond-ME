import { Router } from "express";
import { ReportController } from "../controllers/ReportController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const controller = new ReportController();

router.get("/", requirePermission("analytics.view"), (req, res) => controller.getAll(req, res));
router.get("/:id/execute", requirePermission("analytics.view"), (req, res) => controller.execute(req, res));
router.post("/", requirePermission("analytics.view"), (req, res) => controller.create(req, res));
router.put("/:id", requirePermission("analytics.view"), (req, res) => controller.update(req, res));
router.delete("/:id", requirePermission("analytics.view"), (req, res) => controller.delete(req, res));

export default router;
