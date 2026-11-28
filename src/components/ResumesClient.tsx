"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Plus,
  Save,
  Star,
  Upload,
  Printer,
  Trash2,
  CheckCircle2,
} from "lucide-react";

export interface ResumeVariantItem {
  id: string;
  name: string;
  targetRole: string;
  summary: string;
  highlightedSkills: string;
  bulletsJson: string;
  filePath: string | null;
  isDefault: boolean;
  active: boolean;
  updatedAt: string;
}

interface CandidateHeader {
  fullName: string;
  email: string;
  phone: string;
  currentCity: string;
  linkedinUrl: string;
  githubUrl: string;
  currentEmployer: string;
  currentTitle: string;
}

function parseBullets(json: string): string[] {
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return [];
  }
}

export function ResumesClient({
  initialVariants,
  profile,
}: {
  initialVariants: ResumeVariantItem[];
  profile: CandidateHeader | null;
}) {
  const router = useRouter();
  const [variants, setVariants] = useState<ResumeVariantItem[]>(initialVariants);
  const [selectedId, setSelectedId] = useState<string>(initialVariants[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ name: "", targetRole: "" });

  const selected = variants.find((v) => v.id === selectedId) ?? variants[0] ?? null;

  const [draft, setDraft] = useState(() =>
    selected
      ? {
          name: selected.name,
          targetRole: selected.targetRole,
          summary: selected.summary,
          highlightedSkills: selected.highlightedSkills,
          bulletsText: parseBullets(selected.bulletsJson).join("\n"),
          active: selected.active,
          isDefault: selected.isDefault,
        }
      : null
  );

  function selectVariant(v: ResumeVariantItem) {
    setSelectedId(v.id);
    setSavedMsg(null);
    setDraft({
      name: v.name,
      targetRole: v.targetRole,
      summary: v.summary,
      highlightedSkills: v.highlightedSkills,
      bulletsText: parseBullets(v.bulletsJson).join("\n"),
      active: v.active,
      isDefault: v.isDefault,
    });
  }

  async function refreshList(pickId?: string) {
    const res = await fetch("/api/resumes").then((r) => r.json());
    const list = (res.variants ?? []) as ResumeVariantItem[];
    setVariants(list);
    const target = list.find((x) => x.id === (pickId ?? selectedId)) ?? list[0];
    if (target) selectVariant(target);
    router.refresh();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !draft) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const bullets = draft.bulletsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      await fetch("/api/resumes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          name: draft.name,
          targetRole: draft.targetRole,
          summary: draft.summary,
          highlightedSkills: draft.highlightedSkills,
          bullets,
          active: draft.active,
          isDefault: draft.isDefault,
        }),
      });
      await refreshList(selected.id);
      setSavedMsg("Resume variant saved.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newForm.name.trim() || !newForm.targetRole.trim()) return;
    const res = await fetch("/api/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newForm.name,
        targetRole: newForm.targetRole,
        summary: selected?.summary ?? "",
        highlightedSkills: selected?.highlightedSkills ?? "",
        bullets: selected ? parseBullets(selected.bulletsJson) : [],
      }),
    });
    const data = await res.json();
    setNewForm({ name: "", targetRole: "" });
    setShowNew(false);
    if (data.variant?.id) {
      await refreshList(data.variant.id);
    }
  }

  async function handleFileUpload(file: File) {
    if (!selected) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("variantId", selected.id);
    await fetch("/api/resumes/upload", { method: "POST", body: fd });
    await refreshList(selected.id);
    setSavedMsg(`Attached ${file.name} for automated submissions.`);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/resumes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshList();
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tailored Resume Variants</h2>
          <p className="text-sm text-secondary mt-1">
            Manage role-specific resumes that Gemini and your application pipeline choose from automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-theme surface-card px-3.5 py-2 text-xs font-medium text-secondary hover:opacity-90"
          >
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="accent-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium"
          >
            <Plus className="h-4 w-4" /> New Variant
          </button>
        </div>
      </div>

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="no-print surface-card rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm"
        >
          <input
            required
            placeholder="Variant Name (e.g. Product Backend)"
            value={newForm.name}
            onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <input
            required
            placeholder="Target Role (e.g. Senior Backend Engineer)"
            value={newForm.targetRole}
            onChange={(e) => setNewForm({ ...newForm, targetRole: e.target.value })}
            className="input-field rounded-lg px-3 py-2"
          />
          <button type="submit" className="accent-btn rounded-lg px-4 py-2 font-medium">
            Create Variant
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Variant Selector */}
        <div className="no-print lg:col-span-4 space-y-2.5">
          {variants.map((v) => {
            const isSelected = v.id === selected?.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => selectVariant(v)}
                className={`w-full text-left rounded-xl p-4 transition-all border ${
                  isSelected ? "accent-pill" : "surface-card border-theme"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm flex items-center gap-1.5">
                    <FileText className="h-4 w-4 shrink-0" />
                    {v.name}
                  </span>
                  {v.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold accent-pill">
                      <Star className="h-2.5 w-2.5" /> Default
                    </span>
                  )}
                </div>
                <div className="text-xs text-secondary mt-1 truncate">{v.targetRole}</div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                  <span>{v.active ? "Enabled for AI" : "Paused"}</span>
                  <span>{v.filePath ? "PDF attached" : "Web template"}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Editor & ATS Preview */}
        {selected && draft && (
          <div className="lg:col-span-8 space-y-6">
            <form onSubmit={handleSave} className="no-print surface-card rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-base">Edit Variant: {selected.name}</h3>
                <div className="flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.active}
                      onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                    />
                    Active for automation
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isDefault}
                      onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
                    />
                    Default variant
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <label className="block space-y-1">
                  <span className="text-xs text-secondary">Variant Name</span>
                  <input
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="input-field w-full rounded-lg px-3 py-2"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-secondary">Target Role</span>
                  <input
                    value={draft.targetRole}
                    onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
                    className="input-field w-full rounded-lg px-3 py-2"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-sm">
                <span className="text-xs text-secondary">Tailored Summary</span>
                <textarea
                  rows={3}
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2"
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="text-xs text-secondary">Highlighted Skills (comma-separated)</span>
                <input
                  value={draft.highlightedSkills}
                  onChange={(e) => setDraft({ ...draft, highlightedSkills: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2"
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="text-xs text-secondary">
                  Selected Experience Bullets (one bullet per line — truthful verified points)
                </span>
                <textarea
                  rows={6}
                  value={draft.bulletsText}
                  onChange={(e) => setDraft({ ...draft, bulletsText: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2 text-xs leading-relaxed"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-theme">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-theme surface-subcard px-3 py-1.5 text-xs font-medium cursor-pointer hover:opacity-90">
                    <Upload className="h-3.5 w-3.5" />
                    Attach PDF File
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f);
                      }}
                    />
                  </label>
                  {selected.filePath && (
                    <span className="text-[11px] text-muted truncate max-w-[200px]">
                      {selected.filePath}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {!selected.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDelete(selected.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-theme px-3 py-1.5 text-xs text-rose-400 hover:opacity-90"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="accent-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving..." : "Save Resume Variant"}
                  </button>
                </div>
              </div>

              {savedMsg && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> {savedMsg}
                </div>
              )}
            </form>

            {/* Clean ATS Resume Preview (Printable) */}
            <div className="rounded-xl border border-slate-300 bg-white text-slate-900 p-8 shadow-sm space-y-4">
              <div className="border-b border-slate-300 pb-3 text-center">
                <h3 className="text-xl font-bold tracking-wide uppercase">
                  {profile?.fullName || "Candidate Name"}
                </h3>
                <div className="text-xs font-medium text-slate-700 mt-0.5">
                  {draft.targetRole}
                </div>
                <div className="text-[11px] text-slate-600 mt-1">
                  {profile?.currentCity || "Mumbai"}, India · {profile?.phone} · {profile?.email}
                </div>
                <div className="text-[11px] text-blue-700 mt-0.5">
                  {profile?.linkedinUrl} {profile?.githubUrl ? `· ${profile.githubUrl}` : ""}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-1">
                  Professional Summary
                </h4>
                <p className="text-xs leading-relaxed text-slate-800 mt-1.5">{draft.summary}</p>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-1">
                  Core Skills
                </h4>
                <p className="text-xs leading-relaxed text-slate-800 mt-1.5">
                  {draft.highlightedSkills}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Experience — {profile?.currentEmployer || "Current Employer"}
                  </h4>
                  <span className="text-[11px] text-slate-600">Current Role</span>
                </div>
                <div className="text-xs italic text-slate-700 mt-1">
                  {profile?.currentTitle || "Software Engineer"}
                </div>
                <ul className="mt-1.5 space-y-1 list-disc list-inside text-xs leading-relaxed text-slate-800">
                  {draft.bulletsText
                    .split("\n")
                    .map((b) => b.trim())
                    .filter(Boolean)
                    .map((bullet, i) => (
                      <li key={i}>{bullet}</li>
                    ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
