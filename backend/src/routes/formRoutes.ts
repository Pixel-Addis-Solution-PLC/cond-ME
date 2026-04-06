import { Router } from "express";
import { FormController } from "../controllers/FormController";

const router = Router();
const formController = new FormController();

// Form Definitions
router.get("/", (req, res) => formController.getAllForms(req, res));
router.get("/:id", (req, res) => formController.getForm(req, res));
router.post("/", (req, res) => formController.createForm(req, res));
router.put("/:id", (req, res) => formController.updateForm(req, res));
router.delete("/:id", (req, res) => formController.deleteForm(req, res));
router.post("/:id/clone", (req, res) => formController.cloneForm(req, res));

// Form Records
router.get("/records/all", (req, res) => formController.getRecords(req, res));
router.post("/records", (req, res) => formController.createRecord(req, res));
router.put("/records/:id", (req, res) => formController.updateRecord(req, res));
router.delete("/records/:id", (req, res) => formController.deleteRecord(req, res));

// Public Forms
router.get("/public/:slug", (req, res) => formController.getPublicForm(req, res));
router.post("/public/:slug/submit", (req, res) => formController.submitPublicRecord(req, res));

export default router;
