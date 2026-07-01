import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logAction } from "@/lib/audit";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const entityType = String(formData.get("entityType") || "");
  const entityId = String(formData.get("entityId") || "");

  if (!file || !entityType || !entityId) {
    return NextResponse.json({ error: "file, entityType and entityId are required" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File too large (max 10 MB)" }, { status: 400 });
  }

  await mkdir(UPLOAD_DIR, { recursive: true });

  const ext = path.extname(file.name);
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
  const storedPath = `/uploads/${safeName}`;
  const absPath = path.join(UPLOAD_DIR, safeName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absPath, buffer);

  const attachment = await prisma.attachment.create({
    data: {
      filename: file.name,
      storedPath,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      entityType,
      entityId,
      uploadedById: user.id,
    },
  });

  await logAction(user.id, "UPLOAD", "Attachment", attachment.id, `${entityType}/${entityId} — ${file.name}`);

  return NextResponse.json({ id: attachment.id, storedPath, filename: file.name });
}
