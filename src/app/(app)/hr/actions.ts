"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

function assertHR(user: { department: string | null; role: string }) {
  if (user.department !== "HR" && user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: HR department access required.");
  }
}

export async function submitPayrollInstruction(formData: FormData) {
  const user = await requireUser();
  assertHR(user);

  const periodMonth = parseInt(String(formData.get("periodMonth")), 10);
  const periodYear = parseInt(String(formData.get("periodYear")), 10);
  const employeeName = String(formData.get("employeeName") || "").trim();
  const grossSalary = parseFloat(String(formData.get("grossSalary") || "0")) || 0;
  const taxDeduction = parseFloat(String(formData.get("taxDeduction") || "0")) || 0;
  const welfareDeduction = parseFloat(String(formData.get("welfareDeduction") || "0")) || 0;
  const bankAccount = String(formData.get("bankAccount") || "").trim();

  if (!employeeName || !bankAccount) {
    throw new Error("Employee name and bank account are required.");
  }

  const instruction = await prisma.payrollInstruction.create({
    data: {
      periodMonth,
      periodYear,
      employeeName,
      grossSalary,
      taxDeduction,
      welfareDeduction,
      bankAccount,
      submittedById: user.id,
    },
  });

  await logAction(user.id, "CREATE", "PayrollInstruction", instruction.id, `${employeeName} ${periodMonth}/${periodYear}`);
  revalidatePath("/hr");
  revalidatePath("/finance");
}

