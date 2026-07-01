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
    data: {
      status: status as "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED",
      resolutionNote: resolutionNote || undefined,
    },
  });

  await logAction(user.id, "STATUS_CHANGE", "LegalCase", id, status);
  revalidatePath("/legal");
}

export async function escalateDisciplinaryCase(formData: FormData) {
  const user = await requireUser();
  assertLegal(user);

  const disciplinaryCaseId = String(formData.get("disciplinaryCaseId"));
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();

  if (!title) throw new Error("Case title is required.");

  const dc = await prisma.disciplinaryCase.findUniqueOrThrow({
    where: { id: disciplinaryCaseId },
    include: { employee: true },
  });

  const legalCase = await prisma.legalCase.create({
    data: {
      title,
      type: "INTERNAL",
      description: `Escalated from HR disciplinary: ${dc.employee.fullName}. ${description}`,
      ownerId: user.id,
    },
  });

  await prisma.disciplinaryCase.update({
    where: { id: disciplinaryCaseId },
    data: { status: "ESCALATED_TO_LEGAL", legalCaseId: legalCase.id },
  });

  await logAction(user.id, "ESCALATE", "DisciplinaryCase", disciplinaryCaseId, legalCase.id);
  revalidatePath("/legal");
  revalidatePath("/hr");
}
