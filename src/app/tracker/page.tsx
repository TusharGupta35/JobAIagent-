import { prisma } from "@/lib/prisma";
import { TrackerClient } from "@/components/TrackerClient";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const [apps, variants, followUps] = await Promise.all([
    prisma.application.findMany({
      include: {
        job: {
          include: { match: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.resumeVariant.findMany({ orderBy: { name: "asc" } }),
    prisma.followUp.findMany({
      include: {
        application: {
          include: { job: true },
        },
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
    }),
  ]);

  const serialized = apps.map((a) => ({
    id: a.id,
    status: a.status,
    resumeVariant: a.resumeVariant,
    confirmationRef: a.confirmationRef,
    notes: a.notes,
    appliedAt: a.appliedAt ? a.appliedAt.toISOString() : null,
    updatedAt: a.updatedAt.toISOString(),
    job: {
      company: a.job.company,
      title: a.job.title,
      location: a.job.location,
      url: a.job.url,
      match: a.job.match ? { totalScore: a.job.match.totalScore } : null,
    },
  }));

  return (
    <TrackerClient
      initialApps={serialized}
      resumeNames={variants.map((v) => v.name)}
      initialFollowUps={followUps.map((f) => ({
        id: f.id,
        applicationId: f.applicationId,
        action: f.action,
        dueDate: f.dueDate.toISOString(),
        status: f.status,
        company: f.application.job.company,
        title: f.application.job.title,
      }))}
    />
  );
}
