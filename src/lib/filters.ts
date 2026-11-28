import crypto from "crypto";

export interface NormalizedJobInput {
  externalId?: string;
  source: string;
  ats?: string;
  company: string;
  title: string;
  location: string;
  workArrangement?: string;
  employmentType?: string;
  experienceRange?: string;
  salaryRange?: string;
  description: string;
  url: string;
  applyUrl?: string;
  postedAt?: Date | null;
}

/** Strip tracking parameters so identical postings map to the same canonical URL. */
export function canonicalizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    const trackingParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "ref",
      "gh_src",
      "lever-source",
      "trk",
      "trackingId",
    ];
    for (const key of trackingParams) {
      parsed.searchParams.delete(key);
    }
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

/** Build deterministic deduplication key across sources. */
export function buildDedupeKey(job: Pick<NormalizedJobInput, "company" | "title" | "location" | "externalId" | "source" | "url">): string {
  if (job.externalId) {
    return `${job.source.toLowerCase()}::${job.externalId.toLowerCase()}`;
  }
  const normalized = [
    job.company.trim().toLowerCase(),
    job.title.trim().toLowerCase().replace(/\s+/g, " "),
    job.location.trim().toLowerCase().replace(/\s+/g, " "),
    canonicalizeUrl(job.url),
  ].join("|");
  return crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 32);
}

/** Detect suspicious or low-quality postings before AI analysis. */
export function detectSuspiciousJob(job: NormalizedJobInput): {
  isSuspicious: boolean;
  reason?: string;
} {
  const text = `${job.title}\n${job.description}`.toLowerCase();

  const suspiciousPatterns: Array<{ pattern: RegExp; reason: string }> = [
    {
      pattern: /\b(registration fee|security deposit|pay to apply|processing fee)\b/i,
      reason: "Requests payment or deposit from candidates",
    },
    {
      pattern: /\b(whatsapp only|telegram only|dm on whatsapp to apply)\b/i,
      reason: "Messaging-only application method",
    },
    {
      pattern: /\b(aadhaar|pan card|bank account|otp)\b.*\b(send|share|upload)\b/i,
      reason: "Requests sensitive personal/financial documents upfront",
    },
  ];

  for (const check of suspiciousPatterns) {
    if (check.pattern.test(text)) {
      return { isSuspicious: true, reason: check.reason };
    }
  }

  if (job.description.trim().length < 80) {
    return {
      isSuspicious: true,
      reason: "Job description is too short to evaluate reliably",
    };
  }

  return { isSuspicious: false };
}

/** Returns true if a job's location clearly targets a non-India region/country rather than India or Worldwide. */
export function isForeignRestrictedLocation(location: string, description = ""): boolean {
  const loc = location.trim().toLowerCase();
  if (!loc || loc === "unspecified" || loc === "check posting") {
    return false;
  }

  const indiaOrGlobal =
    /\b(india|mumbai|navi mumbai|thane|pune|delhi|ncr|new delhi|gurugram|gurgaon|noida|bengaluru|bangalore|hyderabad|chennai|kolkata|apac|worldwide|anywhere|global)\b/i;
  if (indiaOrGlobal.test(loc)) {
    return false;
  }

  const foreignRegions =
    /\b(uk|united kingdom|england|london|manchester|scotland|ireland|dublin|germany|deutschland|berlin|munich|hamburg|frankfurt|europe|eu only|emea|latam|usa|u\.s\.|united states|us only|san francisco|new york|austin|seattle|boston|canada|toronto|vancouver|australia|sydney|melbourne|france|paris|netherlands|amsterdam|spain|poland|brazil)\b/i;
  if (foreignRegions.test(loc)) {
    return true;
  }

  const descHead = description.slice(0, 1500).toLowerCase();
  if (
    /\b(must reside in (the )?(us|usa|uk|united kingdom|eu|europe|canada|germany)|us citizenship|work authorization in (the )?(us|usa|uk)|eu work permit|german speaking)\b/i.test(
      descHead
    ) &&
    !indiaOrGlobal.test(descHead)
  ) {
    return true;
  }

  return false;
}

/** Deterministic pre-filter before sending JDs to Gemini. */
export function checkDeterministicEligibility(
  job: NormalizedJobInput,
  options: {
    excludedCompanies: string[];
    maxAgeHours?: number;
  }
): { eligible: boolean; reason?: string } {
  const companyLower = job.company.trim().toLowerCase();
  if (options.excludedCompanies.some((c) => c.trim().toLowerCase() === companyLower)) {
    return { eligible: false, reason: "Company is in excluded list" };
  }

  const titleLower = job.title.toLowerCase();
  const excludedTypes = ["intern", "internship", "freelance", "apprentice"];
  if (excludedTypes.some((kw) => titleLower.includes(kw))) {
    return { eligible: false, reason: "Excluded role type (internship/freelance)" };
  }

  // Clearly senior/staff/unrelated leadership roles well above 3+ yrs
  const staffMatch =
    /\b(principal|staff\b.*\bengineer|director|vp of engineering|head of engineering|architect)\b/i.test(
      job.title
    );
  if (staffMatch) {
    return { eligible: false, reason: "Seniority level significantly above target (2–5 yrs)" };
  }

  if (isForeignRestrictedLocation(job.location, job.description)) {
    return {
      eligible: false,
      reason: `Location (${job.location}) is outside target cities (Mumbai, Delhi NCR, Pune, India/Global Remote)`,
    };
  }

  if (options.maxAgeHours && job.postedAt) {
    const ageHours = (Date.now() - job.postedAt.getTime()) / (1000 * 60 * 60);
    if (ageHours > options.maxAgeHours) {
      return { eligible: false, reason: `Older than ${options.maxAgeHours}h freshness window` };
    }
  }

  return { eligible: true };
}
