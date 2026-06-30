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

export async function createRequisition(formData: FormData) {
  const user = await requireUser();
  assertProcurement(user);

  const itemDescription = String(formData.get("itemDescription") || "").trim();
  const vendor = String(formData.get("vendor") || "").trim();
  const quotedAmount = parseFloat(String(formData.get("quotedAmount") || "0")) || 0;

  if (!itemDescription || !vendor) throw new Error("Item and vendor are required.");

  const req = await prisma.requisition.create({
    data: { itemDescription, vendor, quotedAmount, raisedById: user.id },
  });

  await logAction(user.id, "CREATE", "Requisition", req.id, itemDescription);
  revalidatePath("/procurement");
}

export async function advanceRequisitionStatus(formData: FormData) {
  const user = await requireUser();
  assertProcurement(user);
  const id = String(formData.get("id"));
  const nextStatus = String(formData.get("nextStatus")) as
    | "APPROVED"
    | "ORDERED"
    | "RECEIVED"
    | "REJECTED";

  await prisma.requisition.update({ where: { id }, data: { status: nextStatus } });
  await logAction(user.id, "STATUS_CHANGE", "Requisition", id, nextStatus);
  revalidatePath("/procurement");
}

export async function forwardVendorBill(formData: FormData) {
  const user = await requireUser();
  assertProcurement(user);

  const requisitionId = String(formData.get("requisitionId"));
  const amount = parseFloat(String(formData.get("amount") || "0")) || 0;
  const billReference = String(formData.get("billReference") || "").trim();

  const bill = await prisma.vendorBill.create({
    data: { requisitionId, amount, billReference, forwardedToFinance: true },
  });
  await prisma.requisition.update({ where: { id: requisitionId }, data: { status: "RECEIVED" } });

  await logAction(user.id, "FORWARD_TO_FINANCE", "VendorBill", bill.id, billReference);
  revalidatePath("/procurement");
  revalidatePath("/finance");
}
