import { Router } from "express";
import { SystemListController } from "../controllers/SystemListController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const listController = new SystemListController();

router.get("/", requirePermission("lists.view"), (req, res) => listController.getAll(req, res));
router.get("/:id", requirePermission("lists.view"), (req, res) => listController.getOne(req, res));
router.post("/", requirePermission("lists.create"), (req, res) => listController.create(req, res));
router.put("/:id", requirePermission("lists.edit"), (req, res) => listController.update(req, res));
router.delete("/:id", requirePermission("lists.delete"), (req, res) => listController.delete(req, res));

export default router;
