import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const download = searchParams.get("download") === "1";

  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const variant = await prisma.resumeVariant.findUnique({ where: { id } });
  if (!variant?.filePath) {
    return NextResponse.json({ error: "No uploaded PDF for this variant" }, { status: 404 });
  }

  const rootDir = path.resolve(process.cwd(), "data", "private", "resumes");
  const resolved = path.resolve(process.cwd(), variant.filePath);
  if (!resolved.startsWith(rootDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  try {
    const fileBuffer = await readFile(resolved);
    const fileName = path.basename(resolved).replace(/^[^_]+_/, "");
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "PDF file not found on disk" }, { status: 404 });
  }
}
