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

export async function createLeaveRequest(formData: FormData) {
  const user = await requireUser();
  assertHR(user);

  const employeeId = String(formData.get("employeeId"));
  const type = String(formData.get("type")) as
    | "ANNUAL" | "SICK" | "MATERNITY" | "PATERNITY" | "BEREAVEMENT" | "UNPAID";
  const startDate = new Date(String(formData.get("startDate")));
  const endDate = new Date(String(formData.get("endDate")));
  const reason = String(formData.get("reason") || "").trim();

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    throw new Error("Valid start and end dates are required.");
  }

  const req = await prisma.leaveRequest.create({
    data: { employeeId, type, startDate, endDate, reason },
  });

  await logAction(user.id, "CREATE", "LeaveRequest", req.id, type);
  revalidatePath("/hr/leave");
}

export async function decideLeaveRequest(formData: FormData) {
  const user = await requireUser();
  assertHR(user);
  if (user.role !== "DEPARTMENT_HEAD") {
    throw new Error("Only the HR Head may approve or reject leave requests.");
  }

  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as "APPROVED" | "REJECTED";

  await prisma.leaveRequest.update({
    where: { id },
    data: { status, approvedById: user.id },
  });

  await logAction(user.id, status, "LeaveRequest", id);
  revalidatePath("/hr/leave");
}
