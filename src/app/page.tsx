import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getDashboardAnalytics } from "@/lib/analytics";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import { InfoBadge } from "@/components/InfoBadge";
import { AlertTriangle, CheckCircle2, ArrowRight, Activity, FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [
    profile,
    totalJobs,
    shortlistedJobs,
    applicationsCount,
    interviewsCount,
    resumeVariantsCount,
    topJobs,
    recentRuns,
    watchlistCount,
    analytics,
  ] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
    prisma.job.count(),
    prisma.job.count({ where: { status: "Shortlisted" } }),
    prisma.application.count({ where: { status: "Applied" } }),
    prisma.application.count({ where: { status: { in: ["Recruiter Screen", "Interview"] } } }),
    prisma.resumeVariant.count({ where: { active: true } }),
    prisma.job.findMany({
      where: { match: { isNot: null } },
      include: { match: true },
      orderBy: { match: { totalScore: "desc" } },
      take: 5,
    }),
    prisma.runLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.companyWatchlist.count({ where: { enabled: true } }),
    getDashboardAnalytics(),
  ]);

  const geminiConfigured =
    Boolean(process.env.GEMINI_API_KEY) &&
    process.env.GEMINI_API_KEY !== "your_gemini_api_key_here";
  const gmailConfigured =
    Boolean(process.env.GMAIL_USER) &&
    Boolean(process.env.GMAIL_APP_PASSWORD) &&
    process.env.GMAIL_APP_PASSWORD !== "your_16_char_app_password";

  const levelLabels = [
    "Level 0 · Discovery Only",
    "Level 1 · AI Prep & Tailoring",
    "Level 2 · Form Assist",
    "Level 3 · Approved Submit",
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
          <p className="text-sm text-secondary mt-1">
            Welcome back, {profile?.fullName || "Candidate"} — daily discovery, Gemini scoring & application command.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/resumes"
            className="surface-card inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-secondary hover:opacity-90"
          >
            <FileText className="h-4 w-4" /> Resumes ({resumeVariantsCount})
          </Link>
          <Link
            href="/jobs"
            className="surface-card rounded-lg px-4 py-2 text-sm font-medium text-secondary hover:opacity-90"
          >
            Analyze a JD
          </Link>
          <Link
            href="/sources"
            className="accent-btn rounded-lg px-4 py-2 text-sm font-medium"
          >
            Automation & Scan
          </Link>
        </div>
      </header>

      {/* Setup & Live Automation Status */}
      <section className="surface-card rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4" style={{ color: "var(--accent-text)" }} />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-secondary">
              System & Automation Readiness
            </h3>
          </div>
          <span className="accent-pill rounded-full px-3 py-0.5 text-xs font-medium">
            {profile?.automationPaused
              ? "Paused"
              : levelLabels[profile?.automationLevel ?? 1] ?? "Level 1"}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <StatusPill
            ok={Boolean(profile?.isConfirmedByUser)}
            label={profile?.isConfirmedByUser ? "Profile confirmed" : "Confirm profile & notice"}
            href="/profile"
          />
          <StatusPill
            ok={geminiConfigured}
            label={geminiConfigured ? "Gemini API configured" : "Add GEMINI_API_KEY in .env"}
            href="/sources"
          />
          <StatusPill
            ok={gmailConfigured}
            label={gmailConfigured ? "Gmail digest configured" : "Add GMAIL_APP_PASSWORD in .env"}
            href="/sources"
          />
        </div>
      </section>

      {/* Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Jobs Discovered"
          value={totalJobs}
          sub={`${watchlistCount} enabled boards`}
          info="Total unique jobs saved across your enabled watchlist boards, public tech feeds, Gmail job alerts, and manual JD checks."
        />
        <MetricCard
          title="Shortlisted (70+)"
          value={shortlistedJobs}
          sub="Ready for action"
          info="Jobs currently in Shortlisted status after scoring 70+ out of 100 or being manually shortlisted for review."
        />
        <MetricCard
          title="Applications Sent"
          value={applicationsCount}
          sub="Tracked submissions"
          info="Applications marked as Applied manually in Jobs/Tracker or automatically synced from confirmation emails in Gmail."
        />
        <MetricCard
          title="Active Interviews"
          value={interviewsCount}
          sub="Screens & interviews"
          info="Applications currently in Recruiter Screen or Interview stages."
        />
      </section>

      {/* Analytics Charts & Insights */}
      <AnalyticsPanel analytics={analytics} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Matches */}
        <section className="surface-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Top Matched Roles</h3>
            <Link href="/jobs" className="text-xs hover:underline flex items-center gap-1" style={{ color: "var(--accent-text)" }}>
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {topJobs.length === 0 ? (
            <p className="text-sm text-secondary">
              No scored jobs yet. Enable a company in{" "}
              <Link href="/sources" className="underline" style={{ color: "var(--accent-text)" }}>
                Automation
              </Link>{" "}
              or paste a JD in{" "}
              <Link href="/jobs" className="underline" style={{ color: "var(--accent-text)" }}>
                Jobs
              </Link>.
            </p>
          ) : (
            <div className="space-y-3">
              {topJobs.map((job) => (
                <div key={job.id} className="surface-subcard rounded-lg p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium text-sm">
                      {job.company} — {job.title}
                    </div>
                    <span className="accent-pill rounded-full px-2.5 py-0.5 text-xs font-semibold">
                      {job.match?.totalScore}/100
                    </span>
                  </div>
                  <div className="text-xs text-secondary mt-1">
                    {job.location} · {job.match?.suggestedVariant} · {job.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Runs */}
        <section className="surface-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Automation History</h3>
            <Link href="/sources" className="text-xs hover:underline flex items-center gap-1" style={{ color: "var(--accent-text)" }}>
              Full logs <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {recentRuns.length === 0 ? (
            <p className="text-sm text-secondary">No scans run yet.</p>
          ) : (
            <div className="space-y-3">
              {recentRuns.map((run) => (
                <div key={run.id} className="surface-subcard rounded-lg p-3 text-xs">
                  <div className="flex items-center justify-between font-medium">
                    <span>{run.runType}</span>
                    <span className="uppercase text-muted">{run.status}</span>
                  </div>
                  <p className="text-secondary mt-1">{run.summary}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  sub,
  info,
}: {
  title: string;
  value: number;
  sub: string;
  info: string;
}) {
  return (
    <div className="surface-card rounded-xl p-4">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-secondary">
        <span>{title}</span>
        <InfoBadge text={info} />
      </div>
      <div className="text-3xl font-bold mt-1">{value}</div>
      <div className="text-xs text-muted mt-1">{sub}</div>
    </div>
  );
}

function StatusPill({ ok, label, href }: { ok: boolean; label: string; href: string }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
        ok
          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-500"
          : "border-amber-500/35 bg-amber-500/10 text-amber-500"
      }`}
    >
      {ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
      <span className="truncate font-medium">{label}</span>
    </Link>
  );
}
