import * as fs from "fs";
import * as path from "path";
import * as cron from "node-cron";
import { AppDataSource } from "../data-source";
import { LogframeNode, LogframeNodeType } from "../entities/LogframeNode";
import { User } from "../entities/User";
import { Project } from "../entities/Project";
import {
  sendActivityDeadlineEmail,
  sendProjectDeadlineEmail,
  verifySmtpConnection,
} from "./emailService";

// ── Constants ──────────────────────────────────────────────────────────────────
const ACTIVITY_NOTIFY_DAYS = [5, 3, 1];
const PROJECT_NOTIFY_DAYS = [5, 3, 1, 0]; // 0 = deadline reached today
const SENT_LOG_PATH = path.resolve(__dirname, "../../notificationsSent.json");

// ── Sent-log helpers ───────────────────────────────────────────────────────────
interface SentLog {
  [key: string]: boolean;
}

function loadSentLog(): SentLog {
  try {
    if (fs.existsSync(SENT_LOG_PATH)) {
      const raw = fs.readFileSync(SENT_LOG_PATH, "utf-8");
      return JSON.parse(raw) as SentLog;
    }
  } catch {
    // corrupt file – start fresh
  }
  return {};
}

function saveSentLog(log: SentLog): void {
  try {
    fs.writeFileSync(SENT_LOG_PATH, JSON.stringify(log, null, 2), "utf-8");
  } catch (err) {
    console.error("[Notifications] Failed to save sent log:", err);
  }
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function activitySentKey(activityId: string, daysLeft: number): string {
  return `activity-${activityId}-${daysLeft}-${todayStr()}`;
}

function projectSentKey(projectId: string, daysLeft: number): string {
  return `project-${projectId}-${daysLeft}-${todayStr()}`;
}

function formatEndDate(value: Date | string | undefined): string | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length >= 10 ? trimmed.slice(0, 10) : trimmed;
  }
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return null;
}

// ── Days-remaining helper ──────────────────────────────────────────────────────
function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const end = new Date(dateStr);
  if (isNaN(end.getTime())) return null;
  const now = new Date();
  const nowDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endDay - nowDay) / (1000 * 60 * 60 * 24));
}

