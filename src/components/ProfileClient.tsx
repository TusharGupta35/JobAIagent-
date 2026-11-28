"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, CheckCircle2 } from "lucide-react";

interface ProfileData {
  fullName: string;
  email: string;
  phone: string;
  currentCity: string;
  currentCountry: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  currentEmployer: string;
  currentTitle: string;
  totalExperienceYears: number;
  noticePeriodDays: number;
  availabilityNote: string;
  preferredTitlesJson: string;
  preferredLocationsJson: string;
  remotePreference: string;
  relocationWilling: boolean;
  excludedCompaniesJson: string;
  dailyApplicationCap: number;
  automationLevel: number;
  digestEmail: string;
  digestEnabled: boolean;
  isConfirmedByUser: boolean;
}

interface SkillItem {
  id: string;
  name: string;
  category: string;
  proficiency: string;
  years: number | null;
  evidenceProject: string;
  experienceType: string;
}

interface AnswerItem {
  id: string;
  question: string;
  category: string;
  answer: string;
  verified: boolean;
}

interface AchievementItem {
  id: string;
  title: string;
  project: string;
  role: string;
  technologies: string;
  resumeBullet: string;
  metricsVerified: boolean;
}

function toCsv(json: string): string {
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr.join(", ") : "";
  } catch {
    return "";
  }
}

