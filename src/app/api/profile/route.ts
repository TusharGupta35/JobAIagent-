import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [profile, skills, answers] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
    prisma.skill.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
    prisma.answerEntry.findMany({ orderBy: { category: "asc" } }),
  ]);

  const safeProfile = profile
    ? (({
        currentFixedCtc: _cf,
        currentVariableCtc: _cv,
        targetTotalCtc: _tt,
        minAcceptableCtc: _ma,
        ctcConfidential: _cc,
        ...rest
      }) => rest)(profile)
    : null;

  return NextResponse.json({ profile: safeProfile, skills, answers });
}

export async function PUT(req: Request) {
  const body = await req.json();

  if (body.action === "updateProfile") {
    const p = body.profile;
    const updated = await prisma.candidateProfile.update({
      where: { id: "default" },
      data: {
        fullName: p.fullName,
        email: p.email,
        phone: p.phone,
        currentCity: p.currentCity,
        currentCountry: p.currentCountry,
        linkedinUrl: p.linkedinUrl,
        githubUrl: p.githubUrl,
        portfolioUrl: p.portfolioUrl,
        currentEmployer: p.currentEmployer,
        currentTitle: p.currentTitle,
        totalExperienceYears: Number(p.totalExperienceYears) || 0,
        noticePeriodDays: Number(p.noticePeriodDays) || 0,
        availabilityNote: p.availabilityNote,
        preferredTitlesJson: JSON.stringify(p.preferredTitles ?? []),
        preferredLocationsJson: JSON.stringify(p.preferredLocations ?? []),
        remotePreference: p.remotePreference,
        relocationWilling: Boolean(p.relocationWilling),
        excludedCompaniesJson: JSON.stringify(p.excludedCompanies ?? []),
        dailyApplicationCap: Number(p.dailyApplicationCap) || 10,
        automationLevel: Number(p.automationLevel) ?? 1,
        digestEmail: p.digestEmail,
        digestEnabled: Boolean(p.digestEnabled),
        isConfirmedByUser: Boolean(p.isConfirmedByUser),
      },
    });
    return NextResponse.json({ profile: updated });
  }

  if (body.action === "addSkill") {
    const s = body.skill;
    const skill = await prisma.skill.upsert({
      where: { name: s.name.trim() },
      update: {
        category: s.category,
        proficiency: s.proficiency,
        years: s.years ? Number(s.years) : null,
        evidenceProject: s.evidenceProject,
        experienceType: s.experienceType,
      },
      create: {
        name: s.name.trim(),
        category: s.category,
        proficiency: s.proficiency,
        years: s.years ? Number(s.years) : null,
        evidenceProject: s.evidenceProject,
        experienceType: s.experienceType,
      },
    });
    return NextResponse.json({ skill });
  }

  if (body.action === "saveAnswer") {
    const a = body.answer;
    const saved = await prisma.answerEntry.upsert({
      where: { question: a.question.trim() },
      update: {
        category: a.category,
        answer: a.answer,
        verified: Boolean(a.verified),
      },
      create: {
        question: a.question.trim(),
        category: a.category,
        answer: a.answer,
        verified: Boolean(a.verified),
      },
    });
    return NextResponse.json({ answer: saved });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
