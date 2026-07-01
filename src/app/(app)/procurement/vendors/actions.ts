"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

function assertProcurement(user: { department: string | null; role: string }) {
  if (user.department !== "PROCUREMENT" && user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: Procurement department access required.");
  }
}

export async function createVendor(formData: FormData) {
  const user = await requireUser();
  assertProcurement(user);

  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "").trim();
  const contactName = String(formData.get("contactName") || "").trim() || undefined;
  const phone = String(formData.get("phone") || "").trim() || undefined;
  const email = String(formData.get("email") || "").trim() || undefined;
  const address = String(formData.get("address") || "").trim() || undefined;
  const taxId = String(formData.get("taxId") || "").trim() || undefined;
  const notes = String(formData.get("notes") || "").trim() || undefined;

  if (!name || !category) throw new Error("Vendor name and category are required.");

  const vendor = await prisma.vendor.create({
    data: { name, category, contactName, phone, email, address, taxId, notes },
  });

  await logAction(user.id, "CREATE", "Vendor", vendor.id, name);
  revalidatePath("/procurement/vendors");
}
