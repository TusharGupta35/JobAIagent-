import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ingestAndScoreJob } from "@/lib/pipeline";
import { canonicalizeUrl } from "@/lib/filters";

export async function GET() {
  const jobs = await prisma.job.findMany({
    include: { match: true, application: true },
    orderBy: [{ firstSeenAt: "desc" }],
    take: 150,
  });
  return NextResponse.json({ jobs });
}

export async function POST(req: Request) {
  const body = await req.json();

  if (!body.company || !body.title || !body.description || !body.url) {
    return NextResponse.json(
      { error: "company, title, url, and description are required" },
      { status: 400 }
    );
  }

  const result = await ingestAndScoreJob({
    source: body.source || "manual",
    ats: body.ats || "manual",
    company: String(body.company).trim(),
    title: String(body.title).trim(),
    location: String(body.location || "Unspecified").trim(),
    workArrangement: body.workArrangement || "unknown",
    salaryRange: body.salaryRange ? String(body.salaryRange) : undefined,
    description: String(body.description),
    url: canonicalizeUrl(String(body.url)),
    postedAt: new Date(),
  });

  return NextResponse.json({ result }, { status: 201 });
}
