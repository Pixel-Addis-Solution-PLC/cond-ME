import { Router } from "express";
import { AttendanceController } from "../controllers/AttendanceController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const ctrl = new AttendanceController();

router.get("/", requirePermission("attendance.view"), (req, res) => ctrl.getAllSessions(req, res));
router.get("/:id", requirePermission("attendance.view"), (req, res) => ctrl.getSession(req, res));
router.post("/", requirePermission("attendance.create"), (req, res) => ctrl.createSession(req, res));
router.put("/:id", requirePermission("attendance.edit"), (req, res) => ctrl.updateSession(req, res));
router.delete("/:id", requirePermission("attendance.delete"), (req, res) => ctrl.deleteSession(req, res));

router.get("/:sessionId/records", requirePermission("attendance.view"), (req, res) => ctrl.getRecords(req, res));
router.put("/:sessionId/records", requirePermission("attendance.edit"), (req, res) => ctrl.upsertRecords(req, res));

export default router;
