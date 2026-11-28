import { prisma } from "./prisma";

export interface DashboardAnalytics {
  avgMatchScore: number | null;
  shortlistRate: number;
  responseRate: number;
  scoreBands: Array<{ label: string; count: number; band: "90+" | "80-89" | "70-79" | "60-69" | "<60" }>;
  funnel: Array<{ stage: string; count: number }>;
  sources: Array<{ source: string; count: number }>;
  topMissingSkills: Array<{ skill: string; count: number }>;
  runSeries: Array<{
    label: string;
    found: number;
    newJobs: number;
    shortlisted: number;
    status: string;
  }>;
  pendingFollowUps: Array<{
    id: string;
    action: string;
    dueDate: string;
    company: string;
    title: string;
  }>;
}

function safeParseStringArray(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function getDashboardAnalytics(): Promise<DashboardAnalytics> {
  const [jobs, matches, applications, runs, followUps] = await Promise.all([
    prisma.job.findMany({ select: { id: true, source: true, status: true } }),
    prisma.jobMatch.findMany({ select: { totalScore: true, missingSkillsJson: true } }),
    prisma.application.findMany({ select: { status: true } }),
    prisma.runLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.followUp.findMany({
      where: { status: "pending" },
      include: { application: { include: { job: true } } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
  ]);

  const avgMatchScore =
    matches.length > 0
      ? Math.round(matches.reduce((acc, m) => acc + m.totalScore, 0) / matches.length)
      : null;

  const shortlistedCount = jobs.filter((j) =>
    ["Shortlisted", "Application Prepared", "Awaiting Approval", "Applied", "Assessment", "Recruiter Screen", "Interview", "Offer"].includes(
      j.status
    )
  ).length;
  const shortlistRate = jobs.length > 0 ? Math.round((shortlistedCount / jobs.length) * 100) : 0;

  const appliedOrBeyond = applications.filter((a) =>
    ["Applied", "Assessment", "Recruiter Screen", "Interview", "Offer", "Rejected"].includes(a.status)
  ).length;
  const positiveResponses = applications.filter((a) =>
    ["Assessment", "Recruiter Screen", "Interview", "Offer"].includes(a.status)
  ).length;
  const responseRate =
    appliedOrBeyond > 0 ? Math.round((positiveResponses / appliedOrBeyond) * 100) : 0;

  const scoreBands: DashboardAnalytics["scoreBands"] = [
    { label: "90–100", band: "90+", count: matches.filter((m) => m.totalScore >= 90).length },
    {
      label: "80–89",
      band: "80-89",
      count: matches.filter((m) => m.totalScore >= 80 && m.totalScore < 90).length,
    },
    {
      label: "70–79",
      band: "70-79",
      count: matches.filter((m) => m.totalScore >= 70 && m.totalScore < 80).length,
    },
    {
      label: "60–69",
      band: "60-69",
      count: matches.filter((m) => m.totalScore >= 60 && m.totalScore < 70).length,
    },
    { label: "< 60", band: "<60", count: matches.filter((m) => m.totalScore < 60).length },
  ];

  const funnel: DashboardAnalytics["funnel"] = [
    { stage: "Discovered", count: jobs.length },
    { stage: "Scored (AI)", count: matches.length },
    { stage: "Shortlisted (70+)", count: shortlistedCount },
    { stage: "Applied", count: appliedOrBeyond },
    { stage: "Screens / Interviews", count: positiveResponses },
    { stage: "Offers", count: applications.filter((a) => a.status === "Offer").length },
  ];

  const sourceMap = new Map<string, number>();
  for (const j of jobs) {
    sourceMap.set(j.source, (sourceMap.get(j.source) ?? 0) + 1);
  }
  const sources = Array.from(sourceMap.entries())
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count);

  const missingMap = new Map<string, number>();
  for (const m of matches) {
    for (const s of safeParseStringArray(m.missingSkillsJson)) {
      const normalized = s.trim();
      if (normalized) {
        missingMap.set(normalized, (missingMap.get(normalized) ?? 0) + 1);
      }
    }
  }
  const topMissingSkills = Array.from(missingMap.entries())
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const runSeries = [...runs].reverse().map((r) => ({
    label: new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    found: r.jobsFound,
    newJobs: r.jobsNew,
    shortlisted: r.jobsShortlisted,
    status: r.status,
  }));

  return {
    avgMatchScore,
    shortlistRate,
    responseRate,
    scoreBands,
    funnel,
    sources,
    topMissingSkills,
    runSeries,
    pendingFollowUps: followUps.map((f) => ({
      id: f.id,
      action: f.action,
      dueDate: f.dueDate.toISOString(),
      company: f.application.job.company,
      title: f.application.job.title,
    })),
  };
}
