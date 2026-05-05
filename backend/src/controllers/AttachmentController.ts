import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Attachment, AttachmentType } from "../entities/Attachment";
import path from "path";
import fs from "fs";

const UPLOAD_DIR = path.join(__dirname, "../../uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export class AttachmentController {
  private repo = AppDataSource.getRepository(Attachment);

  async getAll(req: Request, res: Response) {
    try {
      const { projectId, nodeId } = req.query;
      const where: any = {};
      if (projectId) where.projectId = projectId;
      if (nodeId) where.nodeId = nodeId;

      const items = await this.repo.find({
        where,
        relations: ["project", "node", "uploadedBy"],
        order: { createdAt: "DESC" },
      });
      return res.json(items);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async uploadFile(req: Request, res: Response) {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ message: "No file uploaded" });

      const { projectId, nodeId, uploadedById, title } = req.body;

      const mimeType = file.mimetype;
      const type = mimeType.startsWith("image/")
        ? AttachmentType.IMAGE
        : AttachmentType.FILE;

      const attachment = this.repo.create({
        name: title || file.originalname,
        originalName: file.originalname,
        type,
        url: `/uploads/${file.filename}`,
        mimeType,
        size: file.size,
        projectId: projectId || null,
        nodeId: nodeId || null,
        uploadedById: uploadedById || null,
      });

      const result = await this.repo.save(attachment);
      const saved = await this.repo.findOne({
        where: { id: result.id },
        relations: ["project", "node", "uploadedBy"],
      });
      return res.status(201).json(saved);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async createLink(req: Request, res: Response) {
    try {
      const { name, url, projectId, nodeId, uploadedById } = req.body;
      if (!name || !url) return res.status(400).json({ message: "name and url are required" });

      const attachment = this.repo.create({
        name,
        type: AttachmentType.LINK,
        url,
        projectId: projectId || null,
        nodeId: nodeId || null,
        uploadedById: uploadedById || null,
      });

      const result = await this.repo.save(attachment);
      const saved = await this.repo.findOne({
        where: { id: result.id },
        relations: ["project", "node", "uploadedBy"],
      });
      return res.status(201).json(saved);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const attachment = await this.repo.findOneBy({ id: id as any });
      if (!attachment) return res.status(404).json({ message: "Not found" });

      // Delete physical file if it's not a link
      if (attachment.type !== AttachmentType.LINK) {
        const filePath = path.join(__dirname, "../../", attachment.url);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }

      await this.repo.delete(id);
      return res.status(204).send();
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async download(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const attachment = await this.repo.findOneBy({ id: id as any });
      if (!attachment) return res.status(404).json({ message: "Attachment not found" });

      if (attachment.type === AttachmentType.LINK) {
        return res.redirect(attachment.url);
      }

      const filePath = path.join(__dirname, "../../", attachment.url);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Physical file not found" });
      }

      const isDownload = req.query.download === "true";
      
      if (isDownload) {
        return res.download(filePath, attachment.name);
      } else {
        // For viewing, we let the browser handle it if it can
        return res.sendFile(filePath);
      }
    } catch (e) {
      console.error(e);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
