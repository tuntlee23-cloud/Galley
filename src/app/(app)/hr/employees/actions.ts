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

export async function createEmployee(formData: FormData) {
  const user = await requireUser();
  assertHR(user);

  const fullName = String(formData.get("fullName") || "").trim();
  const jobTitle = String(formData.get("jobTitle") || "").trim();
  const department = String(formData.get("department"));
  const contractType = String(formData.get("contractType") || "Full-time");
  const startDate = new Date(String(formData.get("startDate")));
  const nationalId = String(formData.get("nationalId") || "").trim() || undefined;
  const phone = String(formData.get("phone") || "").trim() || undefined;
  const address = String(formData.get("address") || "").trim() || undefined;
  const bankAccount = String(formData.get("bankAccount") || "").trim() || undefined;
  const notes = String(formData.get("notes") || "").trim() || undefined;

  if (!fullName || !jobTitle || isNaN(startDate.getTime())) {
    throw new Error("Full name, job title and start date are required.");
  }

  const employee = await prisma.employee.create({
    data: {
      fullName,
      jobTitle,
      department: department as "FINANCE" | "HR" | "IT" | "LEGAL" | "PROCUREMENT",
      contractType,
      startDate,
      nationalId,
      phone,
      address,
      bankAccount,
      notes,
    },
  });

  await logAction(user.id, "CREATE", "Employee", employee.id, fullName);
  revalidatePath("/hr/employees");
}

export async function updateEmployeeStatus(formData: FormData) {
  const user = await requireUser();
  assertHR(user);

  const id = String(formData.get("id"));
  const employmentStatus = String(formData.get("employmentStatus")) as
    | "ACTIVE"
    | "RESIGNED"
    | "TERMINATED"
    | "ON_LEAVE";
  const endDate = formData.get("endDate")
    ? new Date(String(formData.get("endDate")))
    : undefined;

  await prisma.employee.update({
    where: { id },
    data: { employmentStatus, endDate },
  });

  await logAction(user.id, "STATUS_CHANGE", "Employee", id, employmentStatus);
  revalidatePath("/hr/employees");
}

export async function escalateToDisciplinary(formData: FormData) {
  const user = await requireUser();
  assertHR(user);

  const employeeId = String(formData.get("employeeId"));
  const description = String(formData.get("description") || "").trim();
  if (!description) throw new Error("Description is required.");

  const dc = await prisma.disciplinaryCase.create({
    data: { employeeId, description },
  });

  await logAction(user.id, "CREATE", "DisciplinaryCase", dc.id, `Employee ${employeeId}`);
  revalidatePath("/hr/employees");
}
