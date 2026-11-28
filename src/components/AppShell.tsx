"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  Kanban,
  UserCheck,
  FileText,
  Activity,
  Palette,
  PanelLeft,
  PanelTop,
  LogOut,
  BookOpen,
} from "lucide-react";
import { THEMES, ThemeId, useTheme } from "./ThemeProvider";
import { RouteLoadingView } from "./RouteLoadingView";

const navItems = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/tracker", label: "Applied & Status", icon: Kanban },
  { href: "/resumes", label: "Resumes", icon: FileText },
  { href: "/profile", label: "Profile", icon: UserCheck },
  { href: "/sources", label: "Automation", icon: Activity },
  { href: "/guide", label: "Daily Guide", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, layout, setLayout } = useTheme();
  const [candidate, setCandidate] = useState({
    name: "Candidate",
    title: "Software Engineer",
  });
  const [navigatingLabel, setNavigatingLabel] = useState<string | null>(null);

  useEffect(() => {
    setNavigatingLabel(null);
    if (pathname === "/login") return;
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.profile) {
          setCandidate({
            name: data.profile.fullName || "Candidate",
            title: data.profile.currentTitle || "Software Engineer",
          });
        }
      })
      .catch(() => {});
  }, [pathname]);

  function startNav(href: string, label: string) {
    if (href !== pathname) {
      setNavigatingLabel(`Loading ${label}...`);
    }
  }

  if (pathname === "/login") {
    return <>{children}</>;
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (layout === "topbar") {
    return (
      <div className="min-h-screen flex flex-col">
        {navigatingLabel && (
          <div className="fixed top-0 left-0 right-0 z-50 h-1 overflow-hidden bg-transparent">
            <div
              className="h-full w-2/3 animate-pulse rounded-r-full"
              style={{ backgroundColor: "var(--accent)" }}
            />
          </div>
        )}
        <header className="no-print sticky top-0 z-30 border-b surface-shell backdrop-blur-md">
          <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                onClick={() => startNav("/", "Overview")}
                className="flex items-center gap-2.5"
              >
                <img
                  src="/avatar.jpg"
                  alt={candidate.name}
                  className="h-9 w-9 rounded-full object-cover border-2"
                  style={{ borderColor: "var(--accent)" }}
                />
                <span className="font-bold tracking-tight text-sm sm:text-base">
                  JobPilot AI
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => startNav(item.href, item.label)}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        active ? "accent-pill" : "text-secondary hover:opacity-90"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <ThemeSwitcherBar
                theme={theme}
                setTheme={setTheme}
                layout={layout}
                setLayout={setLayout}
                compact
              />
              <button
                type="button"
                onClick={handleLogout}
                title="Lock Dashboard"
                className="rounded-lg border border-theme surface-subcard px-2.5 py-1.5 text-xs font-medium flex items-center gap-1 text-secondary hover:opacity-80"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            </div>
          </div>

          {/* Mobile quick nav */}
          <div className="md:hidden flex overflow-x-auto gap-1 px-4 pb-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => startNav(item.href, item.label)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                    active ? "accent-pill" : "text-secondary"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1800px] mx-auto p-6 sm:p-8 lg:px-10">
          {navigatingLabel ? <RouteLoadingView label={navigatingLabel} /> : children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {navigatingLabel && (
        <div className="fixed top-0 left-0 right-0 z-50 h-1 overflow-hidden bg-transparent">
          <div
            className="h-full w-2/3 animate-pulse rounded-r-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
        </div>
      )}
      <aside className="no-print w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r surface-shell p-4 flex flex-col justify-between md:sticky md:top-0 md:h-screen md:overflow-y-auto">
        <div>
          <div className="mb-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                style={{ background: "var(--accent)" }}
              >
                JH
              </span>
              <div>
                <h1 className="text-base font-bold leading-tight">JobPilot AI</h1>
                <p className="text-[11px] text-muted">Gemini · Gmail · Tracker</p>
              </div>
            </div>

            <Link
              href="/profile"
              onClick={() => startNav("/profile", "Profile")}
              className="surface-subcard flex flex-col items-center text-center gap-2 rounded-xl p-3 hover:opacity-90 transition-opacity"
            >
              <img
                src="/avatar.jpg"
                alt={candidate.name}
                className="h-20 w-20 rounded-full object-cover shrink-0 border-2 shadow-md"
                style={{ borderColor: "var(--accent)" }}
              />
              <div className="min-w-0 w-full">
                <div className="text-sm font-semibold truncate">{candidate.name}</div>
                <div className="text-[11px] text-secondary truncate">{candidate.title}</div>
              </div>
            </Link>
          </div>

          <nav className="flex md:flex-col overflow-x-auto md:overflow-visible gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => startNav(item.href, item.label)}
                  className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active ? "accent-pill" : "text-secondary hover:opacity-90"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block space-y-2.5 mt-4">
          <ThemeSwitcherBar
            theme={theme}
            setTheme={setTheme}
            layout={layout}
            setLayout={setLayout}
          />
          <div className="surface-subcard rounded-lg p-3 text-[11px] text-secondary space-y-2">
            <div>
              <div className="font-semibold" style={{ color: "var(--text-primary)" }}>
                Safety Guardrails
              </div>
              <ul className="mt-1 space-y-0.5 list-disc list-inside text-muted">
                <li>Truthful resume data only</li>
                <li>Zero duplicate applies</li>
                <li>Approval before submit</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-md border border-theme py-1.5 text-xs font-medium flex items-center justify-center gap-1.5 text-secondary hover:opacity-80"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock Dashboard
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full p-6 sm:p-8 lg:px-10">
        <div className="w-full max-w-[1800px] mx-auto">
          {navigatingLabel ? <RouteLoadingView label={navigatingLabel} /> : children}
        </div>
      </main>
    </div>
  );
}

function ThemeSwitcherBar({
  theme,
  setTheme,
  layout,
  setLayout,
  compact = false,
}: {
  theme: string;
  setTheme: (id: ThemeId) => void;
  layout: string;
  setLayout: (l: "sidebar" | "topbar") => void;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-theme p-1 surface-subcard">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.label}
              onClick={() => setTheme(t.id)}
              className={`h-5 w-5 rounded-full border transition-transform ${
                theme === t.id ? "scale-110 ring-2 ring-offset-1" : "opacity-75 hover:opacity-100"
              }`}
              style={{ backgroundColor: t.swatch, borderColor: "var(--border-strong)" }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setLayout(layout === "sidebar" ? "topbar" : "sidebar")}
          title="Switch UI layout (Sidebar / Topbar)"
          className="rounded-lg border border-theme surface-subcard px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 text-secondary"
        >
          {layout === "sidebar" ? <PanelTop className="h-3.5 w-3.5" /> : <PanelLeft className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{layout === "sidebar" ? "Topbar UI" : "Sidebar UI"}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="surface-subcard rounded-xl p-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between font-semibold">
        <span className="flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5" /> UI Theme & Layout
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium border text-left ${
              theme === t.id ? "accent-pill" : "border-theme text-secondary"
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: t.swatch }}
            />
            <span className="truncate">{t.label.split(" ")[0]}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-theme">
        <button
          type="button"
          onClick={() => setLayout("sidebar")}
          className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium border ${
            layout === "sidebar" ? "accent-pill" : "border-theme text-secondary"
          }`}
        >
          <PanelLeft className="h-3 w-3" /> Sidebar
        </button>
        <button
          type="button"
          onClick={() => setLayout("topbar")}
          className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium border ${
            layout === "topbar" ? "accent-pill" : "border-theme text-secondary"
          }`}
        >
          <PanelTop className="h-3 w-3" /> Topbar
        </button>
      </div>
    </div>
  );
}
