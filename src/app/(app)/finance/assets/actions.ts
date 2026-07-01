"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAction } from "@/lib/audit";

function assertFinance(user: { department: string | null; role: string }) {
  if (user.department !== "FINANCE" && user.role !== "IT_ADMIN") {
    throw new Error("FORBIDDEN: Finance department access required.");
  }
}

export async function createFixedAsset(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category"));
  const cost = parseFloat(String(formData.get("cost") || "0")) || 0;
  const acquisitionDate = new Date(String(formData.get("acquisitionDate")));
  const depreciationRate = parseFloat(String(formData.get("depreciationRate") || "0")) || 0;
  const location = String(formData.get("location") || "").trim() || undefined;
  const notes = String(formData.get("notes") || "").trim() || undefined;

  if (!name || isNaN(acquisitionDate.getTime())) {
    throw new Error("Name and acquisition date are required.");
  }

  const asset = await prisma.fixedAsset.create({
    data: {
      name,
      category: category as "LAND" | "BUILDING" | "VEHICLE" | "EQUIPMENT" | "CIP",
      cost,
      acquisitionDate,
      depreciationRate,
      location,
      notes,
    },
  });

  await logAction(user.id, "CREATE", "FixedAsset", asset.id, name);
  revalidatePath("/finance/assets");
}

export async function recordDepreciation(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  const id = String(formData.get("id"));
  const amount = parseFloat(String(formData.get("amount") || "0")) || 0;

  const asset = await prisma.fixedAsset.findUniqueOrThrow({ where: { id } });
  await prisma.fixedAsset.update({
    where: { id },
    data: { accumulatedDepreciation: asset.accumulatedDepreciation + amount },
  });

  await logAction(user.id, "DEPRECIATION", "FixedAsset", id, `Nu ${amount}`);
  revalidatePath("/finance/assets");
}

export async function disposeAsset(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);
  const id = String(formData.get("id"));
  const disposalDate = new Date(String(formData.get("disposalDate")));

  await prisma.fixedAsset.update({ where: { id }, data: { disposalDate } });
  await logAction(user.id, "DISPOSE", "FixedAsset", id);
  revalidatePath("/finance/assets");
}
