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
  Download,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Eye,
} from "lucide-react";

export interface ResumeVariantItem {
  id: string;
  name: string;
  targetRole: string;
  summary: string;
  highlightedSkills: string;
  bulletsJson: string;
  experienceMeta: string;
  education: string;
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

function buildDraft(v: ResumeVariantItem) {
  return {
    name: v.name,
    targetRole: v.targetRole,
    summary: v.summary,
    highlightedSkills: v.highlightedSkills,
    experienceMeta: v.experienceMeta,
    education: v.education,
    bullets: parseBullets(v.bulletsJson),
    active: v.active,
    isDefault: v.isDefault,
  };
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
  const [previewTab, setPreviewTab] = useState<"pdf" | "ats">(
    initialVariants[0]?.filePath ? "pdf" : "ats"
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [autoExtract, setAutoExtract] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ name: "", targetRole: "" });
  const [pdfNonce, setPdfNonce] = useState(1);

  const selected = variants.find((v) => v.id === selectedId) ?? variants[0] ?? null;
  const [draft, setDraft] = useState(() => (selected ? buildDraft(selected) : null));

  function selectVariant(v: ResumeVariantItem) {
    setSelectedId(v.id);
    setStatusMsg(null);
    setDraft(buildDraft(v));
    setPreviewTab(v.filePath ? "pdf" : "ats");
  }

