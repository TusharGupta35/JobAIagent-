# Personal AI Job Search & Application Agent — Living Project Plan (v1.1)

> Updated from v1.0 to reflect a **Web Application + Dashboard** architecture powered by **Next.js + TypeScript**, **Gemini API**, and **Gmail** notifications.

---

## 1. Confirmed Architecture & Stack

- **Web App & Dashboard:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Database (Proposed):** SQLite + Prisma ORM for zero-setup local development (schema designed to migrate cleanly to PostgreSQL later)
- **AI Engine:** Google Gemini API (`@google/genai`) with structured JSON schema outputs for JD extraction, 0–100 scoring, explainability, and truthful resume tailoring
- **Notifications:** Gmail (daily digest, exceptional match alerts, pending approval reminders, follow-up nudges)
- **Scheduler:** Local cron / node-cron / Next.js trigger routes for daily 24h scans
- **Browser Automation (Later Phase):** Playwright only for permitted, user-approved workflows (never bypassing CAPTCHA, OTP, rate limits, or ToS)

---

## 2. Core Web Dashboard Modules

1. **Overview (`/`)**
   - Today's jobs discovered, deduplicated, shortlisted, and awaiting action
   - Quick-review queue for top 80+ matches and pending approvals
   - Trigger manual scan / view last scheduled run status
2. **Job Feed & Analysis (`/jobs`)**
   - Filter by match band (90+, 80–89, 70–79), source, location, work mode, status
   - Transparent score breakdown (Skills 35, Experience 20, Responsibilities 20, Role 10, Location 10, Compensation 5)
   - Matching vs. missing skills, evidence citations, suspicious-job flags, and one-click actions (Shortlist / Prepare / Skip)
3. **Application Tracker (`/tracker`)**
   - Lifecycle board & table: `Discovered -> Evaluated -> Shortlisted -> Prepared -> Awaiting Approval -> Applied -> Assessment -> Recruiter Screen -> Interview -> Offer / Rejected / Withdrawn`
   - Duplicate-application guardrails, submission confirmation notes, and follow-up reminders
4. **Master Candidate Profile (`/profile`)**
   - Personal & contact info, employment history, compensation rules, notice period
   - Technical skills matrix (proficiency, years, verified project evidence)
   - Verified Achievement Bank & Application Answer Library
   - Resume variants manager (Backend .NET, Full Stack .NET+React, Cloud/Backend, General SWE)
5. **Sources & Watchlist (`/sources`)**
   - Company career watchlist (Greenhouse, Lever, Ashby, custom career pages)
   - Target titles, search keyword groups, location tiers, and excluded companies
6. **Settings & Logs (`/settings`)**
   - Automation level (`Level 0` Discovery -> `Level 3` Approved Submission)
   - Daily scan time, application cap, Gmail digest settings, and audit logs

---

## 3. Revised Build Order (Iterative)

- **Milestone 1 — Web App Skeleton & Database Schema**
  - Initialize Next.js + TypeScript + Tailwind + Prisma (SQLite)
  - Define tables: `CandidateProfile`, `Skill`, `Achievement`, `AnswerLibrary`, `CompanyWatchlist`, `Job`, `JobMatch`, `ResumeVersion`, `Application`, `FollowUp`, `RunLog`
- **Milestone 2 — Phase 0: Profile & Configuration UI**
  - Seed initial profile from `.env` (`SEED_*` variables) with core skills (C#, .NET, ASP.NET Core, SQL, Oracle, PostgreSQL, AWS ECS, Docker, Redis, React, Next.js)
  - Interactive forms in `/profile` and `/sources` to confirm/edit real details, salary, notice period, resume variants, and watchlist
- **Milestone 3 — Phase 1: Job Discovery, Normalization & Deduplication**
  - Modular connectors starting with structured public ATS boards (Greenhouse, Lever, Ashby) + company career pages + permitted board feeds
  - Deterministic freshness, experience, location, employment-type, and suspicious-job filters
- **Milestone 4 — Phase 2: Gemini AI Matching & Scoring Engine**
  - Structured scoring (0–100) + mandatory gap analysis + human-readable explanation
- **Milestone 5 — Phase 6 (Early): Gmail Daily Digest**
  - Concise daily email digest summarizing top jobs, pending actions, and run health
- **Milestone 6 — Phase 3 & 5: Resume Intelligence, Answer Prep & Tracker**
  - Variant selection, truthful bullet selection/diff preview, answer drafting, and full Kanban/table tracking
- **Milestone 7 — Phase 4 & 8: Safe Form Assistance & Weekly Learning Loop**
  - ATS-specific adapters with mandatory pause on CAPTCHA/OTP/unknown fields, plus weekly analytics & search tuning

---

## 4. Non-Negotiable Guardrails

- Never invent or exaggerate skills, metrics, titles, or employment dates.
- Never submit unverified answers or apply twice to the same job.
- Never bypass CAPTCHA, OTP, rate limits, or site terms of service.
- Treat scraped/external JD text as untrusted data (prompt-injection resistant).
- Keep secrets in `.env` (never committed or logged).
