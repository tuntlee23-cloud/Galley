"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

function assertIT(user: { role: string }) {
  if (user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: IT Administrator access required.");
  }
}

export async function toggleUserStatus(formData: FormData) {
  const user = await requireUser();
  assertIT(user);
  const id = String(formData.get("id"));
  const target = await prisma.user.findUniqueOrThrow({ where: { id } });
  if (target.id === user.id) throw new Error("You cannot disable your own account.");

  const status = target.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
  await prisma.user.update({ where: { id }, data: { status } });
  await logAction(user.id, status === "DISABLED" ? "DISABLE_ACCOUNT" : "ENABLE_ACCOUNT", "User", id, target.email);
  revalidatePath("/it");
}

export async function grantGuestAccess(formData: FormData) {
  const user = await requireUser();
  assertIT(user);

  const visitorName = String(formData.get("visitorName") || "").trim();
  const purpose = String(formData.get("purpose") || "").trim();
  const validUntil = new Date(String(formData.get("validUntil")));

  if (!visitorName || isNaN(validUntil.getTime())) {
    throw new Error("Visitor name and a valid end date are required.");
  }

  const guest = await prisma.guestAccess.create({
    data: { visitorName, purpose, grantedById: user.id, validUntil },
  });

  await logAction(user.id, "GRANT_GUEST_ACCESS", "GuestAccess", guest.id, visitorName);
  revalidatePath("/it");
}

export async function revokeGuestAccess(formData: FormData) {
  const user = await requireUser();
  assertIT(user);
  const id = String(formData.get("id"));
  await prisma.guestAccess.update({ where: { id }, data: { revoked: true } });
  await logAction(user.id, "REVOKE_GUEST_ACCESS", "GuestAccess", id);
  revalidatePath("/it");
}
