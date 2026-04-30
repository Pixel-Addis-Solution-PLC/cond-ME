import { Router } from "express";
import { FormController } from "../controllers/FormController";
import { requirePermission } from "../middleware/authMiddleware";

const router = Router();
const formController = new FormController();

// Form Definitions
router.get("/", requirePermission("forms.view"), (req, res) => formController.getAllForms(req, res));
router.get("/:id", requirePermission("forms.view"), (req, res) => formController.getForm(req, res));
router.post("/", requirePermission("forms.create"), (req, res) => formController.createForm(req, res));
router.put("/:id", requirePermission("forms.edit"), (req, res) => formController.updateForm(req, res));
router.delete("/:id", requirePermission("forms.delete"), (req, res) => formController.deleteForm(req, res));
router.post("/:id/clone", requirePermission("forms.create"), (req, res) => formController.cloneForm(req, res));

// Form Records
router.get("/records/all", requirePermission("forms.view"), (req, res) => formController.getRecords(req, res));
router.post("/records", requirePermission("forms.edit"), (req, res) => formController.createRecord(req, res));
router.put("/records/:id", requirePermission("forms.edit"), (req, res) => formController.updateRecord(req, res));
router.delete("/records/:id", requirePermission("forms.delete"), (req, res) => formController.deleteRecord(req, res));

// Public Forms
router.get("/public/:slug", (req, res) => formController.getPublicForm(req, res));
router.post("/public/:slug/submit", (req, res) => formController.submitPublicRecord(req, res));

export default router;
