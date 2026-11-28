import { NextResponse } from "next/server";
import { runWatchlistScan } from "@/lib/pipeline";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const result = await runWatchlistScan({
      sendEmail: Boolean(body.sendEmail),
      includeGmailAlerts: body.includeGmailAlerts !== false,
      includePublicFeeds: body.includePublicFeeds !== false,
      alertsOnly: Boolean(body.alertsOnly),
      maxAgeHours: body.maxAgeHours ? Number(body.maxAgeHours) : 24,
      runType: body.alertsOnly ? "gmail_alerts" : "manual_scan",
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
