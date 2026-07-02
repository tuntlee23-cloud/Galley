import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { createInvoice, updateInvoiceStatus } from "./actions";

export default async function InvoicesPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";

  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
    include: { createdBy: true },
  });

  const totalOutstanding = invoices
    .filter((i) => i.status === "SENT" || i.status === "OVERDUE")
    .reduce((s, i) => s + i.amount, 0);
  const totalPaid = invoices
    .filter((i) => i.status === "PAID")
    .reduce((s, i) => s + i.amount, 0);
  const overdue = invoices.filter((i) => i.status === "OVERDUE").length;

  const fmt = (n: number) => `Nu. ${n.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

  return (
    <div>
      <div className="topbar">
        <h1>Invoices</h1>
      </div>

      {/* KPI row */}
      <div className="grid-3" style={{ marginBottom: "1.25rem" }}>
        <div className="card" style={{ borderLeft: "4px solid var(--ok)" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)", textTransform: "uppercase" }}>Total Paid</div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--ok)", marginTop: "0.3rem" }}>{fmt(totalPaid)}</div>
        </div>
        <div className="card" style={{ borderLeft: "4px solid var(--accent)" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)", textTransform: "uppercase" }}>Outstanding</div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--accent)", marginTop: "0.3rem" }}>{fmt(totalOutstanding)}</div>
        </div>
        <div className="card" style={{ borderLeft: "4px solid var(--danger)" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)", textTransform: "uppercase" }}>Overdue</div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--danger)", marginTop: "0.3rem" }}>{overdue}</div>
        </div>
      </div>

      {canAct && (
        <div className="card">
          <h3>New Invoice</h3>
          <form action={createInvoice}>
            <div className="grid-2">
              <div>
                <label>Invoice No.</label>
                <input name="invoiceNo" required placeholder="INV-0001" />
              </div>
              <div>
                <label>Customer / Member Name</label>
                <input name="customerName" required placeholder="e.g. Druk Holdings Ltd" />
              </div>
            </div>
            <label>Description</label>
            <input name="description" required placeholder="e.g. Annual membership fee 2026" />
            <div className="grid-2">
              <div>
                <label>Amount (Nu.)</label>
                <input name="amount" type="number" step="0.01" required />
              </div>
              <div>
                <label>Due Date</label>
                <input name="dueDate" type="date" required />
              </div>
            </div>
            <label>Notes</label>
            <textarea name="notes" rows={2} />
            <div className="actions-row">
              <button type="submit">Create Invoice</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>All Invoices</h3>
        <table>
          <thead>
            <tr>
              <th>Invoice No.</th>
              <th>Customer</th>
              <th>Description</th>
              <th>Amount</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Created By</th>
              {canAct && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td style={{ fontWeight: 600 }}>{inv.invoiceNo}</td>
                <td>{inv.customerName}</td>
                <td>
                  {inv.description}
                  {inv.notes && <div className="muted" style={{ fontSize: "0.8rem" }}>{inv.notes}</div>}
                </td>
                <td style={{ fontWeight: 600 }}>{fmt(inv.amount)}</td>
                <td style={{ color: inv.status === "OVERDUE" ? "var(--danger)" : undefined }}>
                  {inv.dueDate.toLocaleDateString()}
                </td>
                <td><StatusBadge status={inv.status} /></td>
                <td>{inv.createdBy.name}</td>
                {canAct && (
                  <td>
                    {inv.status !== "PAID" && inv.status !== "VOID" && (
                      <form action={updateInvoiceStatus} className="inline" style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                        <input type="hidden" name="id" value={inv.id} />
                        {inv.status === "DRAFT" && (
                          <button name="status" value="SENT" type="submit">Mark Sent</button>
                        )}
                        {(inv.status === "SENT" || inv.status === "OVERDUE") && (
                          <button name="status" value="PAID" type="submit" style={{ background: "var(--ok)" }}>Mark Paid</button>
                        )}
                        {inv.status === "SENT" && (
                          <button name="status" value="OVERDUE" type="submit" className="danger">Mark Overdue</button>
                        )}
                        <button name="status" value="VOID" type="submit" className="danger">Void</button>
                      </form>
                    )}
                    {inv.paidDate && (
                      <div className="muted" style={{ fontSize: "0.8rem" }}>Paid {inv.paidDate.toLocaleDateString()}</div>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={8} className="muted">No invoices yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
