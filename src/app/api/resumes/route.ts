import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [variants, profile] = await Promise.all([
    prisma.resumeVariant.findMany({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
    prisma.candidateProfile.findUnique({ where: { id: "default" } }),
  ]);
  return NextResponse.json({ variants, profile });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.name || !body.targetRole) {
    return NextResponse.json({ error: "name and targetRole are required" }, { status: 400 });
  }

  if (body.isDefault) {
    await prisma.resumeVariant.updateMany({ data: { isDefault: false } });
  }

  const variant = await prisma.resumeVariant.create({
    data: {
      name: String(body.name).trim(),
      targetRole: String(body.targetRole).trim(),
      summary: String(body.summary || ""),
      highlightedSkills: String(body.highlightedSkills || ""),
      bulletsJson: JSON.stringify(Array.isArray(body.bullets) ? body.bullets : []),
      experienceMeta: String(body.experienceMeta || ""),
      education: String(body.education || ""),
      filePath: body.filePath ? String(body.filePath) : null,
      isDefault: Boolean(body.isDefault),
      active: body.active !== false,
    },
  });

  return NextResponse.json({ variant }, { status: 201 });
}

export async function PUT(req: Request) {
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  if (body.isDefault) {
    await prisma.resumeVariant.updateMany({ data: { isDefault: false } });
  }

  const variant = await prisma.resumeVariant.update({
    where: { id: String(body.id) },
    data: {
      name: body.name ? String(body.name).trim() : undefined,
      targetRole: body.targetRole ? String(body.targetRole).trim() : undefined,
      summary: typeof body.summary === "string" ? body.summary : undefined,
      highlightedSkills:
        typeof body.highlightedSkills === "string" ? body.highlightedSkills : undefined,
      bulletsJson: Array.isArray(body.bullets) ? JSON.stringify(body.bullets) : undefined,
      experienceMeta: typeof body.experienceMeta === "string" ? body.experienceMeta : undefined,
      education: typeof body.education === "string" ? body.education : undefined,
      filePath: body.filePath !== undefined ? body.filePath : undefined,
      isDefault: typeof body.isDefault === "boolean" ? body.isDefault : undefined,
      active: typeof body.active === "boolean" ? body.active : undefined,
    },
  });

  return NextResponse.json({ variant });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  await prisma.resumeVariant.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
