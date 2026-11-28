"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Sparkles, Check, X, FileText, Search, Copy } from "lucide-react";

export interface JobWithMatch {
  id: string;
  company: string;
  title: string;
  location: string;
  workArrangement: string;
  source: string;
  url: string;
  status: string;
  isSuspicious: boolean;
  suspiciousReason: string | null;
  firstSeenAt: string;
  match: {
    totalScore: number;
    skillScore: number;
    experienceScore: number;
    responsibilitiesScore: number;
    roleScore: number;
    locationScore: number;
    compensationScore: number;
    recommendation: string;
    matchingSkillsJson: string;
    missingSkillsJson: string;
    reasoning: string;
    suggestedVariant: string;
    confidence: string;
  } | null;
  application: {
    id: string;
    status: string;
    tailoredSummary?: string | null;
    draftAnswersJson?: string | null;
  } | null;
}

interface DraftPayload {
  selectedAchievements?: Array<{ title: string; tailoredBullet: string }>;
  draftAnswers?: Array<{ question: string; answer: string; needsUserInput: boolean }>;
  changesSummary?: string;
}

function parseDraft(json?: string | null): DraftPayload | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as DraftPayload;
  } catch {
    return null;
  }
}

function parseList(json: string): string[] {
  try {
    const val = JSON.parse(json);
    return Array.isArray(val) ? val : [];
  } catch {
    return [];
  }
}

