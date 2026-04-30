import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { AttendanceSession } from "../entities/AttendanceSession";
import { AttendanceRecord } from "../entities/AttendanceRecord";
import { z } from "zod";

const sessionSchema = z.object({
  title: z.string().min(1),
  organization: z.string().optional(),
  projectTitle: z.string().optional(),
  location: z.string().optional(),
  date: z.string(),
});

const recordSchema = z.object({
  no: z.number(),
  name: z.string().min(1),
  pen: z.boolean().default(false),
  noteBook: z.boolean().default(false),
  consentAccept: z.boolean().default(false),
  consentNotWilling: z.boolean().default(false),
  signature: z.string().optional(),
  remark: z.string().optional(),
});

export class AttendanceController {
  private sessionRepo = AppDataSource.getRepository(AttendanceSession);
  private recordRepo = AppDataSource.getRepository(AttendanceRecord);

  // --- Sessions ---

  async getAllSessions(req: Request, res: Response) {
    try {
      const sessions = await this.sessionRepo.find({
        order: { date: "DESC" },
        relations: ["records"],
      });
      return res.json(sessions);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getSession(req: Request, res: Response) {
    try {
      const session = await this.sessionRepo.findOne({
        where: { id: req.params.id as string },
        relations: ["records"],
      });
      if (!session) return res.status(404).json({ message: "Not found" });
      // sort records by no
      session.records.sort((a, b) => a.no - b.no);
      return res.json(session);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async createSession(req: Request, res: Response) {
    try {
      const data = sessionSchema.parse(req.body);
      const session = this.sessionRepo.create({ ...data, date: new Date(data.date) } as any);
      const result = await this.sessionRepo.save(session);
      return res.status(201).json(result);
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: e.issues });
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async updateSession(req: Request, res: Response) {
    try {
      const session = await this.sessionRepo.findOneBy({ id: req.params.id as string });
      if (!session) return res.status(404).json({ message: "Not found" });
      const data = sessionSchema.partial().parse(req.body);
      this.sessionRepo.merge(session, { ...data, date: data.date ? new Date(data.date) : session.date } as any);
      const result = await this.sessionRepo.save(session);
      return res.json(result);
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: e.issues });
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async deleteSession(req: Request, res: Response) {
    try {
      await this.sessionRepo.delete(req.params.id);
      return res.json({ message: "Deleted" });
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // --- Records ---

  async getRecords(req: Request, res: Response) {
    try {
      const records = await this.recordRepo.find({
        where: { sessionId: req.params.sessionId as string },
        order: { no: "ASC" },
      });
      return res.json(records);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async upsertRecords(req: Request, res: Response) {
    try {
      const sessionId = req.params.sessionId as string;
      const session = await this.sessionRepo.findOneBy({ id: sessionId as string });
      if (!session) return res.status(404).json({ message: "Session not found" });

      const rows = z.array(recordSchema).parse(req.body);

      // Delete existing and re-insert (simple bulk upsert)
      await this.recordRepo.delete({ sessionId: sessionId as any });
      const records = rows.map((r) => this.recordRepo.create({ ...r, sessionId } as any));
      const result = await this.recordRepo.save(records as any[]);
      return res.json(result);
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: e.issues });
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
