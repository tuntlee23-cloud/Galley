"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

function assertFinance(user: { department: string | null; role: string }) {
  if (user.department !== "FINANCE" && user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: Finance department access required.");
  }
}

export async function createJournalEntry(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const reference = String(formData.get("reference") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const account = String(formData.get("account") || "").trim();
  const accountId = String(formData.get("accountId") || "").trim() || null;
  const debit = parseFloat(String(formData.get("debit") || "0")) || 0;
  const credit = parseFloat(String(formData.get("credit") || "0")) || 0;
  const grantFunded = formData.get("grantFunded") === "on";

  if (!reference || !description || !account) {
    throw new Error("Reference, description and account are required.");
  }

  const entry = await prisma.journalEntry.create({
    data: { reference, description, account, accountId, debit, credit, grantFunded, makerId: user.id },
  });

  await logAction(user.id, "CREATE", "JournalEntry", entry.id, `Submitted ${reference}`);
  revalidatePath("/finance");
  revalidatePath("/finance/reports");
}

export async function editJournalEntry(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  const id = String(formData.get("id"));

  const entry = await prisma.journalEntry.findUniqueOrThrow({ where: { id } });
  if (entry.status !== "PENDING") {
    throw new Error("Only pending entries can be edited.");
  }
  if (entry.makerId !== user.id) {
    throw new Error("Only the original maker may edit a pending entry.");
  }

  const description = String(formData.get("description") || "").trim();
  const account = String(formData.get("account") || "").trim();
  const debit = parseFloat(String(formData.get("debit") || "0")) || 0;
  const credit = parseFloat(String(formData.get("credit") || "0")) || 0;

  await prisma.journalEntry.update({
    where: { id },
    data: { description, account, debit, credit },
  });

  await logAction(user.id, "EDIT", "JournalEntry", id, "Maker corrected pending entry");
  revalidatePath("/finance");
}

export async function decideJournalEntry(formData: FormData) {
  const user = await requireUser();
  if (!(user.role === "DEPARTMENT_HEAD" && user.department === "FINANCE")) {
    throw new Error("FORBIDDEN: Only the Chief Finance Officer may approve or reject entries.");
  }

  const id = String(formData.get("id"));
  const decision = String(formData.get("decision")); // APPROVE | REJECT
  const rejectionNote = String(formData.get("rejectionNote") || "");

  const entry = await prisma.journalEntry.findUniqueOrThrow({ where: { id } });
  if (entry.status !== "PENDING") {
    throw new Error("This entry has already been decided.");
  }
  if (entry.makerId === user.id) {
    throw new Error("The checker cannot be the same person as the maker.");
  }

  await prisma.journalEntry.update({
    where: { id },
    data: {
      status: decision === "APPROVE" ? "APPROVED" : "REJECTED",
      checkerId: user.id,
      checkedAt: new Date(),
      rejectionNote: decision === "APPROVE" ? null : rejectionNote,
    },
  });

  await logAction(
    user.id,
    decision === "APPROVE" ? "APPROVE" : "REJECT",
    "JournalEntry",
    id,
    entry.reference
  );
  revalidatePath("/finance");
  revalidatePath("/finance/reports");
}

export async function createAdjustingEntry(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const originalId = String(formData.get("originalId"));
  const original = await prisma.journalEntry.findUniqueOrThrow({ where: { id: originalId } });
  if (original.status !== "APPROVED") {
    throw new Error("Adjustments can only be raised against approved entries.");
  }

  const reference = String(formData.get("reference") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const debit = parseFloat(String(formData.get("debit") || "0")) || 0;
  const credit = parseFloat(String(formData.get("credit") || "0")) || 0;

  const adjustment = await prisma.journalEntry.create({
    data: {
      reference,
      description: `Adjustment to ${original.reference}: ${description}`,
      account: original.account,
      debit,
      credit,
      grantFunded: original.grantFunded,
      makerId: user.id,
      adjustsId: original.id,
    },
  });

  await logAction(user.id, "CREATE", "JournalEntry", adjustment.id, `Adjusting entry for ${original.reference}`);
  revalidatePath("/finance");
}

export async function processPayrollInstruction(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision")); // PROCESSED | REJECTED

  await prisma.payrollInstruction.update({
    where: { id },
    data: { status: decision === "PROCESSED" ? "PROCESSED" : "REJECTED" },
  });

  await logAction(user.id, decision, "PayrollInstruction", id);
  revalidatePath("/finance");
  revalidatePath("/hr");
}

export async function forwardVendorBillForPayment(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  const id = String(formData.get("id"));

  await prisma.requisition.update({ where: { id }, data: { status: "BILLED" } });
  await logAction(user.id, "PAYMENT_PROCESSED", "Requisition", id);
  revalidatePath("/finance");
  revalidatePath("/procurement");
}
