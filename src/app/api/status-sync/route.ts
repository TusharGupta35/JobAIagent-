import { NextResponse } from "next/server";
import { syncApplicationStatusesFromGmail } from "@/lib/gmailStatusSync";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const daysBack = body.daysBack ? Number(body.daysBack) : 7;
  const result = await syncApplicationStatusesFromGmail(daysBack);
  return NextResponse.json(result);
}
