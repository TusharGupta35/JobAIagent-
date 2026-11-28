import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get("file");
  const variantId = String(formData.get("variantId") || "");

  if (!(file instanceof File) || !variantId) {
    return NextResponse.json({ error: "file and variantId are required" }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const dir = path.join(process.cwd(), "data", "private", "resumes");
  await mkdir(dir, { recursive: true });

  const destName = `${variantId}_${safeName}`;
  const destPath = path.join(dir, destName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(destPath, buffer);

  const relativePath = `data/private/resumes/${destName}`;
  const variant = await prisma.resumeVariant.update({
    where: { id: variantId },
    data: { filePath: relativePath },
  });

  return NextResponse.json({ variant, filePath: relativePath });
}
