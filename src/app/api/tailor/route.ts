import { NextResponse } from "next/server";
import { prepareApplicationMaterials } from "@/lib/tailor";

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }
  const result = await prepareApplicationMaterials(String(body.jobId));
  return NextResponse.json({ result });
}
