import { Router } from "express";
import { PermissionController } from "../controllers/PermissionController";

const router = Router();
const permissionController = new PermissionController();

router.get("/", (req, res) => permissionController.getAll(req, res));
router.post("/", (req, res) => permissionController.create(req, res));
router.put("/:id", (req, res) => permissionController.update(req, res));
router.delete("/:id", (req, res) => permissionController.delete(req, res));

export default router;
