"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, TrendingUp, Target, Bell, Check, Radar } from "lucide-react";
import { InfoBadge } from "./InfoBadge";
import type { DashboardAnalytics } from "@/lib/analytics";

export function AnalyticsPanel({ analytics }: { analytics: DashboardAnalytics }) {
  const router = useRouter();
  const [followUps, setFollowUps] = useState(analytics.pendingFollowUps);

  const maxBand = Math.max(1, ...analytics.scoreBands.map((b) => b.count));
  const maxFunnel = Math.max(1, ...analytics.funnel.map((f) => f.count));
  const maxRunFound = Math.max(1, ...analytics.runSeries.map((r) => r.found));

  async function markFollowUpDone(id: string) {
    setFollowUps((prev) => prev.filter((f) => f.id !== id));
    await fetch("/api/followups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "done" }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Conversion & Profile Performance Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-xl p-4">
          <div className="text-xs font-medium text-secondary flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5" style={{ color: "var(--accent-text)" }} />
              Avg Match Score
            </span>
            <InfoBadge text="Mean 0–100 Gemini fit score across all evaluated jobs (Skills 35, Experience 20, Work 20, Role 10, Location 10, Comp 5)." />
          </div>
          <div className="text-2xl font-bold mt-1.5">
            {analytics.avgMatchScore !== null ? `${analytics.avgMatchScore}/100` : "—"}
          </div>
          <div className="text-[11px] text-muted mt-0.5">Across Gemini-scored JDs</div>
        </div>

        <div className="surface-card rounded-xl p-4">
          <div className="text-xs font-medium text-secondary flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5" style={{ color: "var(--accent-text)" }} />
              Shortlist Rate
            </span>
            <InfoBadge text="Percentage of discovered jobs that scored 70+ or moved into Shortlisted, Prepared, Applied, or Interview stages." />
          </div>
          <div className="text-2xl font-bold mt-1.5">{analytics.shortlistRate}%</div>
          <div className="text-[11px] text-muted mt-0.5">Jobs scoring 70+ / relevant</div>
        </div>

        <div className="surface-card rounded-xl p-4">
          <div className="text-xs font-medium text-secondary flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" style={{ color: "var(--accent-text)" }} />
              Response Rate
            </span>
            <InfoBadge text="Percentage of submitted applications that progressed to Assessment, Recruiter Screen, Interview, or Offer." />
          </div>
          <div className="text-2xl font-bold mt-1.5">{analytics.responseRate}%</div>
          <div className="text-[11px] text-muted mt-0.5">Screens & interviews / applied</div>
        </div>

        <div className="surface-card rounded-xl p-4">
          <div className="text-xs font-medium text-secondary flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5" style={{ color: "var(--accent-text)" }} />
              Follow-ups Due
            </span>
            <InfoBadge text="Count of open follow-up reminders you scheduled for applied jobs in Applied & Status." />
          </div>
          <div className="text-2xl font-bold mt-1.5">{followUps.length}</div>
          <div className="text-[11px] text-muted mt-0.5">Pending outreach reminders</div>
        </div>
      </section>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Match Score Distribution Bar Chart */}
        <section className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                Match Score Distribution
                <InfoBadge text="Shows how your discovered jobs spread across fit bands: 90–100 (Excellent), 80–89 (Strong), 70–79 (Good), 60–69 (Weak), and <60 (Reject)." />
              </h3>
              <p className="text-xs text-muted">Role fit breakdown across scored jobs</p>
            </div>
            <span className="accent-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium">
              0–100 Scale
            </span>
          </div>

          <div className="h-44 flex items-end justify-between gap-3 pt-4 px-1 border-b border-theme pb-2">
            {analytics.scoreBands.map((b) => {
              const heightPct = b.count === 0 ? 4 : Math.max(12, Math.round((b.count / maxBand) * 100));
              const highlight = b.band === "90+" || b.band === "80-89";
              return (
                <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-xs font-semibold text-secondary">{b.count}</span>
                  <div className="w-full max-w-[44px] h-full flex items-end">
                    <div
                      className="w-full rounded-t-md transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        background: highlight ? "var(--accent)" : "var(--accent-soft)",
                        border: "1px solid color-mix(in srgb, var(--accent) 45%, transparent)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 px-1 text-[11px] text-secondary text-center">
            {analytics.scoreBands.map((b) => (
              <div key={b.label} className="flex-1 truncate">
                {b.label}
              </div>
            ))}
          </div>
        </section>

        {/* Application Funnel Chart */}
        <section className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                Pipeline Conversion Funnel
                <InfoBadge text="Tracks step-by-step drop-off from Discovered jobs through AI Scoring, Shortlisting, Applying, Interviews, and Offers." />
              </h3>
              <p className="text-xs text-muted">Discovery to interview progression</p>
            </div>
            <span className="text-xs text-secondary">Live Stages</span>
          </div>

          <div className="space-y-3">
            {analytics.funnel.map((step) => {
              const pct = step.count === 0 ? 0 : Math.max(6, Math.round((step.count / maxFunnel) * 100));
              return (
                <div key={step.stage} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-secondary">{step.stage}</span>
                    <span className="font-semibold">{step.count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full surface-subcard overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: "var(--accent)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Agent Performance, Skill Demand & Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent Run Activity SVG Chart */}
        <section className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-1.5">
              <Radar className="h-4 w-4" style={{ color: "var(--accent-text)" }} />
              Agent Scan Performance
              <InfoBadge text="Compares total jobs found vs. 70+ shortlisted roles across your last 8 scheduled or manual automation runs." />
            </h3>
            <span className="text-[11px] text-muted">Last {analytics.runSeries.length} runs</span>
          </div>

          {analytics.runSeries.length === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-secondary text-center">
              Run your first watchlist scan in Automation to chart agent throughput.
            </div>
          ) : (
            <div className="space-y-2">
              <svg viewBox="0 0 320 120" className="w-full h-32 overflow-visible">
                {analytics.runSeries.map((r, idx) => {
                  const slotW = 320 / Math.max(analytics.runSeries.length, 1);
                  const x = idx * slotW + slotW * 0.2;
                  const barW = Math.min(22, slotW * 0.28);
                  const hFound = Math.max(4, (r.found / maxRunFound) * 90);
                  const hShort = Math.max(2, (r.shortlisted / maxRunFound) * 90);
                  return (
                    <g key={idx}>
                      <rect
                        x={x}
                        y={100 - hFound}
                        width={barW}
                        height={hFound}
                        rx={3}
                        fill="var(--accent-soft)"
                        stroke="var(--accent)"
                        strokeOpacity={0.4}
                      />
                      <rect
                        x={x + barW + 3}
                        y={100 - hShort}
                        width={barW}
                        height={hShort}
                        rx={3}
                        fill="var(--accent)"
                      />
                      <text
                        x={x + barW}
                        y={114}
                        textAnchor="middle"
                        fontSize="9"
                        fill="var(--text-muted)"
                      >
                        {r.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="flex items-center gap-4 text-[11px] text-secondary">
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm inline-block"
                    style={{ background: "var(--accent-soft)", border: "1px solid var(--accent)" }}
                  />
                  Jobs Found
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm inline-block"
                    style={{ background: "var(--accent)" }}
                  />
                  Shortlisted (70+)
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Source Mix & Top JD Skill Gaps */}
        <section className="surface-card rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-sm flex items-center gap-1.5">
            Market Insights & Sources
            <InfoBadge text="Shows the skills most frequently requested in JDs that are missing from your profile, plus job counts per discovery source." />
          </h3>

          <div className="space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-muted">
              Top Missing Skills in JDs
            </div>
            {analytics.topMissingSkills.length === 0 ? (
              <p className="text-xs text-secondary">
                Score more jobs to identify recurring skill gaps across JDs.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {analytics.topMissingSkills.map((item) => (
                  <span
                    key={item.skill}
                    className="surface-subcard rounded-md px-2.5 py-1 text-xs text-secondary"
                  >
                    {item.skill} · <strong style={{ color: "var(--accent-text)" }}>{item.count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-theme">
            <div className="text-[11px] uppercase tracking-wider text-muted">Jobs by Source</div>
            {analytics.sources.length === 0 ? (
              <p className="text-xs text-secondary">No discovered jobs yet.</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {analytics.sources.map((s) => (
                  <div key={s.source} className="flex items-center justify-between">
                    <span className="capitalize text-secondary">{s.source}</span>
                    <span className="font-semibold">{s.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Pending Follow-Up Reminders */}
        <section className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-1.5">
              Follow-Up Reminders
              <InfoBadge text="Shows upcoming follow-up tasks for your applications. Click the check button once you've sent a follow-up." />
            </h3>
            <span className="text-[11px] text-muted">{followUps.length} pending</span>
          </div>

          {followUps.length === 0 ? (
            <p className="text-xs text-secondary">
              No pending follow-ups. Schedule reminders for applied jobs inside{" "}
              <strong style={{ color: "var(--accent-text)" }}>Applied & Status</strong>.
            </p>
          ) : (
            <div className="space-y-2.5">
              {followUps.map((f) => (
                <div
                  key={f.id}
                  className="surface-subcard rounded-lg p-3 text-xs flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold">{f.company}</div>
                    <div className="text-secondary">{f.action}</div>
                    <div className="text-[11px] text-muted mt-0.5">
                      Due {new Date(f.dueDate).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => markFollowUpDone(f.id)}
                    className="rounded-md border border-emerald-500/40 bg-emerald-500/15 p-1.5 text-emerald-500 hover:opacity-80"
                    title="Mark follow-up done"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
