import { prisma } from "@/lib/prisma";
import { JobsClient } from "@/components/JobsClient";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const jobs = await prisma.job.findMany({
    include: { match: true, application: true },
    orderBy: [{ firstSeenAt: "desc" }],
    take: 150,
  });

  const serialized = jobs.map((j) => ({
    ...j,
    firstSeenAt: j.firstSeenAt.toISOString(),
    lastSeenAt: j.lastSeenAt.toISOString(),
    postedAt: j.postedAt ? j.postedAt.toISOString() : null,
    match: j.match
      ? {
          ...j.match,
          createdAt: j.match.createdAt.toISOString(),
        }
      : null,
    application: j.application
      ? {
          id: j.application.id,
          status: j.application.status,
          tailoredSummary: j.application.tailoredSummary,
          draftAnswersJson: j.application.draftAnswersJson,
        }
      : null,
  }));

  return <JobsClient initialJobs={serialized} />;
}
