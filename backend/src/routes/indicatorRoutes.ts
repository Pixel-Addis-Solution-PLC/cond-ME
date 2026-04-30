import { Router } from "express";
import { IndicatorController } from "../controllers/IndicatorController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const controller = new IndicatorController();

router.get("/project/:projectId", requirePermission("logframe.view"), (req, res) => controller.getAllByProject(req, res));
router.get("/:id", requirePermission("logframe.view"), (req, res) => controller.getIndicator(req, res));
router.post("/", requirePermission("indicators.create"), (req, res) => controller.addIndicator(req, res));
router.post("/:id/comments", requirePermission("logframe.view"), (req, res) => controller.addComment(req, res));
router.put("/:id", requirePermission("indicators.edit"), (req, res) => controller.updateIndicator(req, res));
router.delete("/:id", requirePermission("indicators.delete"), (req, res) => controller.deleteIndicator(req, res));
router.post("/results", requirePermission("results.create"), (req, res) => controller.addResult(req, res));
router.put("/results/:id", requirePermission("results.edit"), (req, res) => controller.updateResult(req, res));
router.delete("/results/:id", requirePermission("results.delete"), (req, res) => controller.deleteResult(req, res));
router.post("/project/:projectId/calculate", requirePermission("indicators.view"), (req, res) => controller.calculateProjectIndicators(req, res));

export default router;
