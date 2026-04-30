import { Router } from "express";
import multer from "multer";
import path from "path";
import crypto from "crypto";
import { AttachmentController } from "../controllers/AttachmentController";
import { requirePermission } from "../middleware/authMiddleware";

const storage = multer.diskStorage({
  destination: path.join(__dirname, "../../uploads"),
  filename: (_req, file, cb) => {
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 30 * 1024 * 1024 } });

const router = Router();
const ctrl = new AttachmentController();

router.get("/", requirePermission("files.view"), (req, res) => ctrl.getAll(req, res));
router.get("/download/:id", requirePermission("files.view"), (req, res) => ctrl.download(req, res));
router.post("/upload", requirePermission("files.create"), upload.single("file"), (req, res) => ctrl.uploadFile(req, res));
router.post("/link", requirePermission("files.create"), (req, res) => ctrl.createLink(req, res));
router.delete("/:id", requirePermission("files.delete"), (req, res) => ctrl.delete(req, res));

export default router;
