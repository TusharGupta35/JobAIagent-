import { prisma } from "./prisma";
import {
  NormalizedJobInput,
  buildDedupeKey,
  checkDeterministicEligibility,
  detectSuspiciousJob,
} from "./filters";
import { CandidateMatchContext, scoreJobWithGemini } from "./gemini";
import { fetchWatchlistCompanyJobs } from "./discovery";
import { fetchGmailJobAlerts } from "./gmailAlerts";
import { fetchPublicTechJobFeeds } from "./webScraper";
import { sendDailyDigestEmail } from "./gmail";
import { prepareApplicationMaterials } from "./tailor";

export async function getCandidateContext(): Promise<{
  context: CandidateMatchContext;
  excludedCompanies: string[];
  digestEmail: string;
  digestEnabled: boolean;
}> {
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: "default" },
  });
  const skills = await prisma.skill.findMany();

  if (!profile) {
    throw new Error("Candidate profile not seeded. Run npm run db:seed first.");
  }

  return {
    context: {
      currentTitle: profile.currentTitle,
      currentEmployer: profile.currentEmployer,
      totalExperienceYears: profile.totalExperienceYears,
      preferredTitles: safeParseArray(profile.preferredTitlesJson),
      preferredLocations: safeParseArray(profile.preferredLocationsJson),
      remotePreference: profile.remotePreference,
      skills: skills.map((s) => ({
        name: s.name,
        category: s.category,
        proficiency: s.proficiency,
        years: s.years,
      })),
    },
    excludedCompanies: safeParseArray(profile.excludedCompaniesJson),
    digestEmail: profile.digestEmail,
    digestEnabled: profile.digestEnabled,
  };
}

