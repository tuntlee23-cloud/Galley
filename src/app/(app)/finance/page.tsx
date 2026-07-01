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

  const [entries, payroll, billed, chartAccounts] = await Promise.all([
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
  ]);

  return (
    <div>
      <div className="topbar">
        <h1>Finance</h1>
      </div>

      <div className="grid-2" style={{ marginBottom: "1rem" }}>
        <Link href="/finance/assets" className="card" style={{ display: "block" }}>
          <h3>Fixed Asset Register →</h3>
          <p className="muted">Vehicles, equipment, construction-in-progress, depreciation</p>
        </Link>
        <Link href="/finance/budget" className="card" style={{ display: "block" }}>
          <h3>Grant Budget Tracking →</h3>
          <p className="muted">DGIF grant funds — budget vs. actual</p>
        </Link>
        <Link href="/finance/reconciliation" className="card" style={{ display: "block" }}>
          <h3>Bank Reconciliation →</h3>
          <p className="muted">Monthly statement vs. ledger reconciliations</p>
        </Link>
        <Link href="/finance/accounts" className="card" style={{ display: "block" }}>
          <h3>Chart of Accounts →</h3>
          <p className="muted">Define account codes (Asset, Liability, Equity, Income, Expense)</p>
        </Link>
        <Link href="/finance/reports" className="card" style={{ display: "block" }}>
          <h3>Financial Reports →</h3>
          <p className="muted">Income statement, balance sheet, trial balance</p>
        </Link>
      </div>

      {canAct && (
        <div className="card">
          <h3>New Journal Entry (Maker)</h3>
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
                <label>Chart of Account (optional — links to reports)</label>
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
              <th>Checker</th>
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
                <td>{e.account}</td>
                <td>{e.debit.toLocaleString()}</td>
                <td>{e.credit.toLocaleString()}</td>
                <td>{e.maker.name}</td>
                <td>{e.checker ? e.checker.name : "—"}</td>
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
                          <button type="submit" style={{ marginTop: "0.4rem" }}>Save Corrections</button>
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
                          <label>Adjustment reason</label>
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
                      <div className="muted" style={{ fontSize: "0.8rem" }}>
                        Rejected: {e.rejectionNote}
                      </div>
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
                <th>Submitted By</th>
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
                  <td>{p.submittedBy.name}</td>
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
          <h3>Vendor Bills Awaiting Payment (from Procurement)</h3>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Raised By</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {billed.map((r) => (
                <tr key={r.id}>
                  <td>{r.itemDescription}</td>
                  <td>{r.vendor}</td>
                  <td>{r.quotedAmount.toLocaleString()}</td>
                  <td>{r.raisedBy.name}</td>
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
