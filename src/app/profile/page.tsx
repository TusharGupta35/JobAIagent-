import { prisma } from "@/lib/prisma";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const [profile, skills, answers, achievements] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
    prisma.skill.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
    prisma.answerEntry.findMany({ orderBy: { category: "asc" } }),
    prisma.achievement.findMany(),
  ]);

  if (!profile) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
        Database has not been seeded yet. Run <code>npm run db:push && npm run db:seed</code>.
      </div>
    );
  }

  const {
    currentFixedCtc: _cf,
    currentVariableCtc: _cv,
    targetTotalCtc: _tt,
    minAcceptableCtc: _ma,
    ctcConfidential: _cc,
    ...safeProfile
  } = profile;
  void [_cf, _cv, _tt, _ma, _cc];

  return (
    <ProfileClient
      initialProfile={safeProfile}
      initialSkills={skills}
      initialAnswers={answers.map((a) => ({ ...a }))}
      initialAchievements={achievements}
    />
  );
}
