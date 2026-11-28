import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const applications = await prisma.application.findMany({
    include: {
      job: { include: { match: true } },
      followUps: true,
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ applications });
}

export async function POST(req: Request) {
  const body = await req.json();
  const existing = await prisma.application.findUnique({
    where: { jobId: body.jobId },
  });
  if (existing) {
    return NextResponse.json({ application: existing });
  }

  const application = await prisma.application.create({
    data: {
      jobId: body.jobId,
      status: body.status || "Shortlisted",
      resumeVariant: body.resumeVariant || "Backend .NET",
      notes: body.notes || "",
    },
  });

  await prisma.job.update({
    where: { id: body.jobId },
    data: { status: body.status || "Shortlisted" },
  });

  return NextResponse.json({ application }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const updated = await prisma.application.update({
    where: { id: body.id },
    data: {
      status: body.status,
      resumeVariant: body.resumeVariant,
      confirmationRef: body.confirmationRef,
      notes: body.notes,
      appliedAt: body.status === "Applied" && !body.appliedAt ? new Date() : undefined,
    },
  });

  await prisma.job.update({
    where: { id: updated.jobId },
    data: { status: updated.status },
  });

  return NextResponse.json({ application: updated });
}
