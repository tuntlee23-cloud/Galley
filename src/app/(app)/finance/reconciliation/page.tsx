import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { createReconciliation, completeReconciliation } from "./actions";

export default async function ReconciliationPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";
  const isCFO = user.role === "DEPARTMENT_HEAD" && user.department === "FINANCE";

  const recs = await prisma.bankReconciliation.findMany({
    orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }],
    include: { preparedBy: true },
  });

  return (
    <div>
      <div className="topbar">
        <h1>Bank Reconciliation</h1>
      </div>

      {canAct && (
        <div className="card">
          <h3>New Reconciliation</h3>
          <form action={createReconciliation}>
            <div className="grid-2">
              <div>
                <label>Month</label>
                <input name="periodMonth" type="number" min={1} max={12} required defaultValue={new Date().getMonth() + 1} />
              </div>
              <div>
                <label>Year</label>
                <input name="periodYear" type="number" required defaultValue={new Date().getFullYear()} />
              </div>
            </div>
            <label>Bank Name</label>
            <input name="bankName" required placeholder="e.g. Bank of Bhutan" />
            <div className="grid-2">
              <div>
                <label>Bank Statement Balance (Nu)</label>
                <input name="statementBalance" type="number" step="0.01" required />
              </div>
              <div>
                <label>System / Ledger Balance (Nu)</label>
                <input name="systemBalance" type="number" step="0.01" required />
              </div>
            </div>
            <label>Explanation of Differences</label>
            <textarea name="notes" rows={3} />
            <div className="actions-row">
              <button type="submit">Save Draft</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Reconciliations</h3>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Bank</th>
              <th>Statement</th>
              <th>System</th>
              <th>Difference</th>
              <th>Prepared By</th>
              <th>Status</th>
              {isCFO && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {recs.map((r) => (
              <tr key={r.id}>
                <td>{r.periodMonth}/{r.periodYear}</td>
                <td>{r.bankName}</td>
                <td>Nu {r.statementBalance.toLocaleString()}</td>
                <td>Nu {r.systemBalance.toLocaleString()}</td>
                <td style={{ color: r.difference === 0 ? "var(--ok)" : "var(--danger)" }}>
                  Nu {r.difference.toLocaleString()}
                  {r.notes && <div className="muted">{r.notes}</div>}
                </td>
                <td>{r.preparedBy.name}</td>
                <td><StatusBadge status={r.status} /></td>
                {isCFO && (
                  <td>
                    {r.status === "DRAFT" && (
                      <form action={completeReconciliation}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit">Mark Completed</button>
                      </form>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {recs.length === 0 && (
              <tr><td colSpan={8} className="muted">No reconciliations yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
