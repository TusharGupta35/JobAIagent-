"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, LayoutList, Kanban, Bell, Check, Trash2, Plus, RefreshCw } from "lucide-react";
import { InfoBadge } from "./InfoBadge";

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

export interface FollowUpItem {
  id: string;
  applicationId: string;
  action: string;
  dueDate: string;
  status: string;
  company: string;
  title: string;
}

export function TrackerClient({
  initialApps,
  resumeNames,
  initialFollowUps,
}: {
  initialApps: TrackedApp[];
  resumeNames: string[];
  initialFollowUps: FollowUpItem[];
}) {
  const router = useRouter();
  const [apps, setApps] = useState(initialApps);
  const [followUps, setFollowUps] = useState(initialFollowUps);
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [stageFilter, setStageFilter] = useState<string>("ALL");
  const [syncingGmail, setSyncingGmail] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [fuForm, setFuForm] = useState({
    applicationId: initialApps[0]?.id ?? "",
    action: "Follow up on application status",
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
  });

  async function syncStatusFromGmail() {
    setSyncingGmail(true);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/status-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ daysBack: 14 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSyncMsg(`Sync failed: ${data.error || `HTTP ${res.status}`}`);
        return;
      }
      if (data.error) {
        setSyncMsg(`Sync note: ${data.error}`);
      } else {
        setSyncMsg(
          `Checked ${data.emailsChecked} inbox emails (14d) · ${data.updatesApplied} status update(s) applied.`
        );
      }
      const appsRes = await fetch("/api/applications").then((r) => r.json());
      setApps(appsRes.applications ?? []);
      router.refresh();
    } catch (err) {
      setSyncMsg(`Sync error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSyncingGmail(false);
    }
  }

  async function refreshFollowUps() {
    const res = await fetch("/api/followups").then((r) => r.json());
    const list = (res.followUps ?? []).map((f: {
      id: string;
      applicationId: string;
      action: string;
      dueDate: string;
      status: string;
      application: { job: { company: string; title: string } };
    }) => ({
      id: f.id,
      applicationId: f.applicationId,
      action: f.action,
      dueDate: f.dueDate,
      status: f.status,
      company: f.application.job.company,
      title: f.application.job.title,
    }));
    setFollowUps(list);
    router.refresh();
  }

  async function createFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!fuForm.applicationId) return;
    await fetch("/api/followups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fuForm),
    });
    await refreshFollowUps();
  }

  async function toggleFollowUp(id: string, nextStatus: "done" | "pending") {
    await fetch("/api/followups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    await refreshFollowUps();
  }

  async function deleteFollowUp(id: string) {
    await fetch(`/api/followups?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshFollowUps();
  }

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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingGmail}
            onClick={syncStatusFromGmail}
            className="accent-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingGmail ? "animate-spin" : ""}`} />
            {syncingGmail ? "Syncing Gmail..." : "Sync Status from Gmail"}
          </button>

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

      {syncMsg && (
        <div className="accent-pill rounded-xl p-3.5 text-xs font-medium">{syncMsg}</div>
      )}

      {/* Pipeline Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="surface-card rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Queue / Prep</span>
            <InfoBadge text="Jobs in Shortlisted, Application Prepared, or Awaiting Approval stages ready for you to submit." />
          </div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.pending}</div>
        </div>
        <div className="surface-card rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Applied / OA</span>
            <InfoBadge text="Applications you have submitted or that have progressed to an Online Assessment." />
          </div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.applied}</div>
        </div>
        <div className="surface-card rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Interviewing</span>
            <InfoBadge text="Active opportunities currently in Recruiter Screen or technical Interview stages." />
          </div>
          <div className="text-2xl font-bold mt-0.5">{stageCounts.interviews}</div>
        </div>
        <div className="surface-card rounded-xl p-3.5">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Offers</span>
            <InfoBadge text="Applications that reached the Offer stage." />
          </div>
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

      {/* Follow-Up Scheduler & Reminders */}
      <section className="surface-card rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" style={{ color: "var(--accent-text)" }} />
            <h3 className="font-semibold text-base">Follow-Up Reminders</h3>
          </div>
          <span className="text-xs text-muted">
            {followUps.filter((f) => f.status === "pending").length} pending
          </span>
        </div>

        {apps.length > 0 && (
          <form onSubmit={createFollowUp} className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
            <select
              value={fuForm.applicationId}
              onChange={(e) => setFuForm({ ...fuForm, applicationId: e.target.value })}
              className="input-field rounded-lg px-3 py-2"
            >
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.job.company} — {a.job.title}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Action (e.g. Ping recruiter on LinkedIn)"
              value={fuForm.action}
              onChange={(e) => setFuForm({ ...fuForm, action: e.target.value })}
              className="input-field rounded-lg px-3 py-2 md:col-span-2"
            />
            <div className="flex gap-2">
              <input
                type="date"
                required
                value={fuForm.dueDate}
                onChange={(e) => setFuForm({ ...fuForm, dueDate: e.target.value })}
                className="input-field rounded-lg px-2.5 py-2 flex-1"
              />
              <button
                type="submit"
                className="accent-btn inline-flex items-center gap-1 rounded-lg px-3 py-2 font-medium shrink-0"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </form>
        )}

        {followUps.length === 0 ? (
          <p className="text-xs text-secondary">No follow-up reminders scheduled yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {followUps.map((f) => (
              <div
                key={f.id}
                className="surface-subcard rounded-lg p-3 text-xs flex items-start justify-between gap-2"
              >
                <div>
                  <div className="font-semibold">
                    {f.company}{" "}
                    <span className="text-muted font-normal">
                      · {new Date(f.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 ${
                      f.status === "done" ? "line-through text-muted" : "text-secondary"
                    }`}
                  >
                    {f.action}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleFollowUp(f.id, f.status === "done" ? "pending" : "done")}
                    className={`rounded p-1 border ${
                      f.status === "done"
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-500"
                        : "border-theme text-muted hover:text-emerald-500"
                    }`}
                    title={f.status === "done" ? "Reopen" : "Mark done"}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFollowUp(f.id)}
                    className="rounded p-1 border border-theme text-muted hover:text-rose-500"
                    title="Delete reminder"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
