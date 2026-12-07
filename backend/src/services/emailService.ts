import nodemailer from "nodemailer";

// ── Transporter ────────────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "eportal.cond-net.org",
  port: parseInt(process.env.SMTP_PORT || "465", 10),
  secure: true, // SSL on port 465
  auth: {
    user: process.env.SMTP_USER || "info@eportal.cond-net.org",
    pass: process.env.SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false, // allow self-signed certs on cPanel servers
  },
});

// ── Types ──────────────────────────────────────────────────────────────────────
export interface DeadlineEmailOptions {
  to: string;
  recipientName: string;
  activityTitle: string;
  activityCode: string;
  projectLabel: string;
  projectTitle: string;
  endDate: string;
  daysLeft: number;
}

export interface ProjectDeadlineEmailOptions {
  to: string;
  recipientName: string;
  projectLabel: string;
  projectTitle: string;
  endDate: string;
  daysLeft: number;
}

function urgencyStyle(daysLeft: number) {
  if (daysLeft === 0) {
    return { color: "#dc2626", label: "DEADLINE REACHED TODAY" };
  }
  if (daysLeft === 1) {
    return { color: "#ef4444", label: "URGENT – 1 Day Left" };
  }
  if (daysLeft === 3) {
    return { color: "#f97316", label: "3 Days Remaining" };
  }
  return { color: "#3b82f6", label: "5 Days Remaining" };
}

