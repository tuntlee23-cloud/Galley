"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

export async function requestAccess(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "DEPARTMENT_HEAD") {
    throw new Error("FORBIDDEN: Only department heads may submit access requests.");
  }

  const employeeName = String(formData.get("employeeName") || "").trim();
  const requestedRole = String(formData.get("requestedRole"));
  const justification = String(formData.get("justification") || "").trim();

  if (!employeeName || !user.department) {
    throw new Error("Employee name is required.");
  }

  const request = await prisma.accessRequest.create({
    data: {
      employeeName,
      department: user.department,
      requestedRole: requestedRole as "DEPARTMENT_HEAD" | "STAFF" | "IT_ADMIN" | "GUEST",
      justification,
      requestedById: user.id,
    },
  });

  await logAction(user.id, "CREATE", "AccessRequest", request.id, `${employeeName} (${user.department})`);
  revalidatePath("/access-requests");
  revalidatePath("/it");
}

export async function fulfillAccessRequest(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: Only IT may create accounts and fulfill access requests.");
  }

  const requestId = String(formData.get("requestId"));
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const tempPassword = String(formData.get("tempPassword") || "").trim();

  const request = await prisma.accessRequest.findUniqueOrThrow({ where: { id: requestId } });
  if (request.status !== "PENDING") {
    throw new Error("This request has already been actioned.");
  }
  if (!name || !email || tempPassword.length < 8) {
    throw new Error("Name, email, and a temporary password (min 8 chars) are required.");
  }

  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const newUser = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      department: request.department,
      role: request.requestedRole,
      createdById: user.id,
    },
  });

  await prisma.accessRequest.update({ where: { id: requestId }, data: { status: "FULFILLED" } });

  await logAction(user.id, "CREATE", "User", newUser.id, `Account created for ${name} (${request.department}/${request.requestedRole})`);
  revalidatePath("/access-requests");
  revalidatePath("/it");
}

export async function rejectAccessRequest(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: Only IT may action access requests.");
  }
  const requestId = String(formData.get("requestId"));
  await prisma.accessRequest.update({ where: { id: requestId }, data: { status: "REJECTED" } });
  await logAction(user.id, "REJECT", "AccessRequest", requestId);
  revalidatePath("/access-requests");
  revalidatePath("/it");
}
