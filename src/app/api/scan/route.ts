import { NextResponse } from "next/server";
import { runWatchlistScan } from "@/lib/pipeline";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const result = await runWatchlistScan({
    sendEmail: Boolean(body.sendEmail),
    maxAgeHours: body.maxAgeHours ? Number(body.maxAgeHours) : 48,
  });
  return NextResponse.json(result);
}