  async function refreshList(pickId?: string) {
    const res = await fetch("/api/resumes").then((r) => r.json());
    const list = (res.variants ?? []) as ResumeVariantItem[];
    setVariants(list);
    const target = list.find((x) => x.id === (pickId ?? selectedId)) ?? list[0];
    if (target) {
      setSelectedId(target.id);
      setDraft(buildDraft(target));
      setPreviewTab(target.filePath ? "pdf" : "ats");
    }
    router.refresh();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !draft) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const cleanedBullets = draft.bullets.map((b) => b.trim()).filter(Boolean);
      const res = await fetch("/api/resumes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          name: draft.name,
          targetRole: draft.targetRole,
          summary: draft.summary,
          highlightedSkills: draft.highlightedSkills,
          experienceMeta: draft.experienceMeta,
          education: draft.education,
          bullets: cleanedBullets,
          active: draft.active,
          isDefault: draft.isDefault,
        }),
      });
      if (!res.ok) {
        setStatusMsg("Failed to save variant.");
        return;
      }
      await refreshList(selected.id);
      setStatusMsg("Resume variant saved.");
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
        experienceMeta: selected?.experienceMeta ?? "",
        education: selected?.education ?? "",
        bullets: selected ? parseBullets(selected.bulletsJson) : [],
      }),
    });
    const data = await res.json();
    setNewForm({ name: "", targetRole: "" });
    setShowNew(false);
    if (data.variant?.id) {
      await refreshList(data.variant.id);
      setStatusMsg(`Created "${data.variant.name}".`);
    }
  }

  async function handlePdfUpload(file: File, targetVariantId: string) {
    setUploading(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("variantId", targetVariantId);
      fd.append("extract", autoExtract ? "true" : "false");

      const res = await fetch("/api/resumes/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMsg(`Upload failed: ${data.error || `HTTP ${res.status}`}`);
        return;
      }

      setPdfNonce((n) => n + 1);
      await refreshList(data.variant?.id || targetVariantId);
      setPreviewTab("pdf");
      setStatusMsg(
        data.extracted
          ? `Uploaded "${file.name}" and extracted sections using Gemini!`
          : `Uploaded "${file.name}".`
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/resumes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshList();
    setStatusMsg("Resume variant deleted.");
  }

  function updateBullet(index: number, value: string) {
    if (!draft) return;
    const next = [...draft.bullets];
    next[index] = value;
    setDraft({ ...draft, bullets: next });
  }

  function moveBullet(index: number, dir: -1 | 1) {
    if (!draft) return;
    const target = index + dir;
    if (target < 0 || target >= draft.bullets.length) return;
    const next = [...draft.bullets];
    [next[index], next[target]] = [next[target], next[index]];
    setDraft({ ...draft, bullets: next });
  }

  function removeBullet(index: number) {
    if (!draft) return;
    setDraft({ ...draft, bullets: draft.bullets.filter((_, i) => i !== index) });
  }

  function addBullet() {
    if (!draft) return;
    setDraft({ ...draft, bullets: [...draft.bullets, ""] });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Resume Studio</h2>
          <p className="text-sm text-secondary mt-1">
            Upload your PDF resumes, auto-extract content with Gemini, edit cleanly, and preview side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="accent-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer">
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading & Extracting..." : "Upload New Resume PDF"}
            <input
              type="file"
              accept=".pdf,application/pdf"
              disabled={uploading}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handlePdfUpload(f, "NEW");
                e.target.value = "";
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="surface-card inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-secondary hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Blank Variant
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="no-print accent-pill rounded-xl px-4 py-2.5 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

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

      {/* Horizontal Variant Switcher */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {variants.map((v) => {
          const isSelected = v.id === selected?.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => selectVariant(v)}
              className={`text-left rounded-xl p-3.5 transition-all border ${
                isSelected ? "accent-pill" : "surface-card border-theme hover:opacity-90"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm flex items-center gap-1.5 truncate">
                  <FileText className="h-4 w-4 shrink-0" />
                  <span className="truncate">{v.name}</span>
                </span>
                {v.isDefault && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold accent-pill shrink-0">
                    <Star className="h-2.5 w-2.5" /> Default
                  </span>
                )}
              </div>
              <div className="text-xs text-secondary mt-1 truncate">{v.targetRole}</div>
              <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                <span>{v.active ? "AI Enabled" : "Paused"}</span>
                <span className={v.filePath ? "text-emerald-500 font-medium" : ""}>
                  {v.filePath ? "PDF Uploaded" : "Template Only"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 50/50 Split Studio Workspace */}
      {selected && draft && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Pane: Structured Editor */}
          <form
            onSubmit={handleSave}
            className="no-print xl:col-span-5 surface-card rounded-xl p-5 space-y-5"
          >
            {/* PDF Upload / Replace Bar */}
            <div className="surface-subcard rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Upload className="h-3.5 w-3.5" style={{ color: "var(--accent-text)" }} />
                    PDF File for This Variant
                  </div>
                  <div className="text-[11px] text-muted mt-0.5 truncate max-w-[260px]">
                    {selected.filePath
                      ? selected.filePath.split("/").pop()?.replace(/^[^_]+_/, "")
                      : "No PDF uploaded yet"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selected.filePath && (
                    <a
                      href={`/api/resumes/file?id=${encodeURIComponent(selected.id)}&download=1`}
                      className="surface-card rounded-lg px-2.5 py-1.5 text-xs font-medium text-secondary inline-flex items-center gap-1 hover:opacity-90"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  )}
                  <label className="accent-pill rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    {uploading
                      ? "Processing..."
                      : selected.filePath
                        ? "Replace PDF"
                        : "Upload PDF"}
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      disabled={uploading}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handlePdfUpload(f, selected.id);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[11px] text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoExtract}
                  onChange={(e) => setAutoExtract(e.target.checked)}
                />
                Auto-extract summary, skills & bullets from uploaded PDF with Gemini
              </label>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="block space-y-1">
                <span className="text-secondary">Variant Name</span>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2 text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-secondary">Target Role Headline</span>
                <input
                  value={draft.targetRole}
                  onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                />
                Enabled for AI matching
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isDefault}
                  onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
                />
                Set as Default Variant
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-secondary">Professional Summary</span>
              <textarea
                rows={3}
                value={draft.summary}
                onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                className="input-field w-full rounded-lg px-3 py-2 text-xs leading-relaxed"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="text-secondary">Technical Skills (comma-separated)</span>
              <textarea
                rows={2}
                value={draft.highlightedSkills}
                onChange={(e) => setDraft({ ...draft, highlightedSkills: e.target.value })}
                className="input-field w-full rounded-lg px-3 py-2 text-xs leading-relaxed"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 text-xs">
              <label className="block space-y-1">
                <span className="text-secondary">Experience Header (Company | City | Dates)</span>
                <input
                  placeholder="Company Name | Mumbai, India | June 2023 – Present"
                  value={draft.experienceMeta}
                  onChange={(e) => setDraft({ ...draft, experienceMeta: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-secondary">Education</span>
                <input
                  placeholder="B.Tech in Computer Science and Engineering — University (2019–2023)"
                  value={draft.education}
                  onChange={(e) => setDraft({ ...draft, education: e.target.value })}
                  className="input-field w-full rounded-lg px-3 py-2 text-xs"
                />
              </label>
            </div>

            {/* Individual Experience Bullets */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">
                  Experience Bullets ({draft.bullets.length})
                </span>
                <button
                  type="button"
                  onClick={addBullet}
                  className="accent-pill rounded-md px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Bullet
                </button>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {draft.bullets.map((b, idx) => (
                  <div key={idx} className="surface-subcard rounded-lg p-2 flex items-start gap-2">
                    <textarea
                      rows={2}
                      value={b}
                      onChange={(e) => updateBullet(idx, e.target.value)}
                      className="input-field flex-1 rounded px-2.5 py-1.5 text-xs leading-relaxed"
                    />
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveBullet(idx, -1)}
                        className="surface-card rounded p-1 text-muted hover:opacity-80"
                        title="Move up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBullet(idx, 1)}
                        className="surface-card rounded p-1 text-muted hover:opacity-80"
                        title="Move down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBullet(idx)}
                        className="surface-card rounded p-1 text-muted hover:text-rose-500"
                        title="Remove bullet"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Save / Delete Footer */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-theme">
              {!selected.isDefault ? (
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-theme px-3 py-2 text-xs text-rose-500 hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Variant
                </button>
              ) : (
                <span className="text-[11px] text-muted">Default variant</span>
              )}

              <button
                type="submit"
                disabled={saving}
                className="accent-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>

          {/* Right Pane: Dual Preview Studio */}
          <div className="xl:col-span-7 space-y-3">
            {/* Viewer Switcher */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div className="surface-card rounded-lg p-1 inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewTab("pdf")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                    previewTab === "pdf" ? "accent-pill" : "text-secondary"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" /> Uploaded PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("ats")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                    previewTab === "ats" ? "accent-pill" : "text-secondary"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" /> Clean ATS Sheet
                </button>
              </div>

              {previewTab === "ats" ? (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="surface-card inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-secondary hover:opacity-90"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / Save Edited PDF
                </button>
              ) : (
                selected.filePath && (
                  <a
                    href={`/api/resumes/file?id=${encodeURIComponent(selected.id)}&download=1`}
                    className="surface-card inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-secondary hover:opacity-90"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Original PDF
                  </a>
                )
              )}
            </div>

            {previewTab === "pdf" ? (
              selected.filePath ? (
                <div className="surface-card rounded-xl overflow-hidden">
                  <iframe
                    key={`${selected.id}-${pdfNonce}`}
                    src={`/api/resumes/file?id=${encodeURIComponent(selected.id)}&v=${pdfNonce}`}
                    title={`${selected.name} PDF`}
                    className="w-full h-[840px] bg-white"
                  />
                </div>
              ) : (
                <div className="surface-card rounded-xl p-12 text-center space-y-4">
                  <div className="accent-pill h-12 w-12 rounded-xl mx-auto flex items-center justify-center">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">No PDF uploaded for &ldquo;{selected.name}&rdquo;</h4>
                    <p className="text-xs text-secondary mt-1 max-w-md mx-auto">
                      Upload your real PDF resume to view it here and auto-extract all sections into the editor, or switch to the <strong>Clean ATS Sheet</strong> tab.
                    </p>
                  </div>
                  <label className="accent-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer">
                    <Upload className="h-4 w-4" />
                    {uploading ? "Uploading..." : "Upload PDF for This Variant"}
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      disabled={uploading}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handlePdfUpload(f, selected.id);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              )
            ) : (
              /* Clean Classic Single-Page ATS Sheet */
              <div className="rounded-xl border border-slate-300 bg-white text-slate-900 px-10 py-9 shadow-lg space-y-5 font-serif">
                <div className="text-center border-b-2 border-slate-800 pb-3">
                  <h3 className="text-2xl font-bold tracking-wide uppercase text-slate-950">
                    {profile?.fullName || "Candidate Name"}
                  </h3>
                  <div className="text-xs font-sans font-semibold text-slate-700 mt-1">
                    {draft.targetRole}
                  </div>
                  <div className="text-[11px] font-sans text-slate-600 mt-1">
                    {[
                      profile?.currentCity ? `${profile.currentCity}, India` : "",
                      profile?.phone,
                      profile?.email,
                    ]
                      .filter(Boolean)
                      .join("  |  ")}
                  </div>
                  {(profile?.linkedinUrl || profile?.githubUrl) && (
                    <div className="text-[11px] font-sans text-blue-800 mt-0.5">
                      {[profile?.linkedinUrl, profile?.githubUrl].filter(Boolean).join("  ·  ")}
                    </div>
                  )}
                </div>

                {draft.summary && (
                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 text-slate-900">
                      Professional Summary
                    </h4>
                    <p className="text-[12px] font-sans leading-relaxed text-slate-800 mt-1.5">
                      {draft.summary}
                    </p>
                  </section>
                )}

                {draft.highlightedSkills && (
                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 text-slate-900">
                      Technical Skills
                    </h4>
                    <p className="text-[12px] font-sans leading-relaxed text-slate-800 mt-1.5">
                      {draft.highlightedSkills}
                    </p>
                  </section>
                )}

                <section>
                  <h4 className="text-xs font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 text-slate-900">
                    Professional Experience
                  </h4>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mt-2">
                    <div className="text-[13px] font-bold text-slate-900">
                      {draft.experienceMeta ||
                        `${profile?.currentEmployer || "Current Employer"} | ${
                          profile?.currentCity || "India"
                        }`}
                    </div>
                  </div>
                  <div className="text-[12px] italic text-slate-700">
                    {profile?.currentTitle || "Software Engineer"}
                  </div>
                  <ul className="mt-2 space-y-1.5 list-disc pl-5 text-[12px] font-sans leading-relaxed text-slate-800">
                    {draft.bullets
                      .map((b) => b.trim())
                      .filter(Boolean)
                      .map((bullet, i) => (
                        <li key={i}>{bullet}</li>
                      ))}
                  </ul>
                </section>

                {draft.education && (
                  <section>
                    <h4 className="text-xs font-bold uppercase tracking-wider border-b border-slate-400 pb-0.5 text-slate-900">
                      Education
                    </h4>
                    <p className="text-[12px] font-sans text-slate-800 mt-1.5">{draft.education}</p>
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
