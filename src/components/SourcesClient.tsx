"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Mail, Trash2, Plus, PauseCircle, PlayCircle, Clock } from "lucide-react";

interface WatchlistCompany {
  id: string;
  name: string;
  atsType: string;
  boardToken: string;
  careersUrl: string;
  priority: string;
  location: string;
  enabled: boolean;
  lastChecked: string | null;
  notes: string;
}

interface RunHistoryItem {
  id: string;
  runType: string;
  status: string;
  jobsFound: number;
  jobsNew: number;
  jobsShortlisted: number;
  durationMs: number;
  summary: string;
  createdAt: string;
}

interface AutomationState {
  automationPaused: boolean;
  automationLevel: number;
  dailyApplicationCap: number;
  digestEnabled: boolean;
}

export function SourcesClient({
  initialCompanies,
  initialRuns,
  initialAutomation,
  cronSchedule,
}: {
  initialCompanies: WatchlistCompany[];
  initialRuns: RunHistoryItem[];
  initialAutomation: AutomationState;
  cronSchedule: string;
}) {
  const router = useRouter();
  const [companies, setCompanies] = useState(initialCompanies);
  const [runs, setRuns] = useState(initialRuns);
  const [auto, setAuto] = useState(initialAutomation);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [scrapeForm, setScrapeForm] = useState({ company: "", url: "" });
  const [form, setForm] = useState({
    name: "",
    atsType: "greenhouse",
    boardToken: "",
    careersUrl: "",
    priority: "high",
    location: "",
    notes: "",
  });

  async function refresh() {
    const [wRes, aRes] = await Promise.all([
      fetch("/api/watchlist").then((r) => r.json()),
      fetch("/api/automation").then((r) => r.json()),
    ]);
    setCompanies(wRes.companies ?? []);
    setRuns(aRes.runs ?? []);
    if (aRes.profile) {
      setAuto({
        automationPaused: aRes.profile.automationPaused,
        automationLevel: aRes.profile.automationLevel,
        dailyApplicationCap: aRes.profile.dailyApplicationCap,
        digestEnabled: aRes.profile.digestEnabled,
      });
    }
    router.refresh();
  }

  async function updateAutomation(patch: Partial<AutomationState>) {
    setAuto((prev) => ({ ...prev, ...patch }));
    await fetch("/api/automation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    router.refresh();
  }

  async function addCompany(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({
      name: "",
      atsType: "greenhouse",
      boardToken: "",
      careersUrl: "",
      priority: "high",
      location: "",
      notes: "",
    });
    await refresh();
  }

  async function toggleEnabled(c: WatchlistCompany) {
    await fetch("/api/watchlist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, enabled: !c.enabled }),
    });
    await refresh();
  }

  async function deleteCompany(id: string) {
    await fetch(`/api/watchlist?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refresh();
  }

  async function triggerScan(options: { sendEmail: boolean; alertsOnly?: boolean }) {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sendEmail: options.sendEmail,
          alertsOnly: Boolean(options.alertsOnly),
          includeGmailAlerts: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setScanResult(`Scan failed: ${data.error || `HTTP ${res.status}`}`);
        return;
      }
      const emailMsg = data.emailResult
        ? data.emailResult.sent
          ? " · Gmail digest sent!"
          : ` · Email skipped: ${data.emailResult.reason}`
        : "";
      setScanResult(`${data.runLog?.summary ?? "Scan complete"}${emailMsg}`);
      await refresh();
    } catch (err) {
      setScanResult(`Scan error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setScanning(false);
    }
  }

  async function syncStatusFromGmail() {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch("/api/status-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ daysBack: 14 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setScanResult(`Status sync failed: ${data.error || `HTTP ${res.status}`}`);
        return;
      }
      setScanResult(
        data.error
          ? `Status sync note: ${data.error}`
          : `Gmail Status Sync: checked ${data.emailsChecked} application emails (14d), applied ${data.updatesApplied} status update(s).`
      );
      await refresh();
    } catch (err) {
      setScanResult(`Status sync error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setScanning(false);
    }
  }

  async function handleQuickScrape(e: React.FormEvent) {
    e.preventDefault();
    if (!scrapeForm.company.trim() || !scrapeForm.url.trim()) return;
    setScanning(true);
    setScanResult(null);
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scrapeForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanResult(`Scraper stopped: ${data.error}`);
      } else {
        setScanResult(
          `Scraped ${scrapeForm.company}: found ${data.found}, saved ${data.created} new, shortlisted ${data.shortlisted}.`
        );
        setScrapeForm({ company: "", url: "" });
        await refresh();
      }
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Automation, History & Sources</h2>
          <p className="text-sm text-secondary mt-1">
            Daily cron ({cronSchedule}) · Greenhouse / Lever / Ashby / Custom Career Scraping + Public Tech Feeds + Gmail Alerts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={scanning}
            onClick={() => triggerScan({ sendEmail: false })}
            className="accent-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {scanning ? "Scanning..." : "Run Full Scan (24h)"}
          </button>
          <button
            disabled={scanning}
            onClick={() => triggerScan({ sendEmail: false, alertsOnly: true })}
            className="surface-card inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-secondary hover:opacity-90 disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            Sync Gmail Alerts
          </button>
          <button
            disabled={scanning}
            onClick={syncStatusFromGmail}
            className="surface-card inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-secondary hover:opacity-90 disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            Sync App Status
          </button>
          <button
            disabled={scanning}
            onClick={() => triggerScan({ sendEmail: true })}
            className="surface-card inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-secondary hover:opacity-90 disabled:opacity-50"
          >
            <Mail className="h-4 w-4" />
            Scan + Send Digest
          </button>
        </div>
      </div>

      {scanResult && (
        <div className="accent-pill rounded-xl p-4 text-sm font-medium">{scanResult}</div>
      )}

      {/* Current Automation Status & Controls */}
      <section className="surface-card rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-base">Current Automation Status</h3>
            <p className="text-xs text-secondary mt-0.5">
              {auto.automationPaused
                ? "Automation is PAUSED — scheduled runs will be skipped."
                : "Automation is ACTIVE under your configured safety policy."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateAutomation({ automationPaused: !auto.automationPaused })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
              auto.automationPaused
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-500"
                : "border-amber-500/40 bg-amber-500/15 text-amber-500"
            }`}
          >
            {auto.automationPaused ? (
              <>
                <PlayCircle className="h-4 w-4" /> Resume Automation
              </>
            ) : (
              <>
                <PauseCircle className="h-4 w-4" /> Pause Automation
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1 block">
            <span className="text-secondary">Automation Policy Level</span>
            <select
              value={auto.automationLevel}
              onChange={(e) => updateAutomation({ automationLevel: Number(e.target.value) })}
              className="input-field w-full rounded-lg px-3 py-2 text-sm"
            >
              <option value={0}>Level 0 — Discovery Only</option>
              <option value={1}>Level 1 — AI Prep & Tailoring (Recommended)</option>
              <option value={2}>Level 2 — Form Assist (Stop Before Submit)</option>
              <option value={3}>Level 3 — Approved Submit (ATS Only)</option>
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="text-secondary">Daily Application Cap</span>
            <input
              type="number"
              min={1}
              max={50}
              value={auto.dailyApplicationCap}
              onChange={(e) => updateAutomation({ dailyApplicationCap: Number(e.target.value) || 10 })}
              className="input-field w-full rounded-lg px-3 py-2 text-sm"
            />
          </label>

          <div className="surface-subcard rounded-lg p-3 flex items-center justify-between">
            <div>
              <div className="font-medium">Gmail Daily Digest</div>
              <div className="text-muted">Deliver top matches & pending actions</div>
            </div>
            <input
              type="checkbox"
              checked={auto.digestEnabled}
              onChange={(e) => updateAutomation({ digestEnabled: e.target.checked })}
              className="h-4 w-4"
            />
          </div>
        </div>
      </section>

      {/* Automation History */}
      <section className="surface-card rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4" style={{ color: "var(--accent-text)" }} />
          <h3 className="font-semibold text-base">Automation Run History ({runs.length})</h3>
        </div>
        {runs.length === 0 ? (
          <p className="text-sm text-secondary">No automation runs recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-theme uppercase text-muted">
                <tr>
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Found / New / Shortlisted</th>
                  <th className="py-2.5 pr-4">Duration</th>
                  <th className="py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y border-theme">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 text-secondary whitespace-nowrap">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-medium">{r.runType}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          r.status === "success"
                            ? "bg-emerald-500/15 text-emerald-500"
                            : r.status === "failed"
                              ? "bg-rose-500/15 text-rose-500"
                              : "bg-amber-500/15 text-amber-500"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      {r.jobsFound} / {r.jobsNew} / {r.jobsShortlisted}
                    </td>
                    <td className="py-2.5 pr-4 text-muted">
                      {r.durationMs > 0 ? `${(r.durationMs / 1000).toFixed(1)}s` : "—"}
                    </td>
                    <td className="py-2.5 text-secondary">{r.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Career Page Scraper */}
      <form onSubmit={handleQuickScrape} className="surface-card rounded-xl p-5 space-y-3">
        <div>
          <div className="text-sm font-semibold">Scrape Any Company Careers Page URL</div>
          <p className="text-xs text-secondary mt-0.5">
            Polite robots.txt-aware HTML scraper + Gemini role extraction (stops cleanly on CAPTCHA/login gates).
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <input
            required
            placeholder="Company Name"
            value={scrapeForm.company}
            onChange={(e) => setScrapeForm({ ...scrapeForm, company: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <input
            required
            type="url"
            placeholder="https://company.com/careers"
            value={scrapeForm.url}
            onChange={(e) => setScrapeForm({ ...scrapeForm, url: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <button
            type="submit"
            disabled={scanning}
            className="accent-btn rounded-lg px-4 py-2 font-medium disabled:opacity-50"
          >
            {scanning ? "Scraping..." : "Scrape & Score Jobs"}
          </button>
        </div>
      </form>

      {/* Add Company */}
      <form onSubmit={addCompany} className="surface-card rounded-xl p-5 space-y-3">
        <div className="text-sm font-semibold">Add Watchlist Company</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <input
            required
            placeholder="Company Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <select
            value={form.atsType}
            onChange={(e) => setForm({ ...form, atsType: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          >
            <option value="greenhouse">Greenhouse (API)</option>
            <option value="lever">Lever (API)</option>
            <option value="ashby">Ashby (API)</option>
            <option value="custom">Custom Careers Portal</option>
          </select>
          <input
            placeholder="Board Token (slug for Greenhouse/Lever/Ashby)"
            value={form.boardToken}
            onChange={(e) => setForm({ ...form, boardToken: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <input
            placeholder="Location (e.g. Mumbai / Remote)"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <input
            placeholder="Careers URL"
            value={form.careersUrl}
            onChange={(e) => setForm({ ...form, careersUrl: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <button
            type="submit"
            className="accent-btn inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-medium"
          >
            <Plus className="h-4 w-4" /> Add to Watchlist
          </button>
        </div>
      </form>

      {/* Watchlist */}
      <div className="space-y-2.5">
        {companies.map((c) => (
          <div
            key={c.id}
            className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 text-sm"
          >
            <div>
              <div className="font-semibold">
                {c.name}{" "}
                <span className="ml-2 rounded px-2 py-0.5 text-xs surface-subcard text-secondary">
                  {c.atsType}
                  {c.boardToken ? `: ${c.boardToken}` : ""}
                </span>
              </div>
              <div className="text-xs text-secondary mt-1">
                {c.location || "Any location"} · Priority: {c.priority}
                {c.notes ? ` · ${c.notes}` : ""}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleEnabled(c)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                  c.enabled
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-500"
                    : "border-theme surface-subcard text-muted"
                }`}
              >
                {c.enabled ? "Enabled" : "Disabled"}
              </button>
              <button
                onClick={() => deleteCompany(c.id)}
                className="rounded-lg border border-theme surface-subcard p-1.5 text-muted hover:text-rose-500"
                title="Remove company"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
