import * as fs from "fs";
import * as path from "path";
import * as cron from "node-cron";
import { AppDataSource } from "../data-source";
import { LogframeNode, LogframeNodeType } from "../entities/LogframeNode";
import { User } from "../entities/User";
import { Project } from "../entities/Project";
import { sendActivityDeadlineEmail, verifySmtpConnection } from "./emailService";

// ── Constants ──────────────────────────────────────────────────────────────────
const NOTIFY_DAYS = [5, 3, 1]; // days-before-end to notify
const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // every 24 hours
const SENT_LOG_PATH = path.resolve(__dirname, "../../notificationsSent.json");

// ── Sent-log helpers ───────────────────────────────────────────────────────────
interface SentLog {
  /** key: `<activityId>-<daysLeft>-<YYYY-MM-DD>` */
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
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function sentKey(activityId: string, daysLeft: number): string {
  return `${activityId}-${daysLeft}-${todayStr()}`;
}

// ── Days-remaining helper ──────────────────────────────────────────────────────
function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const end = new Date(dateStr);
  if (isNaN(end.getTime())) return null;
  // compare date-only (strip time)
  const now = new Date();
  const nowDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endDay - nowDay) / (1000 * 60 * 60 * 24));
}

// ── Resolve recipient emails ───────────────────────────────────────────────────
/**
 * `metadata.responsibles` may contain:
 *   - email addresses  → use directly
 *   - user display names → look up in users table
 * Returns array of { email, name } pairs.
 */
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

    // Check if it looks like an email
    if (trimmed.includes("@")) {
      // find user by email to get name
      const user = allUsers.find(
        (u) => u.email.toLowerCase() === trimmed.toLowerCase()
      );
      results.push({ email: trimmed, name: user?.name || trimmed });
    } else {
      // match by name (case-insensitive, partial ok)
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

  // deduplicate by email
  const seen = new Set<string>();
  return results.filter(({ email }) => {
    if (seen.has(email)) return false;
    seen.add(email);
    return true;
  });
}

// ── Core check ────────────────────────────────────────────────────────────────
async function runNotificationCheck(): Promise<void> {
  console.log(`[Notifications] Running deadline check at ${new Date().toISOString()}`);

  const sentLog = loadSentLog();
  let logDirty = false;

  try {
    const nodeRepo = AppDataSource.getRepository(LogframeNode);
    const projectRepo = AppDataSource.getRepository(Project);

    // Fetch all ACTIVITY nodes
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
      if (days === null) continue;

      // Only act on our target thresholds
      if (!NOTIFY_DAYS.includes(days)) continue;

      const key = sentKey(activity.id, days);
      if (sentLog[key]) {
        // already sent today
        continue;
      }

      // Resolve project title
      let projectTitle = "Unknown Project";
      try {
        const project = await projectRepo.findOneBy({ id: activity.projectId });
        if (project) projectTitle = project.title;
      } catch {
        // non-critical
      }

      // Resolve recipients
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
        // still mark as processed to avoid rechecking every minute
        sentLog[key] = true;
        logDirty = true;
        continue;
      }

      // Send to each recipient
      for (const recipient of recipients) {
        try {
          await sendActivityDeadlineEmail({
            to: recipient.email,
            recipientName: recipient.name,
            activityTitle: activity.title,
            activityCode: activity.code || "",
            projectTitle,
            endDate,
            daysLeft: days,
          });
          console.log(
            `[Notifications] ✅ Sent ${days}-day reminder for "${activity.title}" → ${recipient.email}`
          );
        } catch (emailErr) {
          console.error(
            `[Notifications] ❌ Failed to send email to ${recipient.email}:`,
            emailErr
          );
        }
      }

      // Mark as sent (even if some emails failed — prevents spam on partial failure)
      sentLog[key] = true;
      logDirty = true;
    }
  } catch (err) {
    console.error("[Notifications] Error during notification check:", err);
  }

  if (logDirty) saveSentLog(sentLog);

  console.log(`[Notifications] Check complete`);
}

// ── Periodic log cleanup (keep only last 30 days of keys) ────────────────────
function pruneOldSentLogs(): void {
  try {
    const log = loadSentLog();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    let pruned = false;
    for (const key of Object.keys(log)) {
      // key format: <uuid>-<days>-<YYYY-MM-DD>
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

// ── Public: start the scheduler ───────────────────────────────────────────────
export async function startNotificationScheduler(): Promise<void> {
  console.log("[Notifications] Starting activity deadline notification scheduler");

  // Verify SMTP on startup (non-blocking – don't kill the server if SMTP is down)
  verifySmtpConnection().catch(() => {});

  // Run immediately on startup to verify logic and catch outstanding notifications
  await runNotificationCheck();

  // Schedule to run every morning at 08:00 AM
  cron.schedule("0 8 * * *", async () => {
    console.log("[Notifications] Triggering daily scheduled notification check");
    pruneOldSentLogs();
    await runNotificationCheck();
  });

  console.log(
    `[Notifications] Scheduler active — daily cron scheduled for 8:00 AM (monitoring ${NOTIFY_DAYS.join(", ")}-day thresholds)`
  );
}
