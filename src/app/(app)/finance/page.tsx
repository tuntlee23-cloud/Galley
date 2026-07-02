import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import Link from "next/link";
import {
  createJournalEntry,
  editJournalEntry,
  decideJournalEntry,
  createAdjustingEntry,
  processPayrollInstruction,
  forwardVendorBillForPayment,
} from "./actions";

export default async function FinancePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isCFO = user.role === "DEPARTMENT_HEAD" && user.department === "FINANCE";
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";

  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);

  const [
    entries,
    payroll,
    billed,
    chartAccounts,
    invoices,
    recentEntries,
    latestRecon,
    outstandingInvoices,
    overdueInvoices,
  ] = await Promise.all([
    prisma.journalEntry.findMany({
      orderBy: { createdAt: "desc" },
      include: { maker: true, checker: true, chartOfAccount: true },
      take: 50,
    }),
    prisma.payrollInstruction.findMany({
      where: { status: "SUBMITTED" },
      orderBy: { createdAt: "desc" },
      include: { submittedBy: true },
    }),
    prisma.requisition.findMany({
      where: { status: "RECEIVED" },
      include: { vendorBills: true, raisedBy: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.chartOfAccount.findMany({ orderBy: [{ type: "asc" }, { code: "asc" }] }),
    prisma.invoice.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { createdBy: true } }),
    prisma.journalEntry.findMany({
      where: { status: "APPROVED", createdAt: { gte: yearStart } },
      include: { chartOfAccount: true },
    }),
    prisma.bankReconciliation.findFirst({
      where: { status: "COMPLETED" },
      orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }],
    }),
    prisma.invoice.aggregate({
      where: { status: { in: ["SENT", "OVERDUE"] } },
      _sum: { amount: true },
    }),
    prisma.invoice.count({ where: { status: "OVERDUE" } }),
  ]);

  const income = recentEntries
    .filter((e) => e.chartOfAccount?.type === "INCOME")
    .reduce((s, e) => s + e.credit - e.debit, 0);
  const expenses = recentEntries
    .filter((e) => e.chartOfAccount?.type === "EXPENSE")
    .reduce((s, e) => s + e.debit - e.credit, 0);
  const netSurplus = income - expenses;
  const pendingApprovals = entries.filter((e) => e.status === "PENDING").length;

  const fmt = (n: number) =>
    `Nu. ${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

  const NAV = [
    { href: "/finance/invoices", label: "Invoices", icon: "🧾", desc: "Receivables — create & track invoices" },
    { href: "/finance/expenses", label: "Expenses", icon: "💸", desc: "Categorised expense entries" },
    { href: "/finance/assets", label: "Fixed Assets", icon: "🏗️", desc: "Vehicles, equipment, depreciation" },
    { href: "/finance/budget", label: "Grant Budget", icon: "🏛️", desc: "DGIF budget vs. actual tracking" },
    { href: "/finance/reconciliation", label: "Bank Recon.", icon: "🏦", desc: "Monthly statement reconciliation" },
    { href: "/finance/accounts", label: "Chart of Accounts", icon: "📊", desc: "Account codes and types" },
    { href: "/finance/reports", label: "Reports", icon: "📈", desc: "P&L, Balance Sheet, Trial Balance" },
  ];

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Finance</h1>
          <p className="muted" style={{ margin: 0 }}>Royal Bhutan Country Club Ltd · FY {now.getFullYear()}</p>
        </div>
      </div>

      {/* KPI tiles */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        <div className="card" style={{ borderTop: "3px solid var(--ok)", marginBottom: 0 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Income (YTD)</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--ok)", margin: "0.3rem 0 0" }}>{fmt(income)}</div>
        </div>
        <div className="card" style={{ borderTop: "3px solid var(--danger)", marginBottom: 0 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Expenses (YTD)</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--danger)", margin: "0.3rem 0 0" }}>{fmt(expenses)}</div>
        </div>
        <div className="card" style={{ borderTop: `3px solid ${netSurplus >= 0 ? "var(--ok)" : "var(--danger)"}`, marginBottom: 0 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Net Surplus</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: netSurplus >= 0 ? "var(--ok)" : "var(--danger)", margin: "0.3rem 0 0" }}>
            {netSurplus < 0 ? "−" : ""}{fmt(netSurplus)}
          </div>
        </div>
        <div className="card" style={{ borderTop: "3px solid var(--accent)", marginBottom: 0 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Outstanding Invoices</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--accent)", margin: "0.3rem 0 0" }}>
            {fmt(outstandingInvoices._sum.amount ?? 0)}
          </div>
          {overdueInvoices > 0 && <div style={{ fontSize: "0.8rem", color: "var(--danger)" }}>{overdueInvoices} overdue</div>}
        </div>
        <div className="card" style={{ borderTop: "3px solid var(--primary)", marginBottom: 0 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Pending Approvals</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--primary)", margin: "0.3rem 0 0" }}>{pendingApprovals}</div>
          <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>journal entries</div>
        </div>
        {latestRecon && (
          <div className="card" style={{ borderTop: "3px solid var(--primary)", marginBottom: 0 }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Bank Balance</div>
            <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--primary)", margin: "0.3rem 0 0" }}>{fmt(latestRecon.systemBalance)}</div>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{latestRecon.bankName}</div>
          </div>
        )}
      </div>

      {/* Module navigation */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} style={{ display: "block", background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 8, padding: "1rem", textDecoration: "none", color: "inherit" }} className="dept-card">
            <div style={{ fontSize: "1.4rem", marginBottom: "0.35rem" }}>{n.icon}</div>
            <div style={{ fontWeight: 600, color: "var(--primary)", marginBottom: "0.15rem" }}>{n.label}</div>
            <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{n.desc}</div>
          </Link>
        ))}
      </div>

      {/* Recent invoices */}
      {invoices.length > 0 && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h3 style={{ margin: 0 }}>Recent Invoices</h3>
            <Link href="/finance/invoices" style={{ fontSize: "0.85rem", color: "var(--primary)" }}>View all →</Link>
          </div>
          <table>
            <thead>
              <tr>
                <th>Invoice No.</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td style={{ fontWeight: 600 }}>{inv.invoiceNo}</td>
                  <td>{inv.customerName}</td>
                  <td>Nu. {inv.amount.toLocaleString()}</td>
                  <td>{inv.dueDate.toLocaleDateString()}</td>
                  <td><StatusBadge status={inv.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canAct && (
        <div className="card">
          <h3>New Journal Entry</h3>
          <form action={createJournalEntry}>
            <div className="grid-2">
              <div>
                <label>Reference</label>
                <input name="reference" required placeholder="JE-0002" />
              </div>
              <div>
                <label>Account (free-text)</label>
                <input name="account" required placeholder="e.g. Construction in Progress" />
              </div>
            </div>
            {chartAccounts.length > 0 && (
              <>
                <label>Chart of Account (optional)</label>
                <select name="accountId" defaultValue="">
                  <option value="">— not linked —</option>
                  {chartAccounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.code} — {a.name} ({a.type})</option>
                  ))}
                </select>
              </>
            )}
            <label>Description</label>
            <textarea name="description" required rows={2} />
            <div className="grid-2">
              <div>
                <label>Debit</label>
                <input name="debit" type="number" step="0.01" defaultValue={0} />
              </div>
              <div>
                <label>Credit</label>
                <input name="credit" type="number" step="0.01" defaultValue={0} />
              </div>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <input name="grantFunded" type="checkbox" style={{ width: "auto" }} /> Grant-funded (DGIF)
            </label>
            <div className="actions-row">
              <button type="submit">Submit for Approval</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Journal Entries — Maker-Checker</h3>
        <table>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Description</th>
              <th>Account</th>
              <th>Debit</th>
              <th>Credit</th>
              <th>Maker</th>
              <th>Status</th>
              {isCFO && <th>CFO Action</th>}
              {canAct && <th>Edit / Adjust</th>}
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td>{e.reference}{e.grantFunded ? " 🏛" : ""}</td>
                <td>{e.description}</td>
                <td>{e.chartOfAccount ? `${e.chartOfAccount.code} — ${e.chartOfAccount.name}` : e.account}</td>
                <td>{e.debit.toLocaleString()}</td>
                <td>{e.credit.toLocaleString()}</td>
                <td>{e.maker.name}</td>
                <td><StatusBadge status={e.status} /></td>
                {isCFO && (
                  <td>
                    {e.status === "PENDING" && e.makerId !== user.id ? (
                      <form action={decideJournalEntry} className="inline">
                        <input type="hidden" name="id" value={e.id} />
                        <button name="decision" value="APPROVE" type="submit">Approve</button>
                        <button name="decision" value="REJECT" type="submit" className="danger">Reject</button>
                      </form>
                    ) : e.status === "PENDING" ? (
                      <span className="muted">Maker cannot self-approve</span>
                    ) : null}
                  </td>
                )}
                {canAct && (
                  <td>
                    {e.status === "PENDING" && e.makerId === user.id && (
                      <details>
                        <summary className="muted" style={{ cursor: "pointer" }}>Edit</summary>
                        <form action={editJournalEntry} style={{ marginTop: "0.5rem", minWidth: 200 }}>
                          <input type="hidden" name="id" value={e.id} />
                          <label>Description</label>
                          <input name="description" defaultValue={e.description} required />
                          <label>Account</label>
                          <input name="account" defaultValue={e.account} required />
                          <div className="grid-2">
                            <div>
                              <label>Debit</label>
                              <input name="debit" type="number" step="0.01" defaultValue={e.debit} />
                            </div>
                            <div>
                              <label>Credit</label>
                              <input name="credit" type="number" step="0.01" defaultValue={e.credit} />
                            </div>
                          </div>
                          <button type="submit" style={{ marginTop: "0.4rem" }}>Save</button>
                        </form>
                      </details>
                    )}
                    {e.status === "APPROVED" && (
                      <details>
                        <summary className="muted" style={{ cursor: "pointer" }}>Adjust</summary>
                        <form action={createAdjustingEntry} style={{ marginTop: "0.5rem", minWidth: "220px" }}>
                          <input type="hidden" name="originalId" value={e.id} />
                          <label>New reference</label>
                          <input name="reference" required />
                          <label>Reason</label>
                          <input name="description" required />
                          <div className="grid-2">
                            <div>
                              <label>Debit</label>
                              <input name="debit" type="number" step="0.01" defaultValue={0} />
                            </div>
                            <div>
                              <label>Credit</label>
                              <input name="credit" type="number" step="0.01" defaultValue={0} />
                            </div>
                          </div>
                          <button type="submit" style={{ marginTop: "0.5rem" }}>Raise Adjustment</button>
                        </form>
                      </details>
                    )}
                    {e.status === "REJECTED" && e.rejectionNote && (
                      <div className="muted" style={{ fontSize: "0.8rem" }}>Rejected: {e.rejectionNote}</div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canAct && payroll.length > 0 && (
        <div className="card">
          <h3>Payroll Instructions from HR</h3>
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Employee</th>
                <th>Gross</th>
                <th>Deductions</th>
                <th>Net</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payroll.map((p) => (
                <tr key={p.id}>
                  <td>{p.periodMonth}/{p.periodYear}</td>
                  <td>{p.employeeName}</td>
                  <td>{p.grossSalary.toLocaleString()}</td>
                  <td>{(p.taxDeduction + p.welfareDeduction).toLocaleString()}</td>
                  <td>{(p.grossSalary - p.taxDeduction - p.welfareDeduction).toLocaleString()}</td>
                  <td>
                    <form action={processPayrollInstruction} className="inline">
                      <input type="hidden" name="id" value={p.id} />
                      <button name="decision" value="PROCESSED" type="submit">Process</button>
                      <button name="decision" value="REJECTED" type="submit" className="danger">Reject</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canAct && billed.length > 0 && (
        <div className="card">
          <h3>Vendor Bills Awaiting Payment</h3>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {billed.map((r) => (
                <tr key={r.id}>
                  <td>{r.itemDescription}</td>
                  <td>{r.vendor}</td>
                  <td>{r.quotedAmount.toLocaleString()}</td>
                  <td>
                    <form action={forwardVendorBillForPayment}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit">Mark Paid</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
