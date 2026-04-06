import { Router } from "express";
import { IndicatorController } from "../controllers/IndicatorController";

const router = Router();
const controller = new IndicatorController();

router.get("/project/:projectId", (req, res) => controller.getAllByProject(req, res));
router.get("/:id", (req, res) => controller.getIndicator(req, res));
router.post("/", (req, res) => controller.addIndicator(req, res));
router.post("/:id/comments", (req, res) => controller.addComment(req, res));
router.put("/:id", (req, res) => controller.updateIndicator(req, res));
router.delete("/:id", (req, res) => controller.deleteIndicator(req, res));
router.post("/results", (req, res) => controller.addResult(req, res));

export default router;
