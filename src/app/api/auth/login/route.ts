import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  verifyDashboardPassword,
} from "@/lib/auth";

export async function POST(req: Request) {
  if (!process.env.DASHBOARD_PASSWORD) {
    return NextResponse.json(
      { error: "DASHBOARD_PASSWORD is not set in .env" },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const password = String(body.password || "");

  if (!verifyDashboardPassword(password)) {
    return NextResponse.json({ error: "Invalid secret password" }, { status: 401 });
  }

  const token = await createSessionToken(7);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60,
  });

  return res;
}
