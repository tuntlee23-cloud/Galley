import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAccount } from "./actions";

const TYPE_ORDER = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"] as const;

export default async function ChartOfAccountsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";

  const accounts = await prisma.chartOfAccount.findMany({
    orderBy: [{ type: "asc" }, { code: "asc" }],
    include: { _count: { select: { journalEntries: true } } },
  });

  const byType: Record<string, typeof accounts> = {};
  for (const t of TYPE_ORDER) byType[t] = [];
  for (const a of accounts) byType[a.type]?.push(a);

  return (
    <div>
      <div className="topbar">
        <h1>Chart of Accounts</h1>
      </div>
      <p className="muted" style={{ marginBottom: "1rem" }}>
        Accounts link journal entries to financial statements. Assign an account when posting a
        journal entry to have it appear in the Income Statement or Balance Sheet.
      </p>

      {canAct && (
        <div className="card">
          <h3>Add Account</h3>
          <form action={createAccount}>
            <div className="grid-2">
              <div>
                <label>Account Code</label>
                <input name="code" required placeholder="e.g. 1100" />
              </div>
              <div>
                <label>Account Name</label>
                <input name="name" required placeholder="e.g. Cash at Bank" />
              </div>
            </div>
            <label>Type</label>
            <select name="type" defaultValue="ASSET">
              <option value="ASSET">Asset</option>
              <option value="LIABILITY">Liability</option>
              <option value="EQUITY">Equity</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
            <label>Description</label>
            <input name="description" />
            <div className="actions-row">
              <button type="submit">Add Account</button>
            </div>
          </form>
        </div>
      )}

      {TYPE_ORDER.map((type) => {
        const list = byType[type] || [];
        return (
          <div key={type} className="card">
            <h3>{type}</h3>
            {list.length === 0 ? (
              <p className="muted">No accounts yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Journal Entries</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.id}>
                      <td>{a.code}</td>
                      <td>{a.name}</td>
                      <td>{a.description || "—"}</td>
                      <td>{a._count.journalEntries}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        );
      })}
    </div>
  );
}
