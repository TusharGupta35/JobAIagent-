"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, LayoutList, Kanban } from "lucide-react";

const STAGES = [
  "Shortlisted",
  "Application Prepared",
  "Awaiting Approval",
  "Applied",
  "Assessment",
  "Recruiter Screen",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
];

const KANBAN_COLUMNS = [
  { title: "To Apply / Prep", stages: ["Shortlisted", "Application Prepared", "Awaiting Approval"] },
  { title: "Applied & Assessment", stages: ["Applied", "Assessment"] },
  { title: "Interviewing", stages: ["Recruiter Screen", "Interview"] },
  { title: "Outcomes", stages: ["Offer", "Rejected", "Withdrawn"] },
];

export interface TrackedApp {
  id: string;
  status: string;
  resumeVariant: string;
  confirmationRef: string | null;
  notes: string;
  appliedAt: string | null;
  updatedAt: string;
  job: {
    company: string;
    title: string;
    location: string;
    url: string;
    match: { totalScore: number } | null;
  };
}

export function TrackerClient({
  initialApps,
  resumeNames,
}: {
  initialApps: TrackedApp[];
  resumeNames: string[];
}) {
  const router = useRouter();
  const [apps, setApps] = useState(initialApps);
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [stageFilter, setStageFilter] = useState<string>("ALL");

  async function updateApp(
    id: string,
    patch: { status?: string; notes?: string; confirmationRef?: string; resumeVariant?: string }
  ) {
    await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const res = await fetch("/api/applications").then((r) => r.json());
    setApps(res.applications ?? []);
    router.refresh();
  }

  const visibleApps =
    stageFilter === "ALL" ? apps : apps.filter((a) => a.status === stageFilter);

  const stageCounts = {
    pending: apps.filter((a) =>
      ["Shortlisted", "Application Prepared", "Awaiting Approval"].includes(a.status)
    ).length,
    applied: apps.filter((a) => ["Applied", "Assessment"].includes(a.status)).length,
    interviews: apps.filter((a) => ["Recruiter Screen", "Interview"].includes(a.status)).length,
    offers: apps.filter((a) => a.status === "Offer").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Applied & Status Tracker</h2>
          <p className="text-sm text-secondary mt-1">
            Track every opportunity across preparation, submission, interviews, and offers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="surface-card rounded-lg p-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                view === "kanban" ? "accent-pill" : "text-secondary"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                view === "table" ? "accent-pill" : "text-secondary"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        </div>
      </div>

      {/* Pipeline Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="surface-card rounded-xl p-3.5">
          <div className="text-xs text-secondary">Queue / Prep</div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.pending}</div>
        </div>
        <div className="surface-card rounded-xl p-3.5">
          <div className="text-xs text-secondary">Applied / OA</div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.applied}</div>
        </div>
        <div className="surface-card rounded-xl p-3.5">
          <div className="text-xs text-secondary">Interviewing</div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.interviews}</div>
        </div>
        <div className="surface-card rounded-xl p-3.5">
          <div className="text-xs text-secondary">Offers</div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.offers}</div>
        </div>
      </div>

      {apps.length === 0 ? (
        <div className="surface-card rounded-xl p-8 text-center text-sm text-secondary">
          No applications tracked yet. Shortlist a job from the Jobs tab to start tracking it.
        </div>
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {KANBAN_COLUMNS.map((col) => {
            const colApps = apps.filter((a) => col.stages.includes(a.status));
            return (
              <div key={col.title} className="surface-card rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-theme">
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    {col.title}
                  </span>
                  <span className="accent-pill rounded-full px-2 py-0.5 text-[11px] font-semibold">
                    {colApps.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colApps.length === 0 ? (
                    <div className="text-xs text-muted py-4 text-center">Empty</div>
                  ) : (
                    colApps.map((app) => (
                      <div key={app.id} className="surface-subcard rounded-lg p-3 space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm">{app.job.company}</div>
                            <div className="text-secondary">{app.job.title}</div>
                          </div>
                          {app.job.match && (
                            <span className="accent-pill rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0">
                              {app.job.match.totalScore}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-muted">
                          Resume: {app.resumeVariant}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            value={app.status}
                            onChange={(e) => updateApp(app.id, { status: e.target.value })}
                            className="input-field rounded px-2 py-1 text-[11px] flex-1"
                          >
                            {STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {stage}
                              </option>
                            ))}
                          </select>
                          <a
                            href={app.job.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-secondary hover:opacity-80 p-1"
                            title="Open posting"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-secondary">Filter Stage:</span>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="input-field rounded-lg px-2.5 py-1.5"
            >
              <option value="ALL">All Stages ({apps.length})</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto surface-card rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-theme text-xs uppercase text-secondary">
                <tr>
                  <th className="px-4 py-3">Company & Role</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Resume Used</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Confirmation / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y border-theme">
                {visibleApps.map((app) => (
                  <tr key={app.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{app.job.company}</div>
                      <div className="text-xs text-secondary flex items-center gap-1.5">
                        <span>{app.job.title}</span>
                        <a
                          href={app.job.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: "var(--accent-text)" }}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold" style={{ color: "var(--accent-text)" }}>
                      {app.job.match?.totalScore ?? "—"}/100
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={app.resumeVariant}
                        onChange={(e) => updateApp(app.id, { resumeVariant: e.target.value })}
                        className="input-field rounded-md px-2 py-1 text-xs"
                      >
                        {Array.from(new Set([app.resumeVariant, ...resumeNames])).map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={app.status}
                        onChange={(e) => updateApp(app.id, { status: e.target.value })}
                        className="input-field rounded-md px-2.5 py-1 text-xs"
                      >
                        {STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        defaultValue={app.notes}
                        placeholder="Add note / confirmation ref..."
                        onBlur={(e) => {
                          if (e.target.value !== app.notes) {
                            updateApp(app.id, { notes: e.target.value });
                          }
                        }}
                        className="input-field w-full rounded-md px-2.5 py-1 text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
