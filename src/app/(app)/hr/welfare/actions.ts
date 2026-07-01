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

export async function recordWelfareTransaction(formData: FormData) {
  const user = await requireUser();
  assertHR(user);

  const employeeId = String(formData.get("employeeId"));
  const type = String(formData.get("type")) as "CONTRIBUTION" | "DISBURSEMENT";
  const amount = parseFloat(String(formData.get("amount") || "0")) || 0;
  const reason = String(formData.get("reason") || "").trim();

  if (amount <= 0 || !reason) throw new Error("Amount and reason are required.");

  const tx = await prisma.welfareFundTransaction.create({
    data: { employeeId, type, amount, reason },
  });

  await logAction(user.id, `WELFARE_${type}`, "WelfareFundTransaction", tx.id, reason);
  revalidatePath("/hr/welfare");
}