export function safeParseArray(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function ingestAndScoreJob(
  input: NormalizedJobInput,
  options?: { maxAgeHours?: number; autoPrepare?: boolean }
): Promise<{ status: "created" | "duplicate" | "filtered" | "suspicious"; jobId?: string; score?: number }> {
  const dedupeKey = buildDedupeKey(input);
  const existing = await prisma.job.findUnique({ where: { dedupeKey } });

  if (existing) {
    await prisma.job.update({
      where: { id: existing.id },
      data: { lastSeenAt: new Date() },
    });
    return { status: "duplicate", jobId: existing.id };
  }

  const { context, excludedCompanies } = await getCandidateContext();
  const suspicious = detectSuspiciousJob(input);
  const eligibility = checkDeterministicEligibility(input, {
    excludedCompanies,
    maxAgeHours: options?.maxAgeHours,
  });

  // Never store foreign-country postings (e.g., UK / US / EU) in the local jobs list
  if (!eligibility.eligible && eligibility.reason?.startsWith("Location (")) {
    return { status: "filtered" };
  }

  const initialStatus = suspicious.isSuspicious
    ? "Rejected"
    : !eligibility.eligible
      ? "Rejected"
      : "Discovered";

  const job = await prisma.job.create({
    data: {
      dedupeKey,
      externalId: input.externalId,
      source: input.source,
      ats: input.ats,
      company: input.company,
      title: input.title,
      location: input.location,
      workArrangement: input.workArrangement ?? "unknown",
      employmentType: input.employmentType ?? "full-time",
      experienceRange: input.experienceRange,
      salaryRange: input.salaryRange,
      description: input.description,
      url: input.url,
      applyUrl: input.applyUrl ?? input.url,
      postedAt: input.postedAt,
      isSuspicious: suspicious.isSuspicious,
      suspiciousReason: suspicious.reason ?? eligibility.reason,
      status: initialStatus,
    },
  });

  if (suspicious.isSuspicious || !eligibility.eligible) {
    return { status: suspicious.isSuspicious ? "suspicious" : "filtered", jobId: job.id };
  }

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

  await prisma.jobMatch.create({
    data: {
      jobId: job.id,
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

  // Keep transient Gemini timeout/fallback jobs in Evaluated (Active) instead of falsely rejecting them
  const finalStatus = analysis.usedFallback
    ? "Evaluated"
    : analysis.totalScore >= 70
      ? "Shortlisted"
      : analysis.totalScore >= 60
        ? "Evaluated"
        : "Rejected";

  await prisma.job.update({
    where: { id: job.id },
    data: { status: finalStatus },
  });

  if (!analysis.usedFallback && analysis.totalScore >= 70) {
    await prisma.application.create({
      data: {
        jobId: job.id,
        status: "Shortlisted",
        resumeVariant: analysis.suggestedVariant,
      },
    });

    if (options?.autoPrepare !== false) {
      const profile = await prisma.candidateProfile.findUnique({ where: { id: "default" } });
      if ((profile?.automationLevel ?? 1) >= 1) {
        try {
          await prepareApplicationMaterials(job.id);
        } catch {
          // Keep Shortlisted record even if tailoring call fails
        }
      }
    }
  }

  return { status: "created", jobId: job.id, score: analysis.totalScore };
}

async function ingestBatch(
  items: NormalizedJobInput[],
  maxAgeHours: number,
  concurrency = 2,
  maxItems = 20
): Promise<{
  created: number;
  shortlistedIds: Array<{ jobId: string; score: number }>;
}> {
  let created = 0;
  const shortlistedIds: Array<{ jobId: string; score: number }> = [];
  const targetCityRe = /\b(mumbai|navi mumbai|thane|pune|delhi|ncr|new delhi|gurugram|gurgaon|noida)\b/i;
  const prioritized = [...items].sort((a, b) => {
    const aHit = targetCityRe.test(a.location) ? 0 : 1;
    const bHit = targetCityRe.test(b.location) ? 0 : 1;
    return aHit - bHit;
  });
  const capped = prioritized.slice(0, maxItems);

  for (let i = 0; i < capped.length; i += concurrency) {
    const slice = capped.slice(i, i + concurrency);
    const results = await Promise.all(
      slice.map((item) => ingestAndScoreJob(item, { maxAgeHours, autoPrepare: false }))
    );
    if (i + concurrency < capped.length) {
      await new Promise((r) => setTimeout(r, 250));
    }
    for (const res of results) {
      if (res.status === "created") {
        created += 1;
        if (res.jobId && (res.score ?? 0) >= 70) {
          shortlistedIds.push({ jobId: res.jobId, score: res.score ?? 0 });
        }
      }
    }
  }

  return { created, shortlistedIds };
}

export async function runWatchlistScan(options?: {
  sendEmail?: boolean;
  includeGmailAlerts?: boolean;
  includePublicFeeds?: boolean;
  alertsOnly?: boolean;
  maxAgeHours?: number;
  runType?: "manual_scan" | "scheduled_scan" | "gmail_alerts";
}) {
  const startedAt = Date.now();
  const profile = await prisma.candidateProfile.findUnique({ where: { id: "default" } });
  if (options?.runType === "scheduled_scan" && profile?.automationPaused) {
    const runLog = await prisma.runLog.create({
      data: {
        runType: "scheduled_scan",
        status: "skipped",
        durationMs: 0,
        summary: "Scheduled scan skipped because automation is currently paused.",
      },
    });
    return { runLog, errors: [], emailResult: undefined };
  }

  const companies = options?.alertsOnly
    ? []
    : await prisma.companyWatchlist.findMany({ where: { enabled: true } });

  let jobsFound = 0;
  let jobsNew = 0;
  let jobsShortlisted = 0;
  const shortlistedToPrep: Array<{ jobId: string; score: number }> = [];
  const errors: string[] = [];
  const companyBreakdown: Array<{ company: string; found: number; error?: string }> = [];

  for (const company of companies) {
    try {
      const fetched = await fetchWatchlistCompanyJobs(company);
      jobsFound += fetched.length;
      companyBreakdown.push({ company: company.name, found: fetched.length });

      const batch = await ingestBatch(fetched, options?.maxAgeHours ?? 24);
      jobsNew += batch.created;
      jobsShortlisted += batch.shortlistedIds.length;
      shortlistedToPrep.push(...batch.shortlistedIds);

      await prisma.companyWatchlist.update({
        where: { id: company.id },
        data: { lastChecked: new Date() },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${company.name}: ${msg}`);
      companyBreakdown.push({ company: company.name, found: 0, error: msg });
    }
  }

  let alertSummary = "";
  if (options?.includeGmailAlerts !== false) {
    const alertRes = await fetchGmailJobAlerts(options?.maxAgeHours ?? 24);
    if (alertRes.error) {
      errors.push(`Gmail Alerts: ${alertRes.error}`);
    } else {
      jobsFound += alertRes.jobsExtracted.length;
      const batch = await ingestBatch(alertRes.jobsExtracted, options?.maxAgeHours ?? 48, 2, 40);
      jobsNew += batch.created;
      jobsShortlisted += batch.shortlistedIds.length;
      shortlistedToPrep.push(...batch.shortlistedIds);
      alertSummary = ` Gmail alerts: ${alertRes.emailsScanned} emails (${alertRes.jobsExtracted.length} jobs).`;
    }
  }

  let publicFeedSummary = "";
  if (!options?.alertsOnly && options?.includePublicFeeds !== false) {
    const feeds = await fetchPublicTechJobFeeds(options?.maxAgeHours ?? 48);
    if (feeds.errors.length > 0) {
      errors.push(...feeds.errors);
    }
    jobsFound += feeds.jobs.length;
    const batch = await ingestBatch(feeds.jobs, options?.maxAgeHours ?? 48);
    jobsNew += batch.created;
    jobsShortlisted += batch.shortlistedIds.length;
    shortlistedToPrep.push(...batch.shortlistedIds);
    publicFeedSummary = ` Public tech feeds: ${feeds.jobs.length} relevant.`;
  }

  // Auto-prepare up to top 3 shortlisted matches per run to keep scans fast
  if ((profile?.automationLevel ?? 1) >= 1 && shortlistedToPrep.length > 0) {
    const topPrep = [...shortlistedToPrep]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    await Promise.all(
      topPrep.map((item) => prepareApplicationMaterials(item.jobId).catch(() => null))
    );
  }

  const status =
    errors.length === 0
      ? "success"
      : jobsNew > 0 || companies.length > errors.length
        ? "partial"
        : "failed";
  const summary =
    companies.length === 0 && !alertSummary && !publicFeedSummary
      ? `No enabled watchlist companies.${errors.length > 0 ? ` ${errors.join("; ")}` : ""}`
      : `Scanned ${companies.length} watchlist boards.${publicFeedSummary}${alertSummary} Found ${jobsFound}, new ${jobsNew}, shortlisted ${jobsShortlisted}.${
          errors.length > 0 ? ` Errors: ${errors.join("; ")}` : ""
        }`;

  const runLog = await prisma.runLog.create({
    data: {
      runType: options?.runType ?? "manual_scan",
      status,
      jobsFound,
      jobsNew,
      jobsShortlisted,
      durationMs: Date.now() - startedAt,
      summary: summary.trim(),
      detailsJson: JSON.stringify(companyBreakdown),
    },
  });

  let emailResult: { sent: boolean; reason?: string } | undefined;
  if (options?.sendEmail) {
    const { digestEmail, digestEnabled } = await getCandidateContext();
    if (digestEnabled && digestEmail && !digestEmail.includes("example.com")) {
      const topMatches = await prisma.job.findMany({
        where: { status: { in: ["Shortlisted", "Application Prepared"] } },
        include: { match: true },
        orderBy: { firstSeenAt: "desc" },
        take: 10,
      });

      const awaitingCount = await prisma.application.count({
        where: { status: { in: ["Shortlisted", "Application Prepared", "Awaiting Approval"] } },
      });

      emailResult = await sendDailyDigestEmail({
        recipient: digestEmail,
        totalFound: jobsFound,
        uniqueNew: jobsNew,
        shortlistedCount: jobsShortlisted,
        awaitingActionCount: awaitingCount,
        topJobs: topMatches
          .filter((j) => j.match)
          .map((j) => ({
            company: j.company,
            title: j.title,
            location: j.location,
            score: j.match!.totalScore,
            recommendation: j.match!.recommendation,
            reasoning: j.match!.reasoning,
            suggestedVariant: j.match!.suggestedVariant,
            url: j.url,
          })),
      });
    } else {
      emailResult = {
        sent: false,
        reason: "Confirm a real Digest Email in Profile before sending.",
      };
    }
  }

  return { runLog, errors, emailResult };
}
