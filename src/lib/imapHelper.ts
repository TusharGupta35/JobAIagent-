import { ImapFlow } from "imapflow";

export function getGmailImapConfig(): { user: string; pass: string } | { error: string } {
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "").trim();

  if (!user || !pass || pass === "your_16_char_app_password") {
    return {
      error: "GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env",
    };
  }

  return { user, pass };
}

export function createGmailImapClient(user: string, pass: string): ImapFlow {
  return new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    logger: false,
  });
}

export function formatImapError(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as {
      responseText?: string;
      authenticationFailed?: boolean;
      message?: string;
    };
    const detail = (e.responseText || e.message || "").trim();
    if (
      e.authenticationFailed ||
      /application-specific password|invalid credentials|authenticationfailed/i.test(detail)
    ) {
      return "Gmail authentication failed: Google requires a 16-character App Password (not your regular Gmail password) in .env GMAIL_APP_PASSWORD.";
    }
    if (detail) return detail;
  }
  return err instanceof Error ? err.message : String(err);
}
