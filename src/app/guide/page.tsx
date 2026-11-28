import Link from "next/link";
import {
  Activity,
  Briefcase,
  CheckCircle2,
  FileText,
  Kanban,
  LayoutDashboard,
  Mail,
  UserCheck,
  ArrowRight,
  Clock,
} from "lucide-react";

export default function GuidePage() {
  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-2xl font-bold tracking-tight">Daily Workflow & App Guide</h2>
        <p className="text-sm text-secondary mt-1">
          Exactly what to do each day and where to find, apply, and track every job inside JobPilot AI.
        </p>
      </header>

      {/* Daily Routine */}
      <section className="surface-card rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" style={{ color: "var(--accent-text)" }} />
            <h3 className="text-base font-semibold">Your Daily 5-Minute Routine</h3>
          </div>
          <span className="accent-pill rounded-full px-3 py-0.5 text-xs font-medium">
            24h Discovery + Review
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <StepCard
            step="1"
            title="Discover New 24h Jobs"
            href="/sources"
            linkText="Open Automation"
            body="Your daily 8:00 AM scheduler scans enabled Watchlist boards (Greenhouse, Lever, Ashby, Custom), Public Tech Feeds, and your Gmail job alerts (LinkedIn / Naukri). You can also click 'Run Full Scan (24h)' anytime."
          />
          <StepCard
            step="2"
            title="Check Top Matches & Stats"
            href="/"
            linkText="Open Overview"
            body="Open Overview to see today's shortlisted count (70+), Match Score distribution, Conversion Funnel, recurring JD skill gaps, and any pending follow-up reminders."
          />
          <StepCard
            step="3"
            title="Review, Prep & Apply"
            href="/jobs"
            linkText="Open Jobs"
            body="Filter by 'Shortlisted 70+' or 'Strong 80+'. Click 'Prepare Resume & Answers' to get tailored bullets & screening answers, click 'Open Posting' to submit on the site, then click 'Mark Applied' (or 'Skip' low-fit roles)."
          />
          <StepCard
            step="4"
            title="Sync Confirmations & Replies"
            href="/tracker"
            linkText="Open Applied & Status"
            body="Click 'Sync Status from Gmail' in Applied & Status. It scans your inbox for application confirmations, coding assessments (HackerRank/Codility), recruiter screens, interviews, and rejections, and updates your board."
          />
          <StepCard
            step="5"
            title="Schedule Follow-Ups"
            href="/tracker"
            linkText="Manage Follow-Ups"
            body="Add follow-up reminders (e.g., 5 days after applying) at the bottom of Applied & Status. Pending reminders show up directly on your Overview dashboard."
          />
          <StepCard
            step="6"
            title="Weekly Profile & Resume Tuning"
            href="/resumes"
            linkText="Open Resumes"
            body="Attach your PDF resumes per variant ('Backend .NET', 'Full Stack', 'Cloud') in Resumes, and keep your skills, notice period, and target companies updated in Profile & Automation."
          />
        </div>
      </section>

      {/* Where Everything Lives */}
      <section className="surface-card rounded-xl p-6 space-y-4">
        <h3 className="text-base font-semibold">Where to Go for Each Task</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <FeatureRow
            icon={LayoutDashboard}
            name="Overview (/)"
            href="/"
            desc="Daily summary metrics, Match Score histogram, Application Funnel, Agent Scan chart, skill gaps, and due follow-ups."
          />
          <FeatureRow
            icon={Briefcase}
            name="Jobs (/jobs)"
            href="/jobs"
            desc="See discovered & scored jobs, paste any LinkedIn/Naukri JD manually, inspect 100-point breakdowns, prepare tailored answers, Mark Applied, or Skip."
          />
          <FeatureRow
            icon={Kanban}
            name="Applied & Status (/tracker)"
            href="/tracker"
            desc="Kanban & Table pipeline tracker, Sync Status from Gmail (confirmations, OAs, interviews), notes, and follow-up scheduler."
          />
          <FeatureRow
            icon={FileText}
            name="Resumes (/resumes)"
            href="/resumes"
            desc="Manage role-specific resume variants, attach PDF files, and export clean ATS-ready PDFs via Print."
          />
          <FeatureRow
            icon={UserCheck}
            name="Profile (/profile)"
            href="/profile"
            desc="Edit your contact info, notice period, target locations (Mumbai, Delhi NCR, Pune, Remote), skills matrix, Answer Library, and Achievement Bank."
          />
          <FeatureRow
            icon={Activity}
            name="Automation (/sources)"
            href="/sources"
            desc="Resume/Pause the 8:00 AM daily cron, trigger 24h scans, scrape any company careers URL, manage watchlist boards, and inspect run history."
          />
        </div>
      </section>

      {/* Setup Checklist */}
      <section className="surface-card rounded-xl p-6 space-y-3 text-sm">
        <div className="flex items-center gap-2 font-semibold">
          <Mail className="h-4 w-4" style={{ color: "var(--accent-text)" }} />
          Recommended Setup for Maximum Daily Jobs
        </div>
        <ul className="space-y-2 text-secondary text-xs sm:text-sm">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Resume Automation in /sources:</strong> Make sure the button in{" "}
              <Link href="/sources" className="underline" style={{ color: "var(--accent-text)" }}>
                Automation
              </Link>{" "}
              shows Active (not Paused) if you want the daily 8:00 AM cron to run automatically.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Enable Watchlist Boards:</strong> In{" "}
              <Link href="/sources" className="underline" style={{ color: "var(--accent-text)" }}>
                Automation
              </Link>
              , toggle on companies or add any company using Greenhouse / Lever / Ashby / Custom Careers URL.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Turn On LinkedIn & Naukri Daily Alerts:</strong> Set job alerts for Software Engineer / .NET / Backend in Mumbai, Delhi NCR, Pune, and Remote to send to your Gmail — JobPilot AI pulls them automatically every 24h.
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}

function StepCard({
  step,
  title,
  body,
  href,
  linkText,
}: {
  step: string;
  title: string;
  body: string;
  href: string;
  linkText: string;
}) {
  return (
    <div className="surface-subcard rounded-xl p-4 flex flex-col justify-between gap-3">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="accent-pill h-6 w-6 rounded-full inline-flex items-center justify-center text-xs font-bold">
            {step}
          </span>
          <h4 className="font-semibold text-sm">{title}</h4>
        </div>
        <p className="text-xs text-secondary leading-relaxed">{body}</p>
      </div>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
        style={{ color: "var(--accent-text)" }}
      >
        {linkText} <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function FeatureRow({
  icon: Icon,
  name,
  desc,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  name: string;
  desc: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="surface-subcard rounded-xl p-4 flex items-start gap-3 hover:opacity-90 transition-opacity"
    >
      <div className="accent-pill rounded-lg p-2 shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="font-semibold text-sm">{name}</div>
        <p className="text-xs text-secondary mt-0.5 leading-relaxed">{desc}</p>
      </div>
    </Link>
  );
}
