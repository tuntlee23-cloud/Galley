import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createBudgetLine, updateActual } from "./actions";

export default async function BudgetPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";

  const currentYear = new Date().getFullYear();
  const lines = await prisma.grantBudgetLine.findMany({ orderBy: [{ fiscalYear: "desc" }, { category: "asc" }] });

  const byYear: Record<number, typeof lines> = {};
  for (const l of lines) {
    if (!byYear[l.fiscalYear]) byYear[l.fiscalYear] = [];
    byYear[l.fiscalYear].push(l);
  }

  return (
    <div>
      <div className="topbar">
        <h1>Grant Budget Tracking</h1>
        <p className="muted">DGIF grant funds — budget vs. actual per fiscal year</p>
      </div>

      {canAct && (
        <div className="card">
          <h3>Add Budget Line</h3>
          <form action={createBudgetLine}>
            <div className="grid-2">
              <div>
                <label>Fiscal Year</label>
                <input name="fiscalYear" type="number" required defaultValue={currentYear} />
              </div>
              <div>
                <label>Grant Source</label>
                <input name="grantSource" defaultValue="DGIF" required />
              </div>
            </div>
            <label>Category</label>
            <input name="category" required placeholder="e.g. Construction – Civil Works" />
            <label>Budgeted Amount (Nu)</label>
            <input name="budgetedAmount" type="number" step="0.01" required />
            <label>Notes</label>
            <textarea name="notes" rows={2} />
            <div className="actions-row">
              <button type="submit">Add Line</button>
            </div>
          </form>
        </div>
      )}

      {Object.entries(byYear)
        .sort(([a], [b]) => Number(b) - Number(a))
        .map(([year, yearLines]) => {
          const totalBudget = yearLines.reduce((s, l) => s + l.budgetedAmount, 0);
          const totalActual = yearLines.reduce((s, l) => s + l.actualAmount, 0);
          const variance = totalBudget - totalActual;
          return (
            <div key={year} className="card">
              <h3>FY {year} — {yearLines[0].grantSource}</h3>
              <div className="muted" style={{ marginBottom: "0.75rem" }}>
                Budget: Nu {totalBudget.toLocaleString()} &nbsp;|&nbsp;
                Actual: Nu {totalActual.toLocaleString()} &nbsp;|&nbsp;
                <span style={{ color: variance >= 0 ? "var(--ok)" : "var(--danger)" }}>
                  Variance: Nu {Math.abs(variance).toLocaleString()} {variance >= 0 ? "under" : "OVER"}
                </span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Budgeted</th>
                    <th>Actual</th>
                    <th>Variance</th>
                    {canAct && <th>Update Actual</th>}
                  </tr>
                </thead>
                <tbody>
                  {yearLines.map((l) => {
                    const v = l.budgetedAmount - l.actualAmount;
                    return (
                      <tr key={l.id}>
                        <td>{l.category}{l.notes && <div className="muted">{l.notes}</div>}</td>
                        <td>Nu {l.budgetedAmount.toLocaleString()}</td>
                        <td>Nu {l.actualAmount.toLocaleString()}</td>
                        <td style={{ color: v >= 0 ? "var(--ok)" : "var(--danger)" }}>
                          {v >= 0 ? "+" : ""}Nu {v.toLocaleString()}
                        </td>
                        {canAct && (
                          <td>
                            <form action={updateActual} className="inline">
                              <input type="hidden" name="id" value={l.id} />
                              <input name="actualAmount" type="number" step="0.01" defaultValue={l.actualAmount} style={{ width: 100 }} />
                              <button type="submit">Save</button>
                            </form>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      {lines.length === 0 && (
        <div className="card muted">No budget lines yet.</div>
      )}
    </div>
  );
}
