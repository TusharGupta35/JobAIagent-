import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCandidateContext, ingestAndScoreJob } from "@/lib/pipeline";
import { canonicalizeUrl } from "@/lib/filters";
import { scoreJobWithGemini } from "@/lib/gemini";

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

export async function PATCH(req: Request) {
  const body = await req.json();
  const id = String(body.id || "");
  const action = String(body.action || "");

  if (!id || !action) {
    return NextResponse.json({ error: "id and action are required" }, { status: 400 });
  }

  const job = await prisma.job.findUnique({
    where: { id },
    include: { match: true, application: true },
  });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (action === "skip") {
    await prisma.job.update({
      where: { id },
      data: {
        status: "Rejected",
        suspiciousReason: job.suspiciousReason || "Skipped manually by you",
      },
    });
    if (job.application && ["Shortlisted", "Application Prepared", "Awaiting Approval"].includes(job.application.status)) {
      await prisma.application.delete({ where: { id: job.application.id } });
    } else if (job.application) {
      await prisma.application.update({
        where: { id: job.application.id },
        data: { status: "Rejected" },
      });
    }
    return NextResponse.json({ ok: true, status: "Rejected" });
  }

  if (action === "shortlist" || action === "applied") {
    const nextStatus = action === "applied" ? "Applied" : "Shortlisted";
    const variant = job.match?.suggestedVariant || "Backend .NET";

    await prisma.application.upsert({
      where: { jobId: id },
      update: {
        status: nextStatus,
        appliedAt: action === "applied" ? new Date() : undefined,
      },
      create: {
        jobId: id,
        status: nextStatus,
        resumeVariant: variant,
        appliedAt: action === "applied" ? new Date() : null,
      },
    });

    await prisma.job.update({
      where: { id },
      data: { status: nextStatus },
    });
    return NextResponse.json({ ok: true, status: nextStatus });
  }

  if (action === "score") {
    const { context } = await getCandidateContext();
    const analysis = await scoreJobWithGemini(
      {
        company: job.company,
        title: job.title,
        location: job.location,
        workArrangement: job.workArrangement,
        salaryRange: job.salaryRange,
        description: job.description,
      },
      context
    );

    await prisma.jobMatch.upsert({
      where: { jobId: id },
      update: {
        totalScore: analysis.totalScore,
        skillScore: analysis.skillScore,
        experienceScore: analysis.experienceScore,
        responsibilitiesScore: analysis.responsibilitiesScore,
        roleScore: analysis.roleScore,
        locationScore: analysis.locationScore,
        compensationScore: analysis.compensationScore,
        recommendation: analysis.recommendation,
        matchingSkillsJson: JSON.stringify(analysis.matchingSkills),
        missingSkillsJson: JSON.stringify(analysis.missingSkills),
        mandatoryGapsJson: JSON.stringify(analysis.mandatoryGaps),
        reasoning: analysis.reasoning,
        confidence: analysis.confidence,
        suggestedVariant: analysis.suggestedVariant,
        suggestedAction: analysis.suggestedAction,
      },
      create: {
        jobId: id,
        totalScore: analysis.totalScore,
        skillScore: analysis.skillScore,
        experienceScore: analysis.experienceScore,
        responsibilitiesScore: analysis.responsibilitiesScore,
        roleScore: analysis.roleScore,
        locationScore: analysis.locationScore,
        compensationScore: analysis.compensationScore,
        recommendation: analysis.recommendation,
        matchingSkillsJson: JSON.stringify(analysis.matchingSkills),
        missingSkillsJson: JSON.stringify(analysis.missingSkills),
        mandatoryGapsJson: JSON.stringify(analysis.mandatoryGaps),
        reasoning: analysis.reasoning,
        confidence: analysis.confidence,
        suggestedVariant: analysis.suggestedVariant,
        suggestedAction: analysis.suggestedAction,
      },
    });

    const nextStatus = analysis.usedFallback
      ? analysis.totalScore >= 55
        ? "Evaluated"
        : "Rejected"
      : analysis.totalScore >= 70
        ? "Shortlisted"
        : analysis.totalScore >= 60
          ? "Evaluated"
          : "Rejected";

    await prisma.job.update({
      where: { id },
      data: { status: nextStatus },
    });

    if (!analysis.usedFallback && analysis.totalScore >= 70) {
      await prisma.application.upsert({
        where: { jobId: id },
        update: {
          status: "Shortlisted",
          resumeVariant: analysis.suggestedVariant,
        },
        create: {
          jobId: id,
          status: "Shortlisted",
          resumeVariant: analysis.suggestedVariant,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      score: analysis.totalScore,
      status: nextStatus,
      usedFallback: Boolean(analysis.usedFallback),
    });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  await prisma.job.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
