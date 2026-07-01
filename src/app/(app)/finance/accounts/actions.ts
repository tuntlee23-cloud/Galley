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

export async function createAccount(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const code = String(formData.get("code") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const type = String(formData.get("type")) as
    | "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
  const description = String(formData.get("description") || "").trim() || undefined;

  if (!code || !name) throw new Error("Code and name are required.");

  const account = await prisma.chartOfAccount.create({ data: { code, name, type, description } });
  await logAction(user.id, "CREATE", "ChartOfAccount", account.id, `${code} ${name}`);
  revalidatePath("/finance/accounts");
  revalidatePath("/finance/reports");
}
