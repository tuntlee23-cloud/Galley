"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { logAction } from "@/lib/audit";

const DEPT_ROUTES: Record<string, string> = {
  FINANCE: "/finance",
  HR: "/hr",
  PROCUREMENT: "/procurement",
  LEGAL: "/legal",
  IT: "/it",
};

export async function loginAction(dept: string, _: unknown, formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.status !== "ACTIVE") {
    return { error: "Invalid email or password." };
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return { error: "Invalid email or password." };
  }

  await setSessionCookie(user.id);
  await logAction(user.id, "LOGIN", "User", user.id);

  const destination = DEPT_ROUTES[dept] ?? "/dashboard";
  redirect(destination);
}