function fromCsv(csv: string): string[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProfileClient({
  initialProfile,
  initialSkills,
  initialAnswers,
  initialAchievements,
}: {
  initialProfile: ProfileData;
  initialSkills: SkillItem[];
  initialAnswers: AnswerItem[];
  initialAchievements: AchievementItem[];
}) {
  const router = useRouter();
  const [p, setP] = useState({
    ...initialProfile,
    preferredTitlesCsv: toCsv(initialProfile.preferredTitlesJson),
    preferredLocationsCsv: toCsv(initialProfile.preferredLocationsJson),
    excludedCompaniesCsv: toCsv(initialProfile.excludedCompaniesJson),
  });
  const [skills, setSkills] = useState(initialSkills);
  const [answers, setAnswers] = useState(initialAnswers);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const [newSkill, setNewSkill] = useState({
    name: "",
    category: "BACKEND",
    proficiency: "Intermediate",
    years: "1",
    evidenceProject: "",
    experienceType: "professional",
  });

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateProfile",
          profile: {
            ...p,
            preferredTitles: fromCsv(p.preferredTitlesCsv),
            preferredLocations: fromCsv(p.preferredLocationsCsv),
            excludedCompanies: fromCsv(p.excludedCompaniesCsv),
          },
        }),
      });
      if (res.ok) {
        setSavedBanner(true);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function addSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!newSkill.name.trim()) return;
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "addSkill", skill: newSkill }),
    });
    const refreshed = await fetch("/api/profile").then((r) => r.json());
    setSkills(refreshed.skills ?? []);
    setNewSkill({
      name: "",
      category: "BACKEND",
      proficiency: "Intermediate",
      years: "1",
      evidenceProject: "",
      experienceType: "professional",
    });
  }

  async function saveAnswer(item: AnswerItem) {
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "saveAnswer", answer: item }),
    });
    const refreshed = await fetch("/api/profile").then((r) => r.json());
    setAnswers(refreshed.answers ?? []);
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Master Candidate Profile</h2>
        <p className="text-sm text-secondary mt-1">
          Edit and save your verified personal info, notice period, skills, and application answers.
        </p>
      </div>

      <form onSubmit={saveProfile} className="surface-card rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <Field label="Full Name" value={p.fullName} onChange={(v) => setP({ ...p, fullName: v })} />
          <Field label="Application Email" value={p.email} onChange={(v) => setP({ ...p, email: v })} />
          <Field label="Phone" value={p.phone} onChange={(v) => setP({ ...p, phone: v })} />
          <Field label="Current City" value={p.currentCity} onChange={(v) => setP({ ...p, currentCity: v })} />
          <Field label="Current Employer" value={p.currentEmployer} onChange={(v) => setP({ ...p, currentEmployer: v })} />
          <Field label="Application Designation" value={p.currentTitle} onChange={(v) => setP({ ...p, currentTitle: v })} />
          <Field
            label="Total Experience (Years)"
            type="number"
            value={String(p.totalExperienceYears)}
            onChange={(v) => setP({ ...p, totalExperienceYears: Number(v) })}
          />
          <Field
            label="Notice Period (Days)"
            type="number"
            value={String(p.noticePeriodDays)}
            onChange={(v) => setP({ ...p, noticePeriodDays: Number(v) })}
          />
          <Field label="LinkedIn URL" value={p.linkedinUrl} onChange={(v) => setP({ ...p, linkedinUrl: v })} />
          <Field label="GitHub URL" value={p.githubUrl} onChange={(v) => setP({ ...p, githubUrl: v })} />
          <Field label="Gmail Digest Recipient" value={p.digestEmail} onChange={(v) => setP({ ...p, digestEmail: v })} />
          <label className="block space-y-1">
            <span className="text-xs text-secondary">Work Arrangement Preference</span>
            <select
              value={p.remotePreference}
              onChange={(e) => setP({ ...p, remotePreference: e.target.value })}
              className="input-field w-full rounded-lg px-3 py-2 text-sm"
            >
              <option value="any">Any (Remote / Hybrid / Onsite)</option>
              <option value="remote">Remote Only</option>
              <option value="hybrid">Hybrid Preferred</option>
              <option value="onsite">Onsite Preferred</option>
            </select>
          </label>
          <Field label="Availability / Notice Notes" value={p.availabilityNote} onChange={(v) => setP({ ...p, availabilityNote: v })} />
        </div>

        <div className="space-y-3 text-sm">
          <Field
            label="Preferred Titles (comma-separated)"
            value={p.preferredTitlesCsv}
            onChange={(v) => setP({ ...p, preferredTitlesCsv: v })}
          />
          <Field
            label="Preferred Locations (comma-separated)"
            value={p.preferredLocationsCsv}
            onChange={(v) => setP({ ...p, preferredLocationsCsv: v })}
          />
          <Field
            label="Excluded Companies (comma-separated)"
            value={p.excludedCompaniesCsv}
            onChange={(v) => setP({ ...p, excludedCompaniesCsv: v })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-theme">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={p.isConfirmedByUser}
              onChange={(e) => setP({ ...p, isConfirmedByUser: e.target.checked })}
            />
            I confirm all profile details and notice period are accurate.
          </label>

          <button
            type="submit"
            disabled={saving}
            className="accent-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 text-xs text-emerald-500">
            <CheckCircle2 className="h-4 w-4" /> Profile saved to local database.
          </div>
        )}
      </form>

      {/* Skills Matrix */}
      <section className="surface-card rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold">Verified Skills Matrix ({skills.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {skills.map((s) => (
            <div key={s.id} className="surface-subcard rounded-lg p-3">
              <div className="flex items-center justify-between font-semibold">
                <span>{s.name}</span>
                <span style={{ color: "var(--accent-text)" }}>{s.proficiency}</span>
              </div>
              <div className="text-secondary mt-1">
                {s.category} · {s.years ?? "?"} yrs · {s.experienceType}
              </div>
              <div className="text-muted mt-0.5 truncate">{s.evidenceProject}</div>
            </div>
          ))}
        </div>

        <form onSubmit={addSkill} className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-3 border-t border-theme text-xs">
          <input
            placeholder="Skill (e.g. Kubernetes)"
            value={newSkill.name}
            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <select
            value={newSkill.category}
            onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          >
            <option value="BACKEND">BACKEND</option>
            <option value="DATABASES">DATABASES</option>
            <option value="CLOUD_DEVOPS">CLOUD_DEVOPS</option>
            <option value="FRONTEND">FRONTEND</option>
          </select>
          <select
            value={newSkill.proficiency}
            onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          >
            <option value="Expert">Expert</option>
            <option value="Advanced">Advanced</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Familiar">Familiar</option>
          </select>
          <input
            placeholder="Evidence project/role"
            value={newSkill.evidenceProject}
            onChange={(e) => setNewSkill({ ...newSkill, evidenceProject: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <button
            type="submit"
            className="accent-btn rounded-lg px-3 py-2 font-medium"
          >
            + Add / Update Skill
          </button>
        </form>
      </section>

      {/* Answer Library */}
      <section className="surface-card rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold">Application Answer Library</h3>
        <div className="space-y-3">
          {answers.map((a) => (
            <div key={a.id} className="surface-subcard rounded-lg p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{a.question}</span>
                <label className="flex items-center gap-1.5 text-secondary">
                  <input
                    type="checkbox"
                    checked={a.verified}
                    onChange={(e) => {
                      const updated = { ...a, verified: e.target.checked };
                      setAnswers(answers.map((x) => (x.id === a.id ? updated : x)));
                      saveAnswer(updated);
                    }}
                  />
                  Verified
                </label>
              </div>
              <textarea
                rows={2}
                value={a.answer}
                onChange={(e) =>
                  setAnswers(answers.map((x) => (x.id === a.id ? { ...x, answer: e.target.value } : x)))
                }
                onBlur={(e) => saveAnswer({ ...a, answer: e.target.value })}
                className="input-field w-full rounded px-2.5 py-1.5"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Verified Achievement Bank */}
      <section className="surface-card rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-lg font-semibold">
            Verified Achievement Bank ({initialAchievements.length})
          </h3>
          <p className="text-xs text-secondary mt-1">
            Truthful resume bullets extracted from your verified achievements. Tailoring only selects from this bank.
          </p>
        </div>
        <div className="space-y-2.5">
          {initialAchievements.map((ach) => (
            <div key={ach.id} className="surface-subcard rounded-lg p-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{ach.title}</span>
                {ach.metricsVerified && (
                  <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] text-emerald-500">
                    Verified Metric
                  </span>
                )}
              </div>
              <div className="text-muted">
                {ach.project} · {ach.technologies}
              </div>
              <p className="text-secondary">{ach.resumeBullet}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-secondary">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field w-full rounded-lg px-3 py-2 text-sm"
      />
    </label>
  );
}
