import { Router } from "express";
import { AttendanceController } from "../controllers/AttendanceController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const ctrl = new AttendanceController();

router.get("/node/:nodeId", requirePermission("attendance.view"), (req, res) => ctrl.getRecordsByNode(req, res));
router.put("/node/:nodeId/records", requirePermission("attendance.edit"), (req, res) => ctrl.upsertRecordsByNode(req, res));

router.get("/reports", (req, res) => ctrl.getAggregateReports(req, res));

export default router;
