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

export async function createInventoryItem(formData: FormData) {
  const user = await requireUser();
  assertProcurement(user);

  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category"));
  const unit = String(formData.get("unit") || "").trim();
  const quantity = parseFloat(String(formData.get("quantity") || "0")) || 0;
  const minimumStock = parseFloat(String(formData.get("minimumStock") || "0")) || 0;
  const location = String(formData.get("location") || "").trim() || undefined;

  if (!name || !unit) throw new Error("Name and unit are required.");

  const item = await prisma.inventoryItem.create({
    data: {
      name,
      category: category as
        | "CONSTRUCTION_MATERIAL"
        | "FOOD_BEVERAGE"
        | "RETAIL"
        | "OFFICE_SUPPLIES"
        | "EQUIPMENT",
      unit,
      quantity,
      minimumStock,
      location,
    },
  });

  await logAction(user.id, "CREATE", "InventoryItem", item.id, name);
  revalidatePath("/procurement/inventory");
}

export async function adjustStock(formData: FormData) {
  const user = await requireUser();
  assertProcurement(user);

  const id = String(formData.get("id"));
  const delta = parseFloat(String(formData.get("delta") || "0"));
  const item = await prisma.inventoryItem.findUniqueOrThrow({ where: { id } });
  const newQty = Math.max(0, item.quantity + delta);

  await prisma.inventoryItem.update({ where: { id }, data: { quantity: newQty } });
  await logAction(user.id, "STOCK_ADJUST", "InventoryItem", id, `${delta > 0 ? "+" : ""}${delta} → ${newQty}`);
  revalidatePath("/procurement/inventory");
}
