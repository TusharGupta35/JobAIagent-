import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const followUps = await prisma.followUp.findMany({
    include: {
      application: {
        include: { job: true },
      },
    },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }],
  });
  return NextResponse.json({ followUps });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.applicationId || !body.action || !body.dueDate) {
    return NextResponse.json(
      { error: "applicationId, action, and dueDate are required" },
      { status: 400 }
    );
  }

  const followUp = await prisma.followUp.create({
    data: {
      applicationId: String(body.applicationId),
      action: String(body.action).trim(),
      dueDate: new Date(String(body.dueDate)),
      status: "pending",
    },
  });

  return NextResponse.json({ followUp }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const followUp = await prisma.followUp.update({
    where: { id: String(body.id) },
    data: {
      status: body.status ? String(body.status) : undefined,
      action: body.action ? String(body.action) : undefined,
      dueDate: body.dueDate ? new Date(String(body.dueDate)) : undefined,
    },
  });

  return NextResponse.json({ followUp });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  await prisma.followUp.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