// ── Resolve recipient emails ───────────────────────────────────────────────────
async function resolveRecipients(
  responsibles: string[]
): Promise<{ email: string; name: string }[]> {
  if (!responsibles || responsibles.length === 0) return [];

  const userRepo = AppDataSource.getRepository(User);
  const allUsers = await userRepo.find({ where: { isActive: true } });

  const results: { email: string; name: string }[] = [];

  for (const responsible of responsibles) {
    if (!responsible) continue;
    const trimmed = responsible.trim();

    if (trimmed.includes("@")) {
      const user = allUsers.find(
        (u) => u.email.toLowerCase() === trimmed.toLowerCase()
      );
      results.push({ email: trimmed, name: user?.name || trimmed });
    } else {
      const user = allUsers.find(
        (u) => u.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (user) {
        results.push({ email: user.email, name: user.name });
      } else {
        console.warn(
          `[Notifications] Could not resolve email for responsible: "${trimmed}"`
        );
      }
    }
  }

  const seen = new Set<string>();
  return results.filter(({ email }) => {
    if (seen.has(email)) return false;
    seen.add(email);
    return true;
  });
}

function collectActivityResponsibles(activity: LogframeNode): string[] {
  const found: string[] = [];
  if (Array.isArray(activity.metadata?.responsibles)) {
    for (const r of activity.metadata.responsibles) {
      if (typeof r === "string" && r.trim()) found.push(r.trim());
    }
  }
  if (typeof activity.metadata?.responsible === "string" && activity.metadata.responsible.trim()) {
    found.push(activity.metadata.responsible.trim());
  }
  return found;
}

function projectMetadataResponsibles(project: Project): string[] {
  if (!Array.isArray(project.metadata?.responsibles)) return [];
  return project.metadata.responsibles.filter(
    (r: unknown) => typeof r === "string" && r.trim()
  ) as string[];
}

async function resolveProjectDeadlineRecipients(
  project: Project,
  activities: LogframeNode[],
): Promise<{ email: string; name: string }[]> {
  const unique = new Set<string>();

  for (const activity of activities) {
    if (activity.projectId !== project.id) continue;
    for (const name of collectActivityResponsibles(activity)) {
      unique.add(name);
    }
  }

  for (const name of projectMetadataResponsibles(project)) {
    unique.add(name);
  }

  return resolveRecipients([...unique]);
}

async function runActivityNotificationCheck(
  sentLog: SentLog
): Promise<boolean> {
  let logDirty = false;

  const nodeRepo = AppDataSource.getRepository(LogframeNode);
  const projectRepo = AppDataSource.getRepository(Project);

  const activities = await nodeRepo.find({
    where: { type: LogframeNodeType.ACTIVITY },
  });

  console.log(`[Notifications] Found ${activities.length} activities to check`);

  for (const activity of activities) {
    const endDate: string | undefined =
      activity.metadata?.endDate ||
      activity.metadata?.plannedTimeline?.[0]?.endDate;

    if (!endDate) continue;

    const days = daysUntil(endDate);
    if (days === null || days < 0) continue;
    if (!ACTIVITY_NOTIFY_DAYS.includes(days)) continue;

    const key = activitySentKey(activity.id, days);
    if (sentLog[key]) continue;

    let projectTitle = "Unknown Project";
    let projectLabel = "";
    const project = await projectRepo.findOneBy({ id: activity.projectId });
    if (project) {
      projectTitle = project.title;
      projectLabel = project.code || "";
    }

    const responsibles: string[] = Array.isArray(activity.metadata?.responsibles)
      ? activity.metadata.responsibles
      : activity.metadata?.responsible
      ? [activity.metadata.responsible]
      : [];

    const recipients = await resolveRecipients(responsibles);

    if (recipients.length === 0) {
      console.log(
        `[Notifications] Activity "${activity.title}" has no resolvable recipients — skipping`
      );
      sentLog[key] = true;
      logDirty = true;
      continue;
    }

    for (const recipient of recipients) {
      try {
        await sendActivityDeadlineEmail({
          to: recipient.email,
          recipientName: recipient.name,
          activityTitle: activity.title,
          activityCode: activity.code || "",
          projectLabel,
          projectTitle,
          endDate,
          daysLeft: days,
        });
        console.log(
          `[Notifications] ✅ Sent activity ${days}-day reminder for "${activity.title}" → ${recipient.email}`
        );
      } catch (emailErr) {
        console.error(
          `[Notifications] ❌ Failed to send activity email to ${recipient.email}:`,
          emailErr
        );
      }
    }

    sentLog[key] = true;
    logDirty = true;
  }

  return logDirty;
}

async function runProjectNotificationCheck(
  sentLog: SentLog
): Promise<boolean> {
  let logDirty = false;

  const projectRepo = AppDataSource.getRepository(Project);
  const nodeRepo = AppDataSource.getRepository(LogframeNode);
  const projects = await projectRepo.find();
  const activities = await nodeRepo.find({
    where: { type: LogframeNodeType.ACTIVITY },
  });

  console.log(`[Notifications] Found ${projects.length} projects to check`);

  for (const project of projects) {
    const endDate = formatEndDate(project.endDate);
    if (!endDate) continue;

    const days = daysUntil(endDate);
    if (days === null || days < 0) continue;
    if (!PROJECT_NOTIFY_DAYS.includes(days)) continue;

    const key = projectSentKey(project.id, days);
    if (sentLog[key]) continue;

    const recipients = await resolveProjectDeadlineRecipients(project, activities);

    if (recipients.length === 0) {
      console.log(
        `[Notifications] Project "${project.title}" has no resolvable responsibles (add responsibles on activities or project) — skipping`
      );
      sentLog[key] = true;
      logDirty = true;
      continue;
    }

    for (const recipient of recipients) {
      try {
        await sendProjectDeadlineEmail({
          to: recipient.email,
          recipientName: recipient.name,
          projectLabel: project.code || "",
          projectTitle: project.title,
          endDate,
          daysLeft: days,
        });
        console.log(
          `[Notifications] ✅ Sent project ${days}-day reminder for "${project.title}" → ${recipient.email}`
        );
      } catch (emailErr) {
        console.error(
          `[Notifications] ❌ Failed to send project email to ${recipient.email}:`,
          emailErr
        );
      }
    }

    sentLog[key] = true;
    logDirty = true;
  }

  return logDirty;
}

async function runNotificationCheck(): Promise<void> {
  console.log(`[Notifications] Running deadline check at ${new Date().toISOString()}`);

  const sentLog = loadSentLog();
  let logDirty = false;

  try {
    logDirty = (await runProjectNotificationCheck(sentLog)) || logDirty;
    logDirty = (await runActivityNotificationCheck(sentLog)) || logDirty;
  } catch (err) {
    console.error("[Notifications] Error during notification check:", err);
  }

  if (logDirty) saveSentLog(sentLog);

  console.log(`[Notifications] Check complete`);
}

function pruneOldSentLogs(): void {
  try {
    const log = loadSentLog();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    let pruned = false;
    for (const key of Object.keys(log)) {
      const datePart = key.slice(-10);
      if (datePart < cutoffStr) {
        delete log[key];
        pruned = true;
      }
    }
    if (pruned) {
      saveSentLog(log);
      console.log("[Notifications] Pruned old sent-log entries");
    }
  } catch {
    // non-critical
  }
}

export async function startNotificationScheduler(): Promise<void> {
  console.log("[Notifications] Starting deadline notification scheduler");

  verifySmtpConnection().catch(() => {});

  await runNotificationCheck();

  cron.schedule("0 8 * * *", async () => {
    console.log("[Notifications] Triggering daily scheduled notification check");
    pruneOldSentLogs();
    await runNotificationCheck();
  });

  console.log(
    `[Notifications] Scheduler active — daily cron at 8:00 AM (projects: ${PROJECT_NOTIFY_DAYS.join(", ")} days; activities: ${ACTIVITY_NOTIFY_DAYS.join(", ")} days)`
  );
}
