import { prisma } from "@/lib/prisma";
import { SourcesClient } from "@/components/SourcesClient";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  const [companies, runs, profile] = await Promise.all([
    prisma.companyWatchlist.findMany({
      orderBy: [{ priority: "asc" }, { name: "asc" }],
    }),
    prisma.runLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <SourcesClient
      initialCompanies={companies.map((c) => ({
        ...c,
        lastChecked: c.lastChecked ? c.lastChecked.toISOString() : null,
      }))}
      initialRuns={runs.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
      initialAutomation={{
        automationPaused: profile?.automationPaused ?? false,
        automationLevel: profile?.automationLevel ?? 1,
        dailyApplicationCap: profile?.dailyApplicationCap ?? 10,
        digestEnabled: profile?.digestEnabled ?? true,
      }}
      cronSchedule={process.env.DAILY_SCAN_CRON || "0 8 * * *"}
    />
  );
}
