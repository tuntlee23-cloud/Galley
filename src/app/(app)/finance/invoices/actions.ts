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

export async function createInvoice(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const invoiceNo = String(formData.get("invoiceNo") || "").trim();
  const customerName = String(formData.get("customerName") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const amount = parseFloat(String(formData.get("amount") || "0")) || 0;
  const dueDate = new Date(String(formData.get("dueDate") || ""));
  const notes = String(formData.get("notes") || "").trim() || null;

  if (!invoiceNo || !customerName || !description || !amount || isNaN(dueDate.getTime())) {
    throw new Error("All fields are required.");
  }

  const invoice = await prisma.invoice.create({
    data: { invoiceNo, customerName, description, amount, dueDate, notes, createdById: user.id },
  });

  await logAction(user.id, "CREATE", "Invoice", invoice.id, `${invoiceNo} — ${customerName}`);
  revalidatePath("/finance/invoices");
  revalidatePath("/finance");
}

export async function updateInvoiceStatus(formData: FormData) {
  const user = await requireUser();
  assertFinance(user);

  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as "DRAFT" | "SENT" | "PAID" | "OVERDUE" | "VOID";
  const paidDate = status === "PAID" ? new Date() : null;

  await prisma.invoice.update({ where: { id }, data: { status, paidDate } });
  await logAction(user.id, "UPDATE", "Invoice", id, `Status → ${status}`);
  revalidatePath("/finance/invoices");
  revalidatePath("/finance");
}
