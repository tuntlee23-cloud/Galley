"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

export async function logoutAction() {
  const user = await getCurrentUser();
  if (user) {
    await logAction(user.id, "LOGOUT", "User", user.id);
  }
  await clearSessionCookie();
  redirect("/login");
}
