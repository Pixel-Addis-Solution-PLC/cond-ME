import { Router } from "express";
import multer from "multer";
import path from "path";
import crypto from "crypto";
import { AttachmentController } from "../controllers/AttachmentController";

const storage = multer.diskStorage({
  destination: path.join(__dirname, "../../uploads"),
  filename: (_req, file, cb) => {
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

const router = Router();
const ctrl = new AttachmentController();

router.get("/", (req, res) => ctrl.getAll(req, res));
router.post("/upload", upload.single("file"), (req, res) => ctrl.uploadFile(req, res));
router.post("/link", (req, res) => ctrl.createLink(req, res));
router.delete("/:id", (req, res) => ctrl.delete(req, res));

export default router;
