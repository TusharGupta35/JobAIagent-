export const SESSION_COOKIE_NAME = "jobpilot_session";

function getSecretKey(): string {
  return process.env.DASHBOARD_PASSWORD || "";
}

async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createSessionToken(ttlDays = 7): Promise<string> {
  const secret = getSecretKey();
  if (!secret) {
    throw new Error("DASHBOARD_PASSWORD is not configured in .env");
  }
  const expiresAt = Date.now() + ttlDays * 24 * 60 * 60 * 1000;
  const payload = String(expiresAt);
  const sig = await hmacSha256Hex(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  const secret = getSecretKey();
  if (!secret || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = await hmacSha256Hex(secret, payload);
  return constantTimeEqual(sig, expected);
}

export function verifyDashboardPassword(input: string): boolean {
  const secret = getSecretKey();
  if (!secret) return false;
  return constantTimeEqual(input, secret);
}