export function JobsClient({ initialJobs }: { initialJobs: JobWithMatch[] }) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [filter, setFilter] = useState<"all" | "shortlisted" | "high">("all");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tailoringId, setTailoringId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    });
  }
  const [form, setForm] = useState({
    company: "",
    title: "",
    location: "Mumbai / Remote",
    url: "",
    salaryRange: "",
    description: "",
  });

  const filtered = jobs.filter((j) => {
    if (filter === "shortlisted" && j.status !== "Shortlisted") return false;
    if (filter === "high" && (j.match?.totalScore ?? 0) < 80) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${j.company} ${j.title} ${j.location} ${j.source}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  async function handleAnalyzeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const refreshed = await fetch("/api/jobs").then((r) => r.json());
        setJobs(refreshed.jobs ?? []);
        setForm({
          company: "",
          title: "",
          location: "Mumbai / Remote",
          url: "",
          salaryRange: "",
          description: "",
        });
        setShowAdd(false);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleShortlist(job: JobWithMatch, status: "Shortlisted" | "Rejected") {
    if (job.application) {
      await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: job.application.id, status }),
      });
    } else {
      await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          status,
          resumeVariant: job.match?.suggestedVariant ?? "Backend .NET",
        }),
      });
    }
    const refreshed = await fetch("/api/jobs").then((r) => r.json());
    setJobs(refreshed.jobs ?? []);
    router.refresh();
  }

  async function handlePrepareApplication(jobId: string) {
    setTailoringId(jobId);
    try {
      await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const refreshed = await fetch("/api/jobs").then((r) => r.json());
      setJobs(refreshed.jobs ?? []);
      router.refresh();
    } finally {
      setTailoringId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Jobs & Gemini Scoring</h2>
          <p className="text-sm text-secondary mt-1">
            Transparent 100-point match breakdowns, resume selection, and answer preparation.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="accent-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
        >
          <Sparkles className="h-4 w-4" />
          {showAdd ? "Close Analyzer" : "Paste JD to Analyze"}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAnalyzeSubmit} className="surface-card rounded-xl p-5 space-y-4">
          <div className="text-sm font-semibold" style={{ color: "var(--accent-text)" }}>
            Ingest & Score a Job Posting (from LinkedIn, Naukri, or Company Site)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              placeholder="Company (e.g. Acme Corp)"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="input-field rounded-lg px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Job Title (e.g. Software Engineer - .NET)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="Location (e.g. Mumbai / Remote)"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="input-field rounded-lg px-3 py-2 text-sm"
            />
            <input
              required
              type="url"
              placeholder="Job URL (https://...)"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="input-field rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <textarea
            required
            rows={5}
            placeholder="Paste the full job description here..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field w-full rounded-lg px-3 py-2 text-sm"
          />
          <button
            disabled={submitting}
            type="submit"
            className="accent-btn rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            {submitting ? "Scoring with Gemini..." : "Save & Score Job"}
          </button>
        </form>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 text-sm">
          {(
            [
              ["all", `All (${jobs.length})`],
              ["shortlisted", "Shortlisted (70+)"],
              ["high", "Strong (80+)"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 font-medium border ${
                filter === key
                  ? "accent-pill"
                  : "surface-card border-theme text-secondary hover:opacity-90"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, city..."
            className="input-field w-full rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Job Cards */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-xl p-8 text-center text-sm text-secondary">
          No jobs match this filter yet. Paste a JD above or run a watchlist scan in Automation.
        </div>
      ) : (
        <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4 items-start">
          {filtered.map((job) => {
            const matching = job.match ? parseList(job.match.matchingSkillsJson) : [];
            const missing = job.match ? parseList(job.match.missingSkillsJson) : [];

            return (
              <div key={job.id} className="surface-card rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold">
                        {job.company} — {job.title}
                      </h3>
                      <span className="surface-subcard rounded px-2 py-0.5 text-xs text-secondary">
                        {job.status}
                      </span>
                    </div>
                    <div className="text-xs text-secondary mt-1">
                      {job.location} · {job.workArrangement} · Source: {job.source}
                    </div>
                  </div>

                  {job.match && (
                    <div className="text-right">
                      <div className="accent-pill inline-flex items-center rounded-full px-3 py-1 text-sm font-bold">
                        {job.match.totalScore}/100 · {job.match.recommendation}
                      </div>
                      <div className="text-[11px] text-muted mt-1">
                        Suggested Resume: {job.match.suggestedVariant}
                      </div>
                    </div>
                  )}
                </div>

                {job.isSuspicious && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                    Flagged: {job.suspiciousReason}
                  </div>
                )}

                {job.match && (
                  <>
                    <p className="text-sm text-secondary">{job.match.reasoning}</p>
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-[11px] text-muted">
                      <div>Skills: {job.match.skillScore}/35</div>
                      <div>Exp: {job.match.experienceScore}/20</div>
                      <div>Work: {job.match.responsibilitiesScore}/20</div>
                      <div>Role: {job.match.roleScore}/10</div>
                      <div>Location: {job.match.locationScore}/10</div>
                      <div>Comp: {job.match.compensationScore}/5</div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {matching.map((s) => (
                        <span
                          key={s}
                          className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-emerald-500"
                        >
                          + {s}
                        </span>
                      ))}
                      {missing.map((s) => (
                        <span
                          key={s}
                          className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-amber-500"
                        >
                          Gap: {s}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-theme">
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noreferrer"
                    className="surface-subcard inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-secondary hover:opacity-90"
                  >
                    Open Posting <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    onClick={() => handlePrepareApplication(job.id)}
                    disabled={tailoringId === job.id}
                    className="accent-pill inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {tailoringId === job.id ? "Preparing..." : "Prepare Resume & Answers"}
                  </button>
                  <button
                    onClick={() => handleShortlist(job, "Shortlisted")}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-500 hover:opacity-90"
                  >
                    <Check className="h-3.5 w-3.5" /> Shortlist to Tracker
                  </button>
                  <button
                    onClick={() => handleShortlist(job, "Rejected")}
                    className="surface-subcard inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-muted hover:text-rose-500"
                  >
                    <X className="h-3.5 w-3.5" /> Skip
                  </button>
                </div>

                {job.application?.tailoredSummary && (
                  <div className="surface-subcard rounded-lg p-4 space-y-3 text-xs">
                    <div className="font-semibold" style={{ color: "var(--accent-text)" }}>
                      Prepared Application Materials
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted font-medium">Tailored Summary</span>
                        <button
                          type="button"
                          onClick={() => copyText(`sum-${job.id}`, job.application?.tailoredSummary || "")}
                          className="inline-flex items-center gap-1 text-[11px] text-secondary hover:opacity-80"
                        >
                          <Copy className="h-3 w-3" />
                          {copiedKey === `sum-${job.id}` ? "Copied!" : "Copy"}
                        </button>
                      </div>
                      <p className="mt-0.5 text-secondary">{job.application.tailoredSummary}</p>
                    </div>
                    {(() => {
                      const draft = parseDraft(job.application?.draftAnswersJson);
                      if (!draft) return null;
                      return (
                        <>
                          {draft.selectedAchievements && draft.selectedAchievements.length > 0 && (
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-muted font-medium">Selected Resume Bullets</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(
                                      `bul-${job.id}`,
                                      draft.selectedAchievements!.map((b) => `• ${b.tailoredBullet}`).join("\n")
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] text-secondary hover:opacity-80"
                                >
                                  <Copy className="h-3 w-3" />
                                  {copiedKey === `bul-${job.id}` ? "Copied!" : "Copy All"}
                                </button>
                              </div>
                              <ul className="mt-1 space-y-1 list-disc list-inside text-secondary">
                                {draft.selectedAchievements.map((b, idx) => (
                                  <li key={idx}>{b.tailoredBullet}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {draft.draftAnswers && draft.draftAnswers.length > 0 && (
                            <div>
                              <div className="text-muted font-medium">Draft Application Answers</div>
                              <div className="mt-1 space-y-1.5">
                                {draft.draftAnswers.map((a, idx) => (
                                  <div key={idx} className="surface-card rounded p-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-medium">{a.question}</span>
                                      <div className="flex items-center gap-2">
                                        {a.needsUserInput && (
                                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-500">
                                            NEEDS USER INPUT
                                          </span>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => copyText(`ans-${job.id}-${idx}`, a.answer)}
                                          className="inline-flex items-center gap-1 text-[10px] text-secondary hover:opacity-80"
                                        >
                                          <Copy className="h-2.5 w-2.5" />
                                          {copiedKey === `ans-${job.id}-${idx}` ? "Copied!" : "Copy"}
                                        </button>
                                      </div>
                                    </div>
                                    <div className="text-secondary mt-0.5">{a.answer}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
