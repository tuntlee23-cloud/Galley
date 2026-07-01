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

export async function createBudgetLine(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const fiscalYear = parseInt(String(formData.get("fiscalYear")), 10);
  const category = String(formData.get("category") || "").trim();
  const budgetedAmount = parseFloat(String(formData.get("budgetedAmount") || "0")) || 0;
  const grantSource = String(formData.get("grantSource") || "DGIF");
  const notes = String(formData.get("notes") || "").trim() || undefined;

  if (!category) throw new Error("Category is required.");

  const line = await prisma.grantBudgetLine.create({
    data: { fiscalYear, category, budgetedAmount, grantSource, notes },
  });

  await logAction(user.id, "CREATE", "GrantBudgetLine", line.id, category);
  revalidatePath("/finance/budget");
}

export async function updateActual(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  const id = String(formData.get("id"));
  const actualAmount = parseFloat(String(formData.get("actualAmount") || "0")) || 0;

  await prisma.grantBudgetLine.update({ where: { id }, data: { actualAmount } });
  await logAction(user.id, "UPDATE", "GrantBudgetLine", id, `Actual: ${actualAmount}`);
  revalidatePath("/finance/budget");
}
