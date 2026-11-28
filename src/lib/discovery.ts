import { NormalizedJobInput, canonicalizeUrl } from "./filters";
import { scrapeCustomCareerPage } from "./webScraper";

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function inferWorkArrangement(location: string, description: string): string {
  const text = `${location} ${description}`.toLowerCase();
  if (text.includes("remote")) return "remote";
  if (text.includes("hybrid")) return "hybrid";
  if (text.includes("onsite") || text.includes("on-site")) return "onsite";
  return "unknown";
}

interface GreenhouseJob {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string };
  updated_at?: string;
  content?: string;
}

/** Fetch public job postings from a company's official Greenhouse job board API. */
export async function fetchGreenhouseJobs(
  companyName: string,
  boardToken: string
): Promise<NormalizedJobInput[]> {
  const endpoint = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(
    boardToken
  )}/jobs?content=true`;
  const res = await fetch(endpoint, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Greenhouse fetch failed for ${companyName} (${boardToken}): HTTP ${res.status}`);
  }

  const data = (await res.json()) as { jobs?: GreenhouseJob[] };
  const jobs = data.jobs ?? [];

  return jobs.map((j) => {
    const location = j.location?.name?.trim() || "Unspecified";
    const description = stripHtml(j.content ?? "");
    const url = canonicalizeUrl(j.absolute_url);
    return {
      externalId: String(j.id),
      source: "greenhouse",
      ats: "greenhouse",
      company: companyName,
      title: j.title.trim(),
      location,
      workArrangement: inferWorkArrangement(location, description),
      employmentType: "full-time",
      description,
      url,
      applyUrl: url,
      postedAt: j.updated_at ? new Date(j.updated_at) : null,
    };
  });
}

interface LeverPosting {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl?: string;
  createdAt?: number;
  categories?: {
    location?: string;
    commitment?: string;
  };
  descriptionPlain?: string;
  lists?: Array<{ text: string; content: string }>;
}

/** Fetch public job postings from a company's official Lever postings API. */
export async function fetchLeverJobs(
  companyName: string,
  boardToken: string
): Promise<NormalizedJobInput[]> {
  const endpoint = `https://api.lever.co/v0/postings/${encodeURIComponent(
    boardToken
  )}?mode=json`;
  const res = await fetch(endpoint, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Lever fetch failed for ${companyName} (${boardToken}): HTTP ${res.status}`);
  }

  const postings = (await res.json()) as LeverPosting[];

  return postings.map((p) => {
    const location = p.categories?.location?.trim() || "Unspecified";
    const listText = (p.lists ?? [])
      .map((l) => `${l.text}: ${stripHtml(l.content)}`)
      .join("\n");
    const description = [p.descriptionPlain ?? "", listText].filter(Boolean).join("\n\n").trim();
    const url = canonicalizeUrl(p.hostedUrl);

    return {
      externalId: p.id,
      source: "lever",
      ats: "lever",
      company: companyName,
      title: p.text.trim(),
      location,
      workArrangement: inferWorkArrangement(location, description),
      employmentType: p.categories?.commitment || "full-time",
      description,
      url,
      applyUrl: p.applyUrl ? canonicalizeUrl(p.applyUrl) : url,
      postedAt: p.createdAt ? new Date(p.createdAt) : null,
    };
  });
}

interface AshbyJob {
  id: string;
  title: string;
  location?: string;
  isRemote?: boolean;
  employmentType?: string;
  publishedAt?: string;
  jobUrl: string;
  applyUrl?: string;
  descriptionPlain?: string;
  descriptionHtml?: string;
  compensation?: { compensationTierSummary?: string };
}

/** Fetch public job postings from a company's official Ashby job board API. */
export async function fetchAshbyJobs(
  companyName: string,
  boardToken: string
): Promise<NormalizedJobInput[]> {
  const endpoint = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(
    boardToken
  )}?includeCompensation=true`;
  const res = await fetch(endpoint, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Ashby fetch failed for ${companyName} (${boardToken}): HTTP ${res.status}`);
  }

  const data = (await res.json()) as { jobs?: AshbyJob[] };
  const jobs = data.jobs ?? [];

  return jobs.map((j) => {
    const location = j.location?.trim() || (j.isRemote ? "Remote" : "Unspecified");
    const description =
      j.descriptionPlain?.trim() || stripHtml(j.descriptionHtml ?? "");
    const url = canonicalizeUrl(j.jobUrl);
    return {
      externalId: j.id,
      source: "ashby",
      ats: "ashby",
      company: companyName,
      title: j.title.trim(),
      location,
      workArrangement: j.isRemote ? "remote" : inferWorkArrangement(location, description),
      employmentType: j.employmentType || "full-time",
      salaryRange: j.compensation?.compensationTierSummary,
      description,
      url,
      applyUrl: j.applyUrl ? canonicalizeUrl(j.applyUrl) : url,
      postedAt: j.publishedAt ? new Date(j.publishedAt) : null,
    };
  });
}

export async function fetchWatchlistCompanyJobs(company: {
  name: string;
  atsType: string;
  boardToken: string;
  careersUrl?: string;
}): Promise<NormalizedJobInput[]> {
  switch (company.atsType.toLowerCase()) {
    case "greenhouse":
      return company.boardToken.trim()
        ? fetchGreenhouseJobs(company.name, company.boardToken)
        : [];
    case "lever":
      return company.boardToken.trim()
        ? fetchLeverJobs(company.name, company.boardToken)
        : [];
    case "ashby":
      return company.boardToken.trim()
        ? fetchAshbyJobs(company.name, company.boardToken)
        : [];
    case "custom":
      return company.careersUrl?.trim()
        ? scrapeCustomCareerPage(company.name, company.careersUrl)
        : [];
    default:
      throw new Error(`ATS adapter '${company.atsType}' is not implemented yet.`);
  }
}
