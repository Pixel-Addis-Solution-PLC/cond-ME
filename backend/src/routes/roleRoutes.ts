import { Router } from "express";
import { RoleController } from "../controllers/RoleController";

const router = Router();
const roleController = new RoleController();

router.get("/", (req, res) => roleController.getAll(req, res));
router.post("/", (req, res) => roleController.create(req, res));
router.put("/:id", (req, res) => roleController.update(req, res));
router.delete("/:id", (req, res) => roleController.delete(req, res));

export default router;
