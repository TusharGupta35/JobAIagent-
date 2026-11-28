import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function envList(key: string, fallback: string[]): string[] {
  const raw = process.env[key];
  if (!raw) return fallback;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function main() {
  const fullName = process.env.SEED_FULL_NAME || "Candidate Profile";
  const email = process.env.SEED_EMAIL || "candidate@example.com";
  const phone = process.env.SEED_PHONE || "+91-0000000000";
  const currentCity = process.env.SEED_CITY || "Mumbai";
  const currentCountry = process.env.SEED_COUNTRY || "India";
  const linkedinUrl = process.env.SEED_LINKEDIN_URL || "";
  const githubUrl = process.env.SEED_GITHUB_URL || "";
  const currentEmployer = process.env.SEED_EMPLOYER || "Current Employer";
  const currentTitle = process.env.SEED_TITLE || "Software Engineer";
  const totalExperienceYears = Number(process.env.SEED_EXPERIENCE_YEARS || 3.0);
  const noticePeriodDays = Number(process.env.SEED_NOTICE_DAYS || 60);
  const joiningDate = process.env.SEED_JOINING_DATE || "June 2023";
  const education =
    process.env.SEED_EDUCATION || "B.Tech in Computer Science and Engineering";
  const excludedCompanies = envList("SEED_EXCLUDED_COMPANIES", [currentEmployer]);
  const digestEmail = process.env.SEED_DIGEST_EMAIL || email;
  const isEnvConfigured = Boolean(process.env.SEED_FULL_NAME);

  const existingProfile = await prisma.candidateProfile.findUnique({
    where: { id: "default" },
  });

  const profileData = {
    fullName,
    email,
    phone,
    currentCity,
    currentCountry,
    linkedinUrl,
    githubUrl,
    portfolioUrl: "",
    currentEmployer,
    currentTitle,
    totalExperienceYears,
    noticePeriodDays,
    availabilityNote: `Joined ${joiningDate}. Official notice: ${noticePeriodDays} days.`,
    currentFixedCtc: "Confidential",
    currentVariableCtc: "Confidential",
    targetTotalCtc: "Confidential",
    minAcceptableCtc: "Confidential",
    ctcConfidential: true,
    preferredTitlesJson: JSON.stringify([
      "Senior Software Engineer",
      "Software Engineer",
      "Backend Software Engineer",
      "Backend Developer",
      ".NET Developer",
      "C# Developer",
      "ASP.NET Core Developer",
      "Full Stack Developer",
    ]),
    preferredLocationsJson: JSON.stringify([
      "Mumbai",
      "Thane",
      "Pune",
      "Delhi",
      "Delhi NCR",
      "Gurugram",
      "Noida",
      "Remote (India)",
    ]),
    remotePreference: "any",
    relocationWilling: true,
    excludedCompaniesJson: JSON.stringify(excludedCompanies),
    dailyApplicationCap: 10,
    automationLevel: 1,
    digestEmail,
    digestEnabled: true,
    isConfirmedByUser: isEnvConfigured,
  };

  if (!existingProfile) {
    await prisma.candidateProfile.create({
      data: { id: "default", ...profileData },
    });
  } else if (!existingProfile.isConfirmedByUser) {
    await prisma.candidateProfile.update({
      where: { id: "default" },
      data: profileData,
    });
  }

  const skills = [
    { name: "C#", category: "BACKEND", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Enterprise Backend Services", experienceType: "professional" },
    { name: ".NET Core / .NET 10", category: "BACKEND", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Legacy .NET Framework to .NET Core / .NET 10 migration", experienceType: "professional" },
    { name: "ASP.NET Core Web API", category: "BACKEND", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Production RESTful Web APIs", experienceType: "professional" },
    { name: "ASP.NET Core MVC", category: "BACKEND", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Enterprise Web Portals", experienceType: "professional" },
    { name: "REST APIs", category: "BACKEND", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Web & mobile client APIs", experienceType: "professional" },
    { name: "Entity Framework Core & LINQ", category: "BACKEND", proficiency: "Advanced", years: 3, evidenceProject: "Data-access layer modernization", experienceType: "professional" },
    { name: "JWT / OAuth 2.0 Authentication", category: "BACKEND", proficiency: "Intermediate", years: 2.5, evidenceProject: "Internal RBAC & JWT auth", experienceType: "professional" },
    { name: "Middleware & Clean Architecture", category: "BACKEND", proficiency: "Intermediate", years: 2.5, evidenceProject: ".NET Core service refactoring", experienceType: "professional" },
    { name: "Oracle Database & PL/SQL", category: "DATABASES", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Stored procedure tuning (~30% faster)", experienceType: "professional" },
    { name: "SQL & Query Optimization", category: "DATABASES", proficiency: "Advanced", years: totalExperienceYears, evidenceProject: "Indexing, transactions & query tuning", experienceType: "professional" },
    { name: "PostgreSQL", category: "DATABASES", proficiency: "Intermediate", years: 2, evidenceProject: "Backend services & projects", experienceType: "professional" },
    { name: "Redis", category: "DATABASES", proficiency: "Intermediate", years: 2.5, evidenceProject: "High-traffic API caching & sessions (~40% faster response)", experienceType: "professional" },
    { name: "AWS ECS & EC2", category: "CLOUD_DEVOPS", proficiency: "Intermediate", years: 2, evidenceProject: "Migrated deployments from EC2 to containerized ECS", experienceType: "professional" },
    { name: "Docker", category: "CLOUD_DEVOPS", proficiency: "Intermediate", years: 2, evidenceProject: "Containerized .NET services across environments", experienceType: "professional" },
    { name: "AWS Secrets Manager", category: "CLOUD_DEVOPS", proficiency: "Intermediate", years: 2, evidenceProject: "Centralized credentials & removed hard-coded secrets", experienceType: "professional" },
    { name: "CI/CD & Azure DevOps", category: "CLOUD_DEVOPS", proficiency: "Intermediate", years: 2.5, evidenceProject: "Automated releases, IIS & Git", experienceType: "professional" },
    { name: "React.js", category: "FRONTEND", proficiency: "Intermediate", years: 1.5, evidenceProject: "Full-stack UI & API integration", experienceType: "professional" },
    { name: "Next.js", category: "FRONTEND", proficiency: "Intermediate", years: 1.5, evidenceProject: "Full-stack web delivery", experienceType: "professional" },
    { name: "TypeScript & JavaScript (ES6+)", category: "FRONTEND", proficiency: "Intermediate", years: 2, evidenceProject: "Frontend & full-stack apps", experienceType: "professional" },
    { name: "Razor Views / jQuery / Bootstrap", category: "FRONTEND", proficiency: "Advanced", years: 3, evidenceProject: "Enterprise portal UI", experienceType: "professional" },
  ];

  for (const skill of skills) {
    await prisma.skill.upsert({
      where: { name: skill.name },
      update: {},
      create: skill,
    });
  }

  const achievements = [
    {
      title: "Legacy .NET Framework to .NET Core / .NET 10 Migration",
      project: "Enterprise Core Systems",
      role: currentTitle,
      technologies: "C#, .NET Core, .NET 10, ASP.NET Core",
      resumeBullet:
        "Migrated legacy .NET Framework applications and APIs to .NET Core / .NET 10, re-architecting controllers, configuration and data-access layers to improve maintainability and scalability.",
      interviewNotes: "Focus on controller/config/DAL refactoring and zero-regression rollout.",
      metricsVerified: false,
    },
    {
      title: "Scalable RESTful Web APIs for Enterprise Workflows",
      project: "Core Platform APIs",
      role: "Backend Engineer",
      technologies: "ASP.NET Core Web API, C#, REST APIs",
      resumeBullet:
        "Designed and developed scalable RESTful Web APIs using ASP.NET Core Web API and C#, consumed by production web and mobile clients across critical enterprise workflows.",
      interviewNotes: "Served both web portals and mobile clients in production.",
      metricsVerified: false,
    },
    {
      title: "Redis Caching & Session Management (~40% Latency Reduction)",
      project: "High-Traffic API Workflows",
      role: "Backend Engineer",
      technologies: "Redis, ASP.NET Core, C#",
      resumeBullet:
        "Implemented Redis caching and session management for high-traffic, production-critical workflows, reducing repeated database calls and cutting average API response time by ~40%.",
      interviewNotes: "Verified resume metric: ~40% reduction in average API response time.",
      metricsVerified: true,
    },
    {
      title: "Oracle SQL & PL/SQL Stored Procedure Tuning (~30% Faster)",
      project: "Core Relational Database Layer",
      role: "Backend / Database Engineer",
      technologies: "Oracle Database, PL/SQL, SQL, Indexing",
      resumeBullet:
        "Wrote and optimized Oracle SQL queries and PL/SQL stored procedures, tuning long-running procedures and improving data-processing time by ~30% while ensuring transactional reliability.",
      interviewNotes: "Verified resume metric: ~30% improvement in data-processing time.",
      metricsVerified: true,
    },
    {
      title: "Docker Containerization & AWS EC2 to AWS ECS Migration",
      project: "Cloud Infrastructure Modernization",
      role: "Backend / Cloud Engineer",
      technologies: "Docker, AWS ECS, AWS EC2, CI/CD",
      resumeBullet:
        "Containerized services with Docker and migrated deployments from AWS EC2 to AWS ECS, standardizing releases across environments and reducing deployment effort.",
      interviewNotes: "Cover Dockerfile setup, ECS task/service config, and environment parity.",
      metricsVerified: false,
    },
    {
      title: "AWS Secrets Manager Security Integration",
      project: "Configuration Security",
      role: "Backend / Cloud Engineer",
      technologies: "AWS Secrets Manager, .NET Core",
      resumeBullet:
        "Integrated AWS Secrets Manager to centrally manage connection strings, API keys and environment credentials, removing hard-coded secrets from application configuration.",
      interviewNotes: "Eliminated plaintext credentials in app configs.",
      metricsVerified: false,
    },
    {
      title: "JWT Authentication & Role-Based Authorization",
      project: "Internal Applications & APIs",
      role: "Backend Engineer",
      technologies: "JWT, OAuth 2.0, ASP.NET Core, RBAC",
      resumeBullet:
        "Implemented secure login, JWT-based authentication and role-based authorization across internal applications and APIs.",
      interviewNotes: "Token lifecycle, validation, and role policies.",
      metricsVerified: false,
    },
  ];

  for (const ach of achievements) {
    const existing = await prisma.achievement.findFirst({
      where: { title: ach.title },
    });
    if (!existing) {
      await prisma.achievement.create({ data: ach });
    }
  }

  const answers = [
    {
      question: "Current designation",
      category: "general",
      answer: currentTitle,
      verified: true,
    },
    {
      question: "Current employer",
      category: "general",
      answer: currentEmployer,
      verified: true,
    },
    {
      question: "Employment start date at current company",
      category: "general",
      answer: joiningDate,
      verified: true,
    },
    {
      question: "Total years of professional experience",
      category: "general",
      answer: `${totalExperienceYears} years (${joiningDate} – Present)`,
      verified: true,
    },
    {
      question: "Education",
      category: "general",
      answer: education,
      verified: true,
    },
    {
      question: "Notice period",
      category: "availability",
      answer: `${noticePeriodDays} days official notice period (confirm early-release/buyout flexibility before applying).`,
      verified: false,
    },
    {
      question: "Preferred location & work mode",
      category: "general",
      answer:
        "Mumbai, Thane, Pune, Delhi / NCR, or Remote (India) — open to Remote, Hybrid, or Onsite",
      verified: true,
    },
    {
      question: "Reason for job change",
      category: "behavioral",
      answer:
        "Seeking a strong engineering-driven backend or full-stack role with deeper system design ownership, modern cloud architecture, and long-term growth.",
      verified: false,
    },
  ];

  for (const item of answers) {
    await prisma.answerEntry.upsert({
      where: { question: item.question },
      update: {},
      create: item,
    });
  }

  const watchlist = [
    {
      name: "BrowserStack",
      atsType: "greenhouse",
      boardToken: "browserstack",
      careersUrl: "https://www.browserstack.com/careers",
      priority: "high",
      industry: "Developer Tools",
      location: "Mumbai / Remote",
      enabled: false,
      notes: "Greenhouse public job board example — enable in Automation to scan",
    },
    {
      name: "Postman",
      atsType: "greenhouse",
      boardToken: "postman",
      careersUrl: "https://www.postman.com/company/careers/",
      priority: "medium",
      industry: "Developer Tools",
      location: "Bengaluru / Remote",
      enabled: false,
      notes: "Greenhouse public job board example",
    },
  ];

  for (const company of watchlist) {
    await prisma.companyWatchlist.upsert({
      where: { name: company.name },
      update: {},
      create: company,
    });
  }

  const resumeVariants = [
    {
      name: "Backend .NET",
      targetRole: "Backend Software Engineer / .NET Developer",
      summary:
        "Software Engineer with 3+ years of experience designing and scaling enterprise RESTful Web APIs and backend systems in C#, .NET Core / .NET 10, ASP.NET Core MVC, and Oracle/PostgreSQL. Proven track record optimizing PL/SQL procedures (~30% faster), implementing Redis caching (~40% latency reduction), and deploying Dockerized services on AWS ECS.",
      highlightedSkills:
        "C#, .NET Core, .NET 10, ASP.NET Core Web API, ASP.NET Core MVC, REST APIs, Entity Framework Core, Oracle PL/SQL, PostgreSQL, Redis, JWT, Docker, AWS ECS",
      bulletsJson: JSON.stringify([
        "Migrated legacy .NET Framework applications and APIs to .NET Core / .NET 10, re-architecting controllers, configuration and data-access layers to improve maintainability and scalability.",
        "Designed and developed scalable RESTful Web APIs using ASP.NET Core Web API and C#, consumed by production web and mobile clients.",
        "Implemented Redis caching and session management for high-traffic, production-critical workflows, reducing repeated database calls and cutting average API response time by ~40%.",
        "Wrote and optimized Oracle SQL queries and PL/SQL stored procedures, tuning long-running procedures and improving data-processing time by ~30% while ensuring transactional reliability.",
        "Implemented secure login, JWT-based authentication and role-based authorization across internal applications and APIs.",
      ]),
      isDefault: true,
      active: true,
    },
    {
      name: "Full Stack .NET + React",
      targetRole: "Full Stack Software Engineer (.NET + React / Next.js)",
      summary:
        "Full-Stack Software Engineer with 3+ years of production experience building end-to-end enterprise applications with C#, ASP.NET Core Web API/MVC on the backend and React.js, Next.js, TypeScript, and Razor Views on the frontend, backed by Oracle, PostgreSQL, Redis, and AWS ECS.",
      highlightedSkills:
        "C#, .NET Core, ASP.NET Core Web API, React.js, Next.js, TypeScript, JavaScript (ES6+), Razor Views, Oracle SQL, PostgreSQL, Redis, Docker, AWS ECS",
      bulletsJson: JSON.stringify([
        "Contributed to frontend development using Razor Views, JavaScript, jQuery, Bootstrap, React.js and Next.js, ensuring seamless API integration and responsive user interfaces.",
        "Designed and developed scalable RESTful Web APIs using ASP.NET Core Web API and C#, consumed by production web and mobile clients.",
        "Implemented Redis caching and session management for high-traffic workflows, cutting average API response time by ~40%.",
        "Implemented secure login, JWT-based authentication and role-based authorization across internal applications and APIs.",
      ]),
      isDefault: false,
      active: true,
    },
    {
      name: "Cloud / Backend",
      targetRole: "Cloud Backend Engineer (.NET + AWS + Docker)",
      summary:
        "Backend & Cloud Engineer with 3+ years of experience building containerized .NET Core services, migrating workloads from AWS EC2 to AWS ECS, securing secrets with AWS Secrets Manager, and optimizing high-throughput Oracle/PostgreSQL and Redis data layers.",
      highlightedSkills:
        "C#, .NET Core, Docker, AWS ECS, AWS EC2, AWS Secrets Manager, CI/CD, Azure DevOps, Redis, PostgreSQL, Oracle PL/SQL, REST APIs, JWT",
      bulletsJson: JSON.stringify([
        "Containerized services with Docker and migrated deployments from AWS EC2 to AWS ECS, standardizing releases across environments and reducing deployment effort.",
        "Integrated AWS Secrets Manager to centrally manage connection strings, API keys and environment credentials, removing hard-coded secrets from application configuration.",
        "Implemented Redis caching and session management for high-traffic workflows, cutting average API response time by ~40%.",
        "Migrated legacy .NET Framework applications and APIs to .NET Core / .NET 10, re-architecting controllers, configuration and data-access layers.",
      ]),
      isDefault: false,
      active: true,
    },
    {
      name: "General SWE",
      targetRole: "Software Engineer",
      summary:
        "Software Engineer with 3+ years of experience across backend systems (C#, .NET Core, SQL/Oracle/PostgreSQL, Redis), cloud deployments (Docker, AWS ECS), and modern web frontends (React.js, Next.js, TypeScript), grounded in OOP, SOLID, and Clean Architecture.",
      highlightedSkills:
        "C#, .NET Core, ASP.NET Core, SQL, Oracle, PostgreSQL, Redis, Docker, AWS ECS, React.js, Next.js, TypeScript, OOP, SOLID, Clean Architecture",
      bulletsJson: JSON.stringify([
        "Designed and developed scalable RESTful Web APIs using ASP.NET Core Web API and C#, consumed by production web and mobile clients.",
        "Implemented Redis caching and session management, cutting average API response time by ~40%.",
        "Wrote and optimized Oracle SQL queries and PL/SQL stored procedures, improving data-processing time by ~30%.",
        "Containerized services with Docker and migrated deployments from AWS EC2 to AWS ECS.",
        "Owned features end-to-end from requirement analysis and development through code review, deployment, monitoring and production support.",
      ]),
      isDefault: false,
      active: true,
    },
  ];

  for (const variant of resumeVariants) {
    await prisma.resumeVariant.upsert({
      where: { name: variant.name },
      update: {},
      create: variant,
    });
  }

  console.log("Database seeded successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
