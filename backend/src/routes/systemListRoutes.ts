import { Router } from "express";
import { SystemListController } from "../controllers/SystemListController";

const router = Router();
const listController = new SystemListController();

router.get("/", (req, res) => listController.getAll(req, res));
router.get("/:id", (req, res) => listController.getOne(req, res));
router.post("/", (req, res) => listController.create(req, res));
router.put("/:id", (req, res) => listController.update(req, res));
router.delete("/:id", (req, res) => listController.delete(req, res));

export default router;
