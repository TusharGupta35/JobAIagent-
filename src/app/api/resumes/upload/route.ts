import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { prisma } from "@/lib/prisma";
import { generateContentWithFallback, hasConfiguredGeminiKey } from "@/lib/geminiClient";

interface ExtractedResumeFields {
  targetRole?: string;
  summary?: string;
  highlightedSkills?: string;
  bullets?: string[];
  experienceMeta?: string;
  education?: string;
}

async function extractResumeFromPdfWithGemini(buffer: Buffer): Promise<ExtractedResumeFields | null> {
  if (!hasConfiguredGeminiKey()) {
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });

    const response = await generateContentWithFallback(
      ai,
      {
        contents: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: buffer.toString("base64"),
            },
          },
          {
            text: "Extract the candidate's resume sections accurately and verbatim/faithfully without inventing anything. Return JSON.",
          },
        ],
        config: {
          systemInstruction: `Extract structured resume content from the attached PDF resume.
TRUTHFULNESS RULE: Copy or faithfully summarize ONLY what is written in the PDF. Never invent metrics, companies, skills, or degrees.
- targetRole: Headline role / title from the header (e.g. "Software Engineer | .NET / Backend Developer")
- summary: Professional summary paragraph
- highlightedSkills: Clean comma-separated list of technical skills found in the PDF
- bullets: Array of work experience / project bullet points from the PDF
- experienceMeta: Employer, location, role title, and dates line (e.g. "Company Name | City | June 2023 - Present")
- education: Education degree, university, and years`,
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              targetRole: { type: Type.STRING },
              summary: { type: Type.STRING },
              highlightedSkills: { type: Type.STRING },
              bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
              experienceMeta: { type: Type.STRING },
              education: { type: Type.STRING },
            },
            required: [
              "targetRole",
              "summary",
              "highlightedSkills",
              "bullets",
              "experienceMeta",
              "education",
            ],
          },
        },
      },
      20000
    );

    return JSON.parse(response.text || "{}") as ExtractedResumeFields;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get("file");
  let variantId = String(formData.get("variantId") || "");
  const customName = String(formData.get("variantName") || "").trim();
  const shouldExtract = formData.get("extract") !== "false";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "PDF file is required" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const extracted = shouldExtract ? await extractResumeFromPdfWithGemini(buffer) : null;

  if (!variantId || variantId === "NEW") {
    const baseName =
      customName ||
      file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim() ||
      `Resume ${Date.now()}`;

    const uniqueName = await ensureUniqueVariantName(baseName);
    const created = await prisma.resumeVariant.create({
      data: {
        name: uniqueName,
        targetRole: extracted?.targetRole || uniqueName,
        summary: extracted?.summary || "",
        highlightedSkills: extracted?.highlightedSkills || "",
        bulletsJson: JSON.stringify(extracted?.bullets || []),
        experienceMeta: extracted?.experienceMeta || "",
        education: extracted?.education || "",
        active: true,
      },
    });
    variantId = created.id;
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const dir = path.join(process.cwd(), "data", "private", "resumes");
  await mkdir(dir, { recursive: true });

  const destName = `${variantId}_${safeName}`;
  const destPath = path.join(dir, destName);
  await writeFile(destPath, buffer);

  const relativePath = `data/private/resumes/${destName}`;
  const variant = await prisma.resumeVariant.update({
    where: { id: variantId },
    data: {
      filePath: relativePath,
      ...(extracted
        ? {
            targetRole: extracted.targetRole || undefined,
            summary: extracted.summary || undefined,
            highlightedSkills: extracted.highlightedSkills || undefined,
            bulletsJson:
              Array.isArray(extracted.bullets) && extracted.bullets.length > 0
                ? JSON.stringify(extracted.bullets)
                : undefined,
            experienceMeta: extracted.experienceMeta || undefined,
            education: extracted.education || undefined,
          }
        : {}),
    },
  });

  return NextResponse.json({
    variant,
    filePath: relativePath,
    extracted: Boolean(extracted),
  });
}

async function ensureUniqueVariantName(base: string): Promise<string> {
  const existing = await prisma.resumeVariant.findUnique({ where: { name: base } });
  if (!existing) return base;
  return `${base} (${new Date().toISOString().slice(11, 19).replace(/:/g, "")})`;
}
