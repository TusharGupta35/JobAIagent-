"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Sparkles,
  Check,
  X,
  FileText,
  Search,
  Copy,
  Trash2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Zap,
} from "lucide-react";

export interface JobWithMatch {
  id: string;
  company: string;
  title: string;
  location: string;
  workArrangement: string;
  source: string;
  description: string;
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

type JobFilterTab = "active" | "shortlisted" | "high" | "applied" | "rejected" | "all";

export function JobsClient({ initialJobs }: { initialJobs: JobWithMatch[] }) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [filter, setFilter] = useState<JobFilterTab>("active");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [expandedJdId, setExpandedJdId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [form, setForm] = useState({
    company: "",
    title: "",
    location: "Mumbai / Delhi / Pune / Remote",
    url: "",
    salaryRange: "",
    description: "",
  });

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    });
  }

  async function reloadJobs() {
    const res = await fetch("/api/jobs");
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs ?? []);
    }
    router.refresh();
  }

  const activeJobs = jobs.filter((j) => j.status !== "Rejected");
  const shortlistedJobs = jobs.filter(
    (j) =>
      j.status !== "Rejected" &&
      ((j.match?.totalScore ?? 0) >= 70 ||
        ["Shortlisted", "Application Prepared", "Awaiting Approval"].includes(j.status))
  );
  const strongJobs = jobs.filter(
    (j) => j.status !== "Rejected" && (j.match?.totalScore ?? 0) >= 80
  );
  const appliedJobs = jobs.filter(
    (j) => j.status === "Applied" || j.application?.status === "Applied"
  );
  const rejectedJobs = jobs.filter((j) => j.status === "Rejected");

  const tabBase =
    filter === "active"
      ? activeJobs
      : filter === "shortlisted"
        ? shortlistedJobs
        : filter === "high"
          ? strongJobs
          : filter === "applied"
            ? appliedJobs
            : filter === "rejected"
              ? rejectedJobs
              : jobs;

  const filtered = tabBase.filter((j) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${j.company} ${j.title} ${j.location} ${j.source}`.toLowerCase().includes(q);
  });

  async function handleAnalyzeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(`Failed to analyze job: ${data.error || `HTTP ${res.status}`}`);
        return;
      }
      await reloadJobs();
      setForm({
        company: "",
        title: "",
        location: "Mumbai / Delhi / Pune / Remote",
        url: "",
        salaryRange: "",
        description: "",
      });
      setShowAdd(false);
      setFeedback(
        data.result?.status === "duplicate"
          ? "Duplicate job already exists in your feed."
          : `Analyzed & scored (${data.result?.score ?? "filtered"}/100).`
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function runJobAction(
    jobId: string,
    action: "shortlist" | "applied" | "skip" | "score",
    label: string
  ) {
    setBusyJobId(jobId);
    setFeedback(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: jobId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback(`Action failed: ${data.error || `HTTP ${res.status}`}`);
        return;
      }
      await reloadJobs();
      setFeedback(label);
    } finally {
      setBusyJobId(null);
    }
  }

  async function handlePrepareApplication(jobId: string) {
    setBusyJobId(jobId);
    setFeedback(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback(`Tailoring failed: ${data.error || `HTTP ${res.status}`}`);
        return;
      }
      await reloadJobs();
      setFeedback("Tailored summary, verified bullets, and draft answers prepared.");
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleDeleteJob(jobId: string) {
    setBusyJobId(jobId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/jobs?id=${encodeURIComponent(jobId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
        setFeedback("Job removed from database.");
        router.refresh();
      }
    } finally {
      setBusyJobId(null);
    }
  }

  const tabs: Array<[JobFilterTab, string]> = [
    ["active", `Active (${activeJobs.length})`],
    ["shortlisted", `Shortlisted 70+ (${shortlistedJobs.length})`],
    ["high", `Strong 80+ (${strongJobs.length})`],
    ["applied", `Applied (${appliedJobs.length})`],
    ["rejected", `Skipped (${rejectedJobs.length})`],
    ["all", `All (${jobs.length})`],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Jobs & Gemini Scoring</h2>
          <p className="text-sm text-secondary mt-1">
            Review matched roles, prepare tailored answers, and mark applications or skip low-fit postings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="accent-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
        >
          <Sparkles className="h-4 w-4" />
          {showAdd ? "Close Analyzer" : "Paste JD to Analyze"}
        </button>
      </div>

      {feedback && (
        <div className="accent-pill rounded-xl px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAnalyzeSubmit} className="surface-card rounded-xl p-5 space-y-4">
          <div className="text-sm font-semibold" style={{ color: "var(--accent-text)" }}>
            Ingest & Score a Job Posting (from LinkedIn, Naukri, or Company Site)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              placeholder="Company Name"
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
              placeholder="Location (e.g. Mumbai / Delhi / Pune / Remote)"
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

      {/* Search & Accurate Dynamic Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 font-medium border transition-colors ${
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

      {/* Clean Uniform Job Feed */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-xl p-10 text-center text-sm text-secondary space-y-2">
          <div className="font-medium">No jobs in this view.</div>
          <div className="text-xs text-muted">
            Go to <strong>Automation</strong> to run a 24h scan, or click{" "}
            <strong>Paste JD to Analyze</strong> above.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((job) => {
            const matching = job.match ? parseList(job.match.matchingSkillsJson) : [];
            const missing = job.match ? parseList(job.match.missingSkillsJson) : [];
            const isBusy = busyJobId === job.id;
            const jdOpen = expandedJdId === job.id;

            return (
              <article key={job.id} className="surface-card rounded-xl p-5 space-y-4">
                {/* Uniform Header Row */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold">
                        {job.company} — {job.title}
                      </h3>
                      <span className="surface-subcard rounded-md px-2 py-0.5 text-[11px] font-medium text-secondary">
                        {job.status}
                      </span>
                    </div>
                    <div className="text-xs text-secondary">
                      {job.location} · {job.workArrangement} · Source: {job.source}
                    </div>
                  </div>

                  {/* Right-aligned Score Pill */}
                  <div className="shrink-0 text-right">
                    {job.match ? (
                      <>
                        <div className="accent-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold">
                          <span>{job.match.totalScore}/100 · {job.match.recommendation}</span>
                          {job.match.confidence === "low" && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-400">
                              Fallback
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted mt-1">
                          Resume: {job.match.suggestedVariant}
                        </div>
                      </>
                    ) : (
                      <div className="surface-subcard inline-flex items-center rounded-full px-3 py-1 text-xs text-muted">
                        Not Scored Yet
                      </div>
                    )}
                  </div>
                </div>

                {job.isSuspicious && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                    Filtered / Flagged: {job.suspiciousReason}
                  </div>
                )}

                {/* Score Breakdown */}
                {job.match && (
                  <div className="space-y-2.5">
                    <p className="text-sm text-secondary leading-relaxed">{job.match.reasoning}</p>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
                      <ScoreCell label="Skills" val={job.match.skillScore} max={35} />
                      <ScoreCell label="Experience" val={job.match.experienceScore} max={20} />
                      <ScoreCell label="Work" val={job.match.responsibilitiesScore} max={20} />
                      <ScoreCell label="Role" val={job.match.roleScore} max={10} />
                      <ScoreCell label="Location" val={job.match.locationScore} max={10} />
                      <ScoreCell label="Comp" val={job.match.compensationScore} max={5} />
                    </div>

                    {(matching.length > 0 || missing.length > 0) && (
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {matching.slice(0, 6).map((s) => (
                          <span
                            key={s}
                            className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-emerald-500"
                          >
                            + {s}
                          </span>
                        ))}
                        {missing.slice(0, 5).map((s) => (
                          <span
                            key={s}
                            className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-amber-500"
                          >
                            Gap: {s}
                          </span>
                        ))}
                        {missing.length > 5 && (
                          <span className="surface-subcard rounded px-2 py-0.5 text-muted">
                            +{missing.length - 5} more gaps
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Collapsible JD Preview */}
                {jdOpen && (
                  <div className="surface-subcard rounded-lg p-3.5 text-xs text-secondary max-h-60 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {job.description}
                  </div>
                )}

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-theme">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noreferrer"
                      className="surface-subcard inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-secondary hover:opacity-90"
                    >
                      Open Posting <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setExpandedJdId(jdOpen ? null : job.id)}
                      className="surface-subcard inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-secondary hover:opacity-90"
                    >
                      {jdOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      {jdOpen ? "Hide JD" : "View JD"}
                    </button>

                    {(!job.match || job.match.confidence === "low") && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runJobAction(job.id, "score", "Job scored with Gemini.")}
                        className="accent-pill inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                      >
                        <Zap className="h-3.5 w-3.5" />
                        {isBusy ? "Scoring..." : job.match ? "Re-score with Gemini" : "Score with AI"}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePrepareApplication(job.id)}
                      className="accent-pill inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {isBusy ? "Working..." : "Prepare Resume & Answers"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runJobAction(job.id, "shortlist", "Added to Applied & Status Tracker (Shortlisted).")
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-500 hover:opacity-90 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Shortlist
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runJobAction(job.id, "applied", "Marked as Applied in Tracker!")}
                      className="accent-btn inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Applied
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {job.status !== "Rejected" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runJobAction(job.id, "skip", "Job skipped and moved to Skipped tab.")}
                        className="surface-subcard inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-muted hover:text-rose-500 disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" /> Skip
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteJob(job.id)}
                      title="Delete job permanently"
                      className="surface-subcard rounded-lg p-1.5 text-muted hover:text-rose-500 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Prepared Application Materials */}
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
                          onClick={() =>
                            copyText(`sum-${job.id}`, job.application?.tailoredSummary || "")
                          }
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
                                      draft.selectedAchievements!
                                        .map((b) => `• ${b.tailoredBullet}`)
                                        .join("\n")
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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ScoreCell({ label, val, max }: { label: string; val: number; max: number }) {
  return (
    <div className="surface-subcard rounded-md px-2.5 py-1.5 flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-semibold text-secondary">
        {val}/{max}
      </span>
    </div>
  );
}
