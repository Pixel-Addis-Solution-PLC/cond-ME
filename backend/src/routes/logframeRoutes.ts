import { Router } from "express";
import { LogframeController } from "../controllers/LogframeController";
import { requirePermission } from "../middleware/authMiddleware";
import multer from "multer";

const router = Router();
const controller = new LogframeController();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/project/:projectId", requirePermission("logframe.view"), (req, res) => controller.getTree(req, res));
router.post("/", requirePermission("logframe.create"), (req, res) => controller.create(req, res));

// Real Import/Export routes
router.get("/template", requirePermission("logframe.create"), (req, res) => controller.generateTemplate(req, res));
router.post("/import/:projectId", requirePermission("logframe.create"), upload.single("file"), (req, res) => controller.importNodes(req, res));
router.get("/export/:projectId", requirePermission("logframe.view"), (req, res) => controller.exportNodes(req, res));

router.get("/:id", requirePermission("logframe.view"), (req, res) => controller.getOne(req, res));
router.post("/:id/duplicate", requirePermission("logframe.create"), (req, res) => controller.duplicateNode(req, res));
router.get("/:id/comments", requirePermission("logframe.view"), (req, res) => controller.getComments(req, res));
router.post("/:id/comments", requirePermission("logframe.view"), (req, res) => controller.addComment(req, res));
router.put("/reorder", requirePermission("logframe.edit"), (req, res) => controller.reorder(req, res));
router.put("/:id", requirePermission("logframe.edit"), (req, res) => controller.update(req, res));
router.post("/:id/disaggregations", requirePermission("logframe.edit"), (req, res) => controller.saveDisaggregations(req, res));
router.delete("/:id", requirePermission("logframe.delete"), (req, res) => controller.delete(req, res));

export default router;