// ── HTML Template ──────────────────────────────────────────────────────────────
function buildEmailHtml(opts: DeadlineEmailOptions): string {
  const { color: urgencyColor, label: urgencyLabel } = urgencyStyle(opts.daysLeft);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Activity Deadline Reminder</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%);padding:32px 40px;text-align:center;">
              <p style="margin:0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Condalto Portal</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Activity Deadline Reminder</h1>
            </td>
          </tr>

          <!-- Urgency Badge -->
          <tr>
            <td style="padding:0 40px;">
              <div style="margin-top:-18px;display:inline-block;">
                <span style="background:${urgencyColor};color:#fff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;padding:6px 18px;border-radius:30px;box-shadow:0 2px 8px rgba(0,0,0,0.15);">
                  ${urgencyLabel}
                </span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.6;">
                Dear <strong>${opts.recipientName}</strong>,
              </p>
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.7;">
                This is a reminder that the following activity is approaching its end date.
                Please review the progress and take any necessary action before the deadline.
              </p>

              <!-- Activity Card -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #e2e8f0;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Activity</p>
                    <p style="margin:0;font-size:16px;font-weight:700;color:#111827;">
                      ${opts.activityCode ? `<span style="background:#eff6ff;color:#2563eb;font-size:11px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;">${opts.activityCode}</span>` : ""}
                      ${opts.activityTitle}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #e2e8f0;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Project</p>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">
                      ${opts.projectLabel ? `<span style="background:#f3f4f6;color:#6b7280;font-size:10px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;letter-spacing:0.5px;text-transform:uppercase;">${opts.projectLabel}</span>` : ""}
                      ${opts.projectTitle}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="50%">
                          <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">End Date</p>
                          <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">📅 ${opts.endDate}</p>
                        </td>
                        <td width="50%" align="right">
                          <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Days Remaining</p>
                          <p style="margin:0;font-size:28px;font-weight:900;color:${urgencyColor};line-height:1;">${opts.daysLeft}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin:28px 0 0;color:#6b7280;font-size:13px;line-height:1.6;">
                Please log in to the portal to review the activity status and ensure timely completion.
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:0 40px 32px;" align="center">
              <a href="https://emportal.cond-net.org"
                style="display:inline-block;background:#2563eb;color:#ffffff;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:14px 36px;border-radius:8px;text-decoration:none;box-shadow:0 4px 12px rgba(37,99,235,0.3);">
                Open Portal →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#9ca3af;font-size:11px;">
                This is an automated notification from <strong>Condalto ePortal</strong>.<br/>
                © ${new Date().getFullYear()} COND-NET. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildProjectEmailHtml(opts: ProjectDeadlineEmailOptions): string {
  const { color: urgencyColor, label: urgencyLabel } = urgencyStyle(opts.daysLeft);
  const daysDisplay = opts.daysLeft === 0 ? "0" : String(opts.daysLeft);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project Deadline Reminder</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f 0%,#2563eb 100%);padding:32px 40px;text-align:center;">
              <p style="margin:0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Condalto Portal</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Project Deadline Reminder</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:0 40px;">
              <div style="margin-top:-18px;display:inline-block;">
                <span style="background:${urgencyColor};color:#fff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;padding:6px 18px;border-radius:30px;box-shadow:0 2px 8px rgba(0,0,0,0.15);">
                  ${urgencyLabel}
                </span>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.6;">
                Dear <strong>${opts.recipientName}</strong>,
              </p>
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.7;">
                This is a reminder that the following project is approaching its end date.
                Please review overall project status and ensure timely completion.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #e2e8f0;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Project</p>
                    <p style="margin:0;font-size:16px;font-weight:700;color:#111827;">
                      ${opts.projectLabel ? `<span style="background:#f3f4f6;color:#6b7280;font-size:11px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;letter-spacing:0.5px;text-transform:uppercase;">${opts.projectLabel}</span>` : ""}
                      ${opts.projectTitle}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="50%">
                          <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">End Date</p>
                          <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">📅 ${opts.endDate}</p>
                        </td>
                        <td width="50%" align="right">
                          <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Days Remaining</p>
                          <p style="margin:0;font-size:28px;font-weight:900;color:${urgencyColor};line-height:1;">${daysDisplay}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:28px 0 0;color:#6b7280;font-size:13px;line-height:1.6;">
                You are receiving this because you are listed as a responsible person on this project or one of its activities.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 40px 32px;" align="center">
              <a href="https://emportal.cond-net.org"
                style="display:inline-block;background:#2563eb;color:#ffffff;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:14px 36px;border-radius:8px;text-decoration:none;box-shadow:0 4px 12px rgba(37,99,235,0.3);">
                Open Portal →
              </a>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#9ca3af;font-size:11px;">
                This is an automated notification from <strong>Condalto ePortal</strong>.<br/>
                © ${new Date().getFullYear()} COND-NET. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ── Public API ─────────────────────────────────────────────────────────────────
export async function sendActivityDeadlineEmail(opts: DeadlineEmailOptions): Promise<void> {
  const subjectMap: Record<number, string> = {
    1: `⚠️ URGENT: Activity "${opts.activityTitle}" ends TOMORROW`,
    3: `🔔 Reminder: Activity "${opts.activityTitle}" ends in 3 days`,
    5: `📅 Notice: Activity "${opts.activityTitle}" ends in 5 days`,
  };

  const subject = subjectMap[opts.daysLeft] ||
    `Activity "${opts.activityTitle}" deadline in ${opts.daysLeft} days`;

  await transporter.sendMail({
    from: `"Condalto Portal" <${process.env.SMTP_FROM || "info@eportal.cond-net.org"}>`,
    to: opts.to,
    subject,
    html: buildEmailHtml(opts),
  });
}

export async function sendProjectDeadlineEmail(opts: ProjectDeadlineEmailOptions): Promise<void> {
  const labelPrefix = opts.projectLabel ? `[${opts.projectLabel}] ` : "";
  const subjectMap: Record<number, string> = {
    0: `🚨 ${labelPrefix}Project "${opts.projectTitle}" deadline is TODAY`,
    1: `⚠️ URGENT: ${labelPrefix}Project "${opts.projectTitle}" ends TOMORROW`,
    3: `🔔 Reminder: ${labelPrefix}Project "${opts.projectTitle}" ends in 3 days`,
    5: `📅 Notice: ${labelPrefix}Project "${opts.projectTitle}" ends in 5 days`,
  };

  const subject = subjectMap[opts.daysLeft] ||
    `${labelPrefix}Project "${opts.projectTitle}" deadline in ${opts.daysLeft} days`;

  await transporter.sendMail({
    from: `"Condalto Portal" <${process.env.SMTP_FROM || "info@eportal.cond-net.org"}>`,
    to: opts.to,
    subject,
    html: buildProjectEmailHtml(opts),
  });
}

export interface ActivityCompletedEmailOptions {
  to: string;
  recipientName: string;
  activityTitle: string;
  activityCode: string;
  projectLabel: string;
  projectTitle: string;
  completedDate: string;
  actualValue?: number;
  targetValue?: number;
}

function buildActivityCompletedEmailHtml(opts: ActivityCompletedEmailOptions): string {
  const performanceHtml = (opts.targetValue && opts.targetValue > 0)
    ? `<tr>
        <td style="padding:16px 24px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="50%">
                <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Actual Value</p>
                <p style="margin:0;font-size:20px;font-weight:800;color:#059669;">${opts.actualValue ?? 0}</p>
              </td>
              <td width="50%" align="right">
                <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Target Value</p>
                <p style="margin:0;font-size:20px;font-weight:800;color:#374151;">${opts.targetValue}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Activity Completed</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#065f46 0%,#059669 100%);padding:32px 40px;text-align:center;">
              <p style="margin:0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Condalto Portal</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">✅ Activity Completed</h1>
            </td>
          </tr>

          <!-- Success Badge -->
          <tr>
            <td style="padding:0 40px;">
              <div style="margin-top:-18px;display:inline-block;">
                <span style="background:#10b981;color:#fff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;padding:6px 18px;border-radius:30px;box-shadow:0 2px 8px rgba(0,0,0,0.15);">
                  COMPLETED
                </span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.6;">
                Dear <strong>${opts.recipientName}</strong>,
              </p>
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.7;">
                The following activity has been marked as <strong style="color:#059669;">Completed</strong>.
              </p>

              <!-- Activity Card -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #bbf7d0;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Activity</p>
                    <p style="margin:0;font-size:16px;font-weight:700;color:#111827;">
                      ${opts.activityCode ? `<span style="background:#ecfdf5;color:#059669;font-size:11px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;">${opts.activityCode}</span>` : ""}
                      ${opts.activityTitle}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #bbf7d0;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Project</p>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">
                      ${opts.projectLabel ? `<span style="background:#f3f4f6;color:#6b7280;font-size:10px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;letter-spacing:0.5px;text-transform:uppercase;">${opts.projectLabel}</span>` : ""}
                      ${opts.projectTitle}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #bbf7d0;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Completed On</p>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">📅 ${opts.completedDate}</p>
                  </td>
                </tr>
                ${performanceHtml}
              </table>

              <p style="margin:28px 0 0;color:#6b7280;font-size:13px;line-height:1.6;">
                You can log in to the portal to review the final results and documentation.
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:0 40px 32px;" align="center">
              <a href="https://emportal.cond-net.org"
                style="display:inline-block;background:#059669;color:#ffffff;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:14px 36px;border-radius:8px;text-decoration:none;box-shadow:0 4px 12px rgba(5,150,105,0.3);">
                Open Portal →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#9ca3af;font-size:11px;">
                This is an automated notification from <strong>Condalto ePortal</strong>.<br/>
                © ${new Date().getFullYear()} COND-NET. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendActivityCompletedEmail(opts: ActivityCompletedEmailOptions): Promise<void> {
  const subject = `✅ Activity "${opts.activityTitle}" has been marked as Completed`;

  await transporter.sendMail({
    from: `"Condalto Portal" <${process.env.SMTP_FROM || "info@eportal.cond-net.org"}>`,
    to: opts.to,
    subject,
    html: buildActivityCompletedEmailHtml(opts),
  });
}
export interface ActivityAssignedEmailOptions {
  to: string;
  recipientName: string;
  activityTitle: string;
  activityCode: string;
  projectLabel: string;
  projectTitle: string;
  startDate?: string;
  endDate?: string;
  status: string;
  targetValue?: number;
  unit?: string;
}

function buildActivityAssignedEmailHtml(opts: ActivityAssignedEmailOptions): string {
  const timelineHtml = (opts.startDate || opts.endDate)
    ? `<tr>
        <td style="padding:16px 24px;border-bottom:1px solid #dbeafe;">
          <table width="100%" cellpadding="0" cellspacing="0">
            ${opts.startDate ? `<tr>
              <td width="50%">
                <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Start Date</p>
                <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">📅 ${opts.startDate}</p>
              </td>` : ""}
            ${opts.endDate ? `<td width="50%" ${opts.startDate ? 'align="right"' : ""}>
                <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">End Date</p>
                <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">📅 ${opts.endDate}</p>
              </td>` : ""}
            </tr>
          </table>
        </td>
      </tr>`
    : "";

  const targetHtml = (opts.targetValue && opts.targetValue > 0)
    ? `<tr>
        <td style="padding:16px 24px;">
          <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Target</p>
          <p style="margin:0;font-size:20px;font-weight:800;color:#2563eb;">${opts.targetValue}${opts.unit ? ` <span style="font-size:12px;color:#6b7280;font-weight:600;">${opts.unit}</span>` : ""}</p>
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New Activity Assigned</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e40af 0%,#2563eb 100%);padding:32px 40px;text-align:center;">
              <p style="margin:0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Condalto Portal</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">📋 New Activity Assigned</h1>
            </td>
          </tr>

          <!-- Badge -->
          <tr>
            <td style="padding:0 40px;">
              <div style="margin-top:-18px;display:inline-block;">
                <span style="background:#2563eb;color:#fff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;padding:6px 18px;border-radius:30px;box-shadow:0 2px 8px rgba(0,0,0,0.15);">
                  ${opts.status || "NEW"}
                </span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#374151;font-size:15px;line-height:1.6;">
                Dear <strong>${opts.recipientName}</strong>,
              </p>
              <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.7;">
                You have been assigned as a responsible person for the following activity. Please review the details below.
              </p>

              <!-- Activity Card -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #dbeafe;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Activity</p>
                    <p style="margin:0;font-size:16px;font-weight:700;color:#111827;">
                      ${opts.activityCode ? `<span style="background:#dbeafe;color:#2563eb;font-size:11px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;">${opts.activityCode}</span>` : ""}
                      ${opts.activityTitle}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 24px;border-bottom:1px solid #dbeafe;">
                    <p style="margin:0 0 4px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9ca3af;">Project</p>
                    <p style="margin:0;font-size:14px;font-weight:600;color:#374151;">
                      ${opts.projectLabel ? `<span style="background:#f3f4f6;color:#6b7280;font-size:10px;font-weight:800;padding:2px 8px;border-radius:4px;margin-right:8px;letter-spacing:0.5px;text-transform:uppercase;">${opts.projectLabel}</span>` : ""}
                      ${opts.projectTitle}
                    </p>
                  </td>
                </tr>
                ${timelineHtml}
                ${targetHtml}
              </table>

              <p style="margin:28px 0 0;color:#6b7280;font-size:13px;line-height:1.6;">
                Please log in to the portal to view full activity details and begin work.
              </p>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:0 40px 32px;" align="center">
              <a href="https://emportal.cond-net.org"
                style="display:inline-block;background:#2563eb;color:#ffffff;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:14px 36px;border-radius:8px;text-decoration:none;box-shadow:0 4px 12px rgba(37,99,235,0.3);">
                Open Portal →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#9ca3af;font-size:11px;">
                This is an automated notification from <strong>Condalto ePortal</strong>.<br/>
                © ${new Date().getFullYear()} COND-NET. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendActivityAssignedEmail(opts: ActivityAssignedEmailOptions): Promise<void> {
  const subject = `📋 New Activity Assigned: "${opts.activityTitle}"`;

  await transporter.sendMail({
    from: `"Condalto Portal" <${process.env.SMTP_FROM || "info@eportal.cond-net.org"}>`,
    to: opts.to,
    subject,
    html: buildActivityAssignedEmailHtml(opts),
  });
}

/** Verify SMTP connection – call on startup for early warning of misconfiguration */
export async function verifySmtpConnection(): Promise<boolean> {
  try {
    await transporter.verify();
    console.log("✅ SMTP connection verified successfully");
    return true;
  } catch (err) {
    console.error("❌ SMTP connection failed:", err);
    return false;
  }
}
