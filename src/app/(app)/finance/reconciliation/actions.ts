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

export async function createReconciliation(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const periodMonth = parseInt(String(formData.get("periodMonth")), 10);
  const periodYear = parseInt(String(formData.get("periodYear")), 10);
  const bankName = String(formData.get("bankName") || "").trim();
  const statementBalance = parseFloat(String(formData.get("statementBalance") || "0")) || 0;
  const systemBalance = parseFloat(String(formData.get("systemBalance") || "0")) || 0;
  const notes = String(formData.get("notes") || "").trim() || undefined;

  if (!bankName) throw new Error("Bank name is required.");

  const rec = await prisma.bankReconciliation.create({
    data: {
      periodMonth,
      periodYear,
      bankName,
      statementBalance,
      systemBalance,
      difference: statementBalance - systemBalance,
      notes,
      preparedById: user.id,
    },
  });

  await logAction(user.id, "CREATE", "BankReconciliation", rec.id, `${bankName} ${periodMonth}/${periodYear}`);
  revalidatePath("/finance/reconciliation");
}

export async function completeReconciliation(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  if (user.role !== "DEPARTMENT_HEAD") {
    throw new Error("Only the CFO may mark a reconciliation as completed.");
  }
  const id = String(formData.get("id"));
  await prisma.bankReconciliation.update({ where: { id }, data: { status: "COMPLETED" } });
  await logAction(user.id, "COMPLETE", "BankReconciliation", id);
  revalidatePath("/finance/reconciliation");
}
