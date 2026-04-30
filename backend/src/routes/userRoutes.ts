import { Router } from "express";
import { UserController } from "../controllers/UserController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const userController = new UserController();

router.get("/", requirePermission("users.view"), (req, res) => userController.getAll(req, res));
router.post("/", requirePermission("users.create"), (req, res) => userController.create(req, res));
router.put("/:id", requirePermission("users.edit"), (req, res) => userController.update(req, res));
router.post("/:id/reset-password", requirePermission("users.edit"), (req, res) => userController.resetPassword(req, res));
router.post("/:id/change-password", (req, res) => userController.changePassword(req, res));
router.delete("/:id", requirePermission("users.delete"), (req, res) => userController.delete(req, res));

export default router;
