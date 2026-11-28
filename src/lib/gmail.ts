import nodemailer from "nodemailer";

export interface DigestJobSummary {
  company: string;
  title: string;
  location: string;
  score: number;
  recommendation: string;
  reasoning: string;
  suggestedVariant: string;
  url: string;
}

export async function sendDailyDigestEmail(params: {
  recipient: string;
  totalFound: number;
  uniqueNew: number;
  shortlistedCount: number;
  awaitingActionCount: number;
  topJobs: DigestJobSummary[];
}): Promise<{ sent: boolean; messageId?: string; reason?: string }> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass || pass === "your_16_char_app_password") {
    return {
      sent: false,
      reason: "Gmail credentials (GMAIL_USER / GMAIL_APP_PASSWORD) are not configured in .env",
    };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  const dateStr = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const jobRowsHtml =
    params.topJobs.length === 0
      ? `<p>No new jobs scored 70+ in this window.</p>`
      : params.topJobs
          .map(
            (j) => `
      <div style="border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin-bottom:12px;background:#ffffff;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:15px;color:#0f172a;">${escapeHtml(j.company)} — ${escapeHtml(j.title)}</strong>
          <span style="background:#0f172a;color:#fff;padding:2px 8px;border-radius:999px;font-size:12px;">${j.score}/100 (${escapeHtml(j.recommendation)})</span>
        </div>
        <div style="color:#475569;font-size:13px;margin:4px 0;">
          Location: ${escapeHtml(j.location)} · Resume: ${escapeHtml(j.suggestedVariant)}
        </div>
        <p style="color:#334155;font-size:13px;margin:6px 0;">${escapeHtml(j.reasoning)}</p>
        <a href="${encodeURI(j.url)}" style="color:#2563eb;font-size:13px;text-decoration:none;">Open Job Posting →</a>
      </div>`
          )
          .join("");

  const html = `
  <div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:0 auto;color:#0f172a;background:#f8fafc;padding:20px;">
    <h2 style="margin-top:0;">Job Hunt Agent — Daily Digest (${escapeHtml(dateStr)})</h2>
    <p style="font-size:14px;color:#334155;">
      Found: <strong>${params.totalFound}</strong> ·
      New unique: <strong>${params.uniqueNew}</strong> ·
      Shortlisted (70+): <strong>${params.shortlistedCount}</strong> ·
      Awaiting Action: <strong>${params.awaitingActionCount}</strong>
    </p>
    <h3 style="margin-bottom:10px;">Top Matches</h3>
    ${jobRowsHtml}
    <p style="font-size:12px;color:#64748b;margin-top:20px;">
      Sent from your local Job Hunt Agent (${process.env.APP_URL || "http://localhost:3000"}).
    </p>
  </div>`;

  const info = await transporter.sendMail({
    from: `"Job Hunt Agent" <${user}>`,
    to: params.recipient,
    subject: `[Job Hunt] ${params.shortlistedCount} matches · ${dateStr}`,
    html,
  });

  return { sent: true, messageId: info.messageId };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
