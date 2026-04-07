import { Router } from "express";
import { LogframeController } from "../controllers/LogframeController";
import multer from "multer";

const router = Router();
const controller = new LogframeController();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/project/:projectId", (req, res) => controller.getTree(req, res));
router.post("/", (req, res) => controller.create(req, res));

// Real Import/Export routes
router.get("/template", (req, res) => controller.generateTemplate(req, res));
router.post("/import/:projectId", upload.single("file"), (req, res) => controller.importNodes(req, res));
router.get("/export/:projectId", (req, res) => controller.exportNodes(req, res));

router.get("/:id", (req, res) => controller.getOne(req, res));
router.post("/:id/duplicate", (req, res) => controller.duplicateNode(req, res));
router.get("/:id/comments", (req, res) => controller.getComments(req, res));
router.post("/:id/comments", (req, res) => controller.addComment(req, res));
router.put("/reorder", (req, res) => controller.reorder(req, res));
router.put("/:id", (req, res) => controller.update(req, res));
router.delete("/:id", (req, res) => controller.delete(req, res));

export default router;
