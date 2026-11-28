import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const companies = await prisma.companyWatchlist.findMany({
    orderBy: [{ priority: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ companies });
}

export async function POST(req: Request) {
  const body = await req.json();
  const company = await prisma.companyWatchlist.create({
    data: {
      name: String(body.name).trim(),
      atsType: String(body.atsType || "greenhouse").toLowerCase(),
      boardToken: String(body.boardToken || "").trim(),
      careersUrl: String(body.careersUrl || "").trim(),
      priority: String(body.priority || "high"),
      industry: String(body.industry || ""),
      location: String(body.location || ""),
      enabled: body.enabled !== false,
      notes: String(body.notes || ""),
    },
  });
  return NextResponse.json({ company }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const company = await prisma.companyWatchlist.update({
    where: { id: body.id },
    data: {
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      priority: body.priority,
      boardToken: body.boardToken,
      notes: body.notes,
    },
  });
  return NextResponse.json({ company });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }
  await prisma.companyWatchlist.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
