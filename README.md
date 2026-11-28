# JobPilot AI — Personal Job Search & Application Command Center

A full-stack personal AI job-search assistant and application tracker built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma (SQLite)**, **Google Gemini API**, and **Gmail**.

Designed to prioritize **relevance, truthfulness, account safety, and transparency** over blind mass-applying.

---

## Key Features

- **Overview Dashboard (`/`)**
  - Real-time KPIs, **Match Score Distribution chart**, **Pipeline Conversion Funnel**, **Agent Scan Performance SVG chart**, recurring skill-gap insights, and pending follow-up reminders.
- **Jobs & Gemini Scoring (`/jobs`)**
  - Paste any job description (from LinkedIn, Naukri, or company portals) or ingest from ATS feeds.
  - Deterministic pre-filtering, URL canonicalization, deduplication, and suspicious-posting detection before LLM scoring.
  - Structured **0–100 Gemini match breakdown** (`Skills 35`, `Experience 20`, `Responsibilities 20`, `Role 10`, `Location 10`, `Compensation 5`) with skill gaps and explainability.
  - One-click **"Prepare Resume & Answers"** to draft tailored summaries, pick verified bullets, and flag unknown questions (`NEEDS USER INPUT`).
- **Applied & Status Tracker (`/tracker`)**
  - Dual **Kanban Board** and **Filterable Table** views across the full lifecycle (`Shortlisted` → `Application Prepared` → `Awaiting Approval` → `Applied` → `Assessment` → `Recruiter Screen` → `Interview` → `Offer`), **Gmail Status Sync** (auto-detects application confirmations, OAs, interviews, and rejections from your inbox), and a **Follow-Up Scheduler & Reminders** panel.
- **Tailored Resume Variants (`/resumes`)**
  - Manage role-specific resume variants (`Backend .NET`, `Full Stack .NET + React`, `Cloud / Backend`, `General SWE`), attach PDFs, and export clean ATS-friendly resumes via Print-to-PDF.
- **Master Candidate Profile (`/profile`)**
  - Single source of truth for personal info, availability & preferences, verified skills matrix, reusable Answer Library, and Verified Achievement Bank.
- **Automation, Run History & Watchlist (`/sources`)**
  - Daily cron scheduler, Pause/Resume automation toggle, policy level control (`Level 0`–`Level 3`), full run history logs, Greenhouse/Lever/Ashby API connectors, **robots.txt-aware Custom Careers Web Scraper**, **Public Tech Job Feeds** (Remotive & Arbeitnow), **Gmail Job-Alert IMAP Ingestion**, and Gmail digest trigger.
- **Daily Workflow Guide (`/guide`)**
  - Step-by-step daily job-search routine and feature map across all sections.
- **Password-Protected Access (`/login`)**
  - All dashboard pages and `/api/*` endpoints are protected via Next.js middleware and an HMAC-signed `HttpOnly` session cookie validated against `DASHBOARD_PASSWORD` in `.env`.
- **Multi-Theme & Dual Layout UI**
  - Switch live between **4 dark themes** (*Abyssal Cyan* default, *Titanium Slate*, *Cobalt Night*, *Carbon Gold*) and **2 UI layouts** (*Command Sidebar* & *Executive Topbar*).

---

## Architecture

```mermaid
flowchart LR
  A["Watchlist ATS Feeds / Manual JD"] --> B["Normalization & Deduplication"]
  B --> C["Deterministic Filters & Safety Checks"]
  C --> D["Gemini Structured Scoring (0-100)"]
  D --> E["Truthful Resume & Answer Prep"]
  E --> F["Kanban & Table Tracker (SQLite + Prisma)"]
  D --> G["Gmail Daily Digest"]
```

---

## Safety & Ethical Guardrails

- **No fabrication:** Resume tailoring only selects and adapts verified achievements and skills.
- **Prompt-injection defense:** External job descriptions are treated strictly as untrusted data.
- **No unsafe scraping or bypasses:** Never bypasses CAPTCHA, OTP, rate limits, or platform Terms of Service.
- **Human-in-the-loop:** Pauses for unknown questions or final approval before submission.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 + CSS custom property theming
- **Database:** SQLite + Prisma ORM (`prisma/schema.prisma`)
- **AI:** `@google/genai` (`gemini-flash-latest` structured JSON output)
- **Email:** Nodemailer (Gmail SMTP App Password)

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Fill in `GEMINI_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `DIGEST_RECIPIENT_EMAIL`, and `DASHBOARD_PASSWORD` inside `.env`.

3. **Initialize & seed the database**
   ```bash
   npx prisma db push
   npm run db:seed
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.
