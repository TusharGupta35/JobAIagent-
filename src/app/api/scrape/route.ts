import { NextResponse } from "next/server";
import { scrapeCustomCareerPage } from "@/lib/webScraper";
import { ingestAndScoreJob } from "@/lib/pipeline";

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.company || !body.url) {
    return NextResponse.json(
      { error: "company and url are required" },
      { status: 400 }
    );
  }

  try {
    const scraped = await scrapeCustomCareerPage(
      String(body.company).trim(),
      String(body.url).trim()
    );

    let created = 0;
    let shortlisted = 0;
    for (const item of scraped) {
      const res = await ingestAndScoreJob(item, { maxAgeHours: 72 });
      if (res.status === "created") {
        created += 1;
        if ((res.score ?? 0) >= 70) shortlisted += 1;
      }
    }

    return NextResponse.json({
      found: scraped.length,
      created,
      shortlisted,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 422 }
    );
  }
}
