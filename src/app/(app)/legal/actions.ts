"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

function assertLegal(user: { department: string | null; role: string }) {
  if (user.department !== "LEGAL" && user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: Legal department access required.");
  }
}

export async function createLegalCase(formData: FormData) {
  const user = await requireUser();
  assertLegal(user);

  const title = String(formData.get("title") || "").trim();
  const type = String(formData.get("type"));
  const description = String(formData.get("description") || "").trim();

  if (!title || !description) throw new Error("Title and description are required.");

  const legalCase = await prisma.legalCase.create({
    data: { title, type: type as "INTERNAL" | "EXTERNAL", description, ownerId: user.id },
  });

  await logAction(user.id, "CREATE", "LegalCase", legalCase.id, title);
  revalidatePath("/legal");
}

export async function updateLegalCaseStatus(formData: FormData) {
  const user = await requireUser();
  assertLegal(user);

  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const resolutionNote = String(formData.get("resolutionNote") || "");

  await prisma.legalCase.update({
    where: { id },
    data: { status: status as "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED", resolutionNote: resolutionNote || undefined },
  });

  await logAction(user.id, "STATUS_CHANGE", "LegalCase", id, status);
  revalidatePath("/legal");
}
