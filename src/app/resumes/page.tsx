import { prisma } from "@/lib/prisma";
import { ResumesClient } from "@/components/ResumesClient";

export const dynamic = "force-dynamic";

export default async function ResumesPage() {
  const [variants, profile] = await Promise.all([
    prisma.resumeVariant.findMany({
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    }),
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <ResumesClient
      initialVariants={variants.map((v) => ({
        ...v,
        updatedAt: v.updatedAt.toISOString(),
      }))}
      profile={profile}
    />
  );
}
