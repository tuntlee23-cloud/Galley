import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { createJournalEntry } from "../actions";

export default async function ExpensesPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";

  const [chartAccounts, expenses] = await Promise.all([
    prisma.chartOfAccount.findMany({
      where: { type: "EXPENSE" },
      orderBy: { code: "asc" },
    }),
    prisma.journalEntry.findMany({
      where: { chartOfAccount: { type: "EXPENSE" }, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      include: { maker: true, chartOfAccount: true },
      take: 100,
    }),
  ]);

  const totalExpenses = expenses.reduce((s, e) => s + e.debit - e.credit, 0);

  const byCategory: Record<string, number> = {};
  for (const e of expenses) {
    const key = e.chartOfAccount?.name ?? e.account;
    byCategory[key] = (byCategory[key] ?? 0) + (e.debit - e.credit);
  }
  const categories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const maxVal = categories[0]?.[1] ?? 1;

  const fmt = (n: number) => `Nu. ${n.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

  return (
    <div>
      <div className="topbar">
        <h1>Expenses</h1>
      </div>

      <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
        <div className="card" style={{ borderLeft: "4px solid var(--danger)" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)", textTransform: "uppercase" }}>Total Expenses (Approved)</div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--danger)", marginTop: "0.3rem" }}>{fmt(totalExpenses)}</div>
        </div>
        <div className="card" style={{ borderLeft: "4px solid var(--primary)" }}>
          <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)", textTransform: "uppercase" }}>Expense Categories</div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--primary)", marginTop: "0.3rem" }}>{categories.length}</div>
        </div>
      </div>

      {/* Category breakdown bar chart */}
      {categories.length > 0 && (
        <div className="card" style={{ marginBottom: "1.25rem" }}>
          <h3>Expense Breakdown</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}>
            {categories.map(([name, val]) => (
              <div key={name}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.2rem" }}>
                  <span>{name}</span>
                  <span style={{ fontWeight: 600 }}>{fmt(val)}</span>
                </div>
                <div style={{ height: 10, background: "var(--border)", borderRadius: 5 }}>
                  <div style={{
                    height: 10,
                    width: `${Math.max(2, (val / maxVal) * 100)}%`,
                    background: "var(--danger)",
                    borderRadius: 5,
                    transition: "width 0.3s",
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {canAct && (
        <div className="card">
          <h3>Record Expense</h3>
          <form action={createJournalEntry}>
            <div className="grid-2">
              <div>
                <label>Reference</label>
                <input name="reference" required placeholder="EXP-0001" />
              </div>
              <div>
                <label>Expense Category</label>
                <select name="accountId" required>
                  <option value="">— Select category —</option>
                  {chartAccounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <input type="hidden" name="account" value="Expense" />
            <label>Description</label>
            <textarea name="description" required rows={2} />
            <div className="grid-2">
              <div>
                <label>Amount (Debit)</label>
                <input name="debit" type="number" step="0.01" required />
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
        <h3>Approved Expense Entries</h3>
        <table>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Description</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Date</th>
              <th>By</th>
              <th>Grant</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id}>
                <td>{e.reference}</td>
                <td>{e.description}</td>
                <td>{e.chartOfAccount?.name ?? e.account}</td>
                <td style={{ fontWeight: 600 }}>{fmt(e.debit)}</td>
                <td>{e.createdAt.toLocaleDateString()}</td>
                <td>{e.maker.name}</td>
                <td>{e.grantFunded ? <StatusBadge status="DGIF" /> : "—"}</td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr><td colSpan={7} className="muted">No approved expense entries yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
