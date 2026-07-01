import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import Attachments from "@/components/Attachments";
import { createRequisition, advanceRequisitionStatus, forwardVendorBill } from "./actions";

const NEXT_STEP: Record<string, { label: string; next: string } | undefined> = {
  REQUESTED: { label: "Approve", next: "APPROVED" },
  APPROVED: { label: "Mark Ordered", next: "ORDERED" },
  ORDERED: { label: "Mark Goods Received", next: "RECEIVED" },
};

export default async function ProcurementPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "PROCUREMENT" || user.role === "IT_ADMIN";

  const [requisitions, attachments] = await Promise.all([
    prisma.requisition.findMany({
      orderBy: { createdAt: "desc" },
      include: { raisedBy: true, vendorBills: true },
      take: 30,
    }),
    prisma.attachment.findMany({ where: { entityType: "Requisition" } }),
  ]);
  const attachByReq: Record<string, typeof attachments> = {};
  for (const a of attachments) (attachByReq[a.entityId] ??= []).push(a);

  return (
    <div>
      <div className="topbar">
        <h1>Procurement / Operations</h1>
      </div>

      <div className="grid-2" style={{ marginBottom: "1rem" }}>
        <Link href="/procurement/vendors" className="card" style={{ display: "block" }}>
          <h3>Vendor &amp; Supplier Records →</h3>
          <p className="muted">Contact details, categories, tax IDs</p>
        </Link>
        <Link href="/procurement/inventory" className="card" style={{ display: "block" }}>
          <h3>Inventory →</h3>
          <p className="muted">Stock levels, low-stock alerts, adjustments</p>
        </Link>
      </div>

      {canAct && (
        <div className="card">
          <h3>New Purchase Requisition</h3>
          <form action={createRequisition}>
            <label>Item / Service Description</label>
            <input name="itemDescription" required />
            <div className="grid-2">
              <div>
                <label>Vendor</label>
                <input name="vendor" required />
              </div>
              <div>
                <label>Quoted Amount</label>
                <input name="quotedAmount" type="number" step="0.01" required />
              </div>
            </div>
            <div className="actions-row">
              <button type="submit">Raise Requisition</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Requisitions</h3>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Vendor</th>
              <th>Amount</th>
              <th>Raised By</th>
              <th>Status</th>
              {canAct && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {requisitions.map((r) => {
              const step = NEXT_STEP[r.status];
              return (
                <tr key={r.id}>
                  <td>
                    {r.itemDescription}
                    <Attachments entityType="Requisition" entityId={r.id} initial={attachByReq[r.id] ?? []} canUpload={canAct} />
                  </td>
                  <td>{r.vendor}</td>
                  <td>{r.quotedAmount.toLocaleString()}</td>
                  <td>{r.raisedBy.name}</td>
                  <td><StatusBadge status={r.status} /></td>
                  {canAct && (
                    <td>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        {step && (
                          <form action={advanceRequisitionStatus}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="nextStatus" value={step.next} />
                            <button type="submit">{step.label}</button>
                          </form>
                        )}
                        {r.status === "RECEIVED" && r.vendorBills.length === 0 && (
                          <details>
                            <summary className="muted" style={{ cursor: "pointer" }}>Forward bill to Finance</summary>
                            <form action={forwardVendorBill} style={{ marginTop: "0.5rem", minWidth: 200 }}>
                              <input type="hidden" name="requisitionId" value={r.id} />
                              <label>Bill Reference</label>
                              <input name="billReference" required />
                              <label>Amount</label>
                              <input name="amount" type="number" step="0.01" defaultValue={r.quotedAmount} required />
                              <button type="submit" style={{ marginTop: "0.5rem" }}>Forward</button>
                            </form>
                          </details>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
            {requisitions.length === 0 && (
              <tr><td colSpan={6} className="muted">No requisitions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
