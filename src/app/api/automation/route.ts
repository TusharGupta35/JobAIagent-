import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [profile, runs, watchlistCount] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
    prisma.runLog.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.companyWatchlist.count({ where: { enabled: true } }),
  ]);
  return NextResponse.json({ profile, runs, watchlistCount });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const updated = await prisma.candidateProfile.update({
    where: { id: "default" },
    data: {
      automationPaused:
        typeof body.automationPaused === "boolean" ? body.automationPaused : undefined,
      automationLevel:
        typeof body.automationLevel === "number" ? body.automationLevel : undefined,
      dailyApplicationCap:
        typeof body.dailyApplicationCap === "number" ? body.dailyApplicationCap : undefined,
      digestEnabled:
        typeof body.digestEnabled === "boolean" ? body.digestEnabled : undefined,
    },
  });
  return NextResponse.json({ profile: updated });
}
