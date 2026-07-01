import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

type AccountLine = {
  code: string;
  name: string;
  debit: number;
  credit: number;
};

export default async function FinancialReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;
  const canView = user.department === "FINANCE" || user.role === "IT_ADMIN";
  if (!canView) {
    return (
      <div className="card">
        <h1>Financial Reports</h1>
        <p className="muted">Restricted to the Finance department.</p>
      </div>
    );
  }

  const params = await searchParams;
  const currentYear = new Date().getFullYear();
  const year = parseInt(params.year || String(currentYear), 10);
  const month = params.month ? parseInt(params.month, 10) : undefined;

  const dateFrom = month
    ? new Date(year, month - 1, 1)
    : new Date(year, 0, 1);
  const dateTo = month
    ? new Date(year, month, 0, 23, 59, 59)
    : new Date(year, 11, 31, 23, 59, 59);

  // All approved entries linked to chart-of-accounts within the period
  const entries = await prisma.journalEntry.findMany({
    where: {
      status: "APPROVED",
      chartOfAccount: { isNot: null },
      createdAt: { gte: dateFrom, lte: dateTo },
    },
    include: { chartOfAccount: true },
  });

  // Also grab all accounts for balance sheet completeness
  const allAccounts = await prisma.chartOfAccount.findMany({ orderBy: { code: "asc" } });

  // Aggregate by account
  const totals: Record<string, { account: NonNullable<(typeof entries)[0]["chartOfAccount"]>; debit: number; credit: number }> = {};

  for (const e of entries) {
    const coa = e.chartOfAccount!;
    if (!totals[coa.id]) totals[coa.id] = { account: coa, debit: 0, credit: 0 };
    totals[coa.id].debit += e.debit;
    totals[coa.id].credit += e.credit;
  }

  const lines = Object.values(totals);

  const byType = (type: string): AccountLine[] =>
    lines
      .filter((l) => l.account.type === type)
      .map((l) => ({ code: l.account.code, name: l.account.name, debit: l.debit, credit: l.credit }))
      .sort((a, b) => a.code.localeCompare(b.code));

  const totalIncome = byType("INCOME").reduce((s, l) => s + l.credit - l.debit, 0);
  const totalExpense = byType("EXPENSE").reduce((s, l) => s + l.debit - l.credit, 0);
  const netSurplus = totalIncome - totalExpense;

  const totalAssets = byType("ASSET").reduce((s, l) => s + l.debit - l.credit, 0);
  const totalLiabilities = byType("LIABILITY").reduce((s, l) => s + l.credit - l.debit, 0);
  const totalEquity = byType("EQUITY").reduce((s, l) => s + l.credit - l.debit, 0);

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <div>
      <div className="topbar">
        <h1>Financial Reports</h1>
      </div>

      {/* Period filter */}
      <div className="card">
        <form method="GET" style={{ display: "flex", gap: "1rem", alignItems: "flex-end" }}>
          <div>
            <label>Year</label>
            <select name="year" defaultValue={year}>
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Month (leave blank for full year)</label>
            <select name="month" defaultValue={month || ""}>
              <option value="">Full year</option>
              {MONTHS.map((m, i) => (
                <option key={i + 1} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <button type="submit">View</button>
        </form>
      </div>

      <p className="muted" style={{ marginBottom: "1rem" }}>
        Period: {dateFrom.toLocaleDateString()} – {dateTo.toLocaleDateString()}.
        Only <strong>approved</strong> journal entries linked to a Chart of Account are included.
        {entries.length === 0 && " No qualifying entries found — post journal entries and link them to accounts to see reports."}
      </p>

      <div className="grid-2">
        {/* Income Statement */}
        <div className="card">
          <h3>Income Statement</h3>
          <table>
            <tbody>
              {byType("INCOME").length > 0 && (
                <>
                  <tr><td colSpan={2} style={{ fontWeight: 600, color: "var(--muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Income</td></tr>
                  {byType("INCOME").map((l) => (
                    <tr key={l.code}>
                      <td>{l.code} — {l.name}</td>
                      <td style={{ textAlign: "right" }}>Nu {(l.credit - l.debit).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid var(--border)" }}>
                    <td style={{ fontWeight: 600 }}>Total Income</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>Nu {totalIncome.toLocaleString()}</td>
                  </tr>
                </>
              )}
              {byType("EXPENSE").length > 0 && (
                <>
                  <tr><td colSpan={2} style={{ fontWeight: 600, color: "var(--muted)", fontSize: "0.75rem", textTransform: "uppercase", paddingTop: "0.75rem" }}>Expenses</td></tr>
                  {byType("EXPENSE").map((l) => (
                    <tr key={l.code}>
                      <td>{l.code} — {l.name}</td>
                      <td style={{ textAlign: "right" }}>Nu {(l.debit - l.credit).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid var(--border)" }}>
                    <td style={{ fontWeight: 600 }}>Total Expenses</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>Nu {totalExpense.toLocaleString()}</td>
                  </tr>
                </>
              )}
              {(byType("INCOME").length > 0 || byType("EXPENSE").length > 0) && (
                <tr style={{ borderTop: "3px double var(--border)", background: netSurplus >= 0 ? "#d8f0de" : "#fbdcda" }}>
                  <td style={{ fontWeight: 700 }}>{netSurplus >= 0 ? "Net Surplus" : "Net Deficit"}</td>
                  <td style={{ textAlign: "right", fontWeight: 700, color: netSurplus >= 0 ? "var(--ok)" : "var(--danger)" }}>
                    Nu {Math.abs(netSurplus).toLocaleString()}
                  </td>
                </tr>
              )}
              {byType("INCOME").length === 0 && byType("EXPENSE").length === 0 && (
                <tr><td colSpan={2} className="muted">No income or expense entries for this period.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Balance Sheet */}
        <div className="card">
          <h3>Balance Sheet</h3>
          <table>
            <tbody>
              {byType("ASSET").length > 0 && (
                <>
                  <tr><td colSpan={2} style={{ fontWeight: 600, color: "var(--muted)", fontSize: "0.75rem", textTransform: "uppercase" }}>Assets</td></tr>
                  {byType("ASSET").map((l) => (
                    <tr key={l.code}>
                      <td>{l.code} — {l.name}</td>
                      <td style={{ textAlign: "right" }}>Nu {(l.debit - l.credit).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid var(--border)" }}>
                    <td style={{ fontWeight: 600 }}>Total Assets</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>Nu {totalAssets.toLocaleString()}</td>
                  </tr>
                </>
              )}
              {byType("LIABILITY").length > 0 && (
                <>
                  <tr><td colSpan={2} style={{ fontWeight: 600, color: "var(--muted)", fontSize: "0.75rem", textTransform: "uppercase", paddingTop: "0.75rem" }}>Liabilities</td></tr>
                  {byType("LIABILITY").map((l) => (
                    <tr key={l.code}>
                      <td>{l.code} — {l.name}</td>
                      <td style={{ textAlign: "right" }}>Nu {(l.credit - l.debit).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid var(--border)" }}>
                    <td style={{ fontWeight: 600 }}>Total Liabilities</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>Nu {totalLiabilities.toLocaleString()}</td>
                  </tr>
                </>
              )}
              {byType("EQUITY").length > 0 && (
                <>
                  <tr><td colSpan={2} style={{ fontWeight: 600, color: "var(--muted)", fontSize: "0.75rem", textTransform: "uppercase", paddingTop: "0.75rem" }}>Equity</td></tr>
                  {byType("EQUITY").map((l) => (
                    <tr key={l.code}>
                      <td>{l.code} — {l.name}</td>
                      <td style={{ textAlign: "right" }}>Nu {(l.credit - l.debit).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid var(--border)" }}>
                    <td style={{ fontWeight: 600 }}>Total Equity</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>Nu {totalEquity.toLocaleString()}</td>
                  </tr>
                </>
              )}
              {byType("ASSET").length === 0 && byType("LIABILITY").length === 0 && byType("EQUITY").length === 0 && (
                <tr><td colSpan={2} className="muted">No asset/liability/equity entries for this period.</td></tr>
              )}
              {(byType("LIABILITY").length > 0 || byType("EQUITY").length > 0) && (
                <tr style={{ borderTop: "3px double var(--border)", fontWeight: 700 }}>
                  <td>Total Liabilities + Equity</td>
                  <td style={{ textAlign: "right" }}>Nu {(totalLiabilities + totalEquity).toLocaleString()}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trial balance */}
      <div className="card">
        <h3>Trial Balance — {month ? MONTHS[month - 1] + " " : ""}{year}</h3>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Account</th>
              <th>Type</th>
              <th style={{ textAlign: "right" }}>Debit</th>
              <th style={{ textAlign: "right" }}>Credit</th>
            </tr>
          </thead>
          <tbody>
            {lines
              .sort((a, b) => a.account.code.localeCompare(b.account.code))
              .map((l) => (
                <tr key={l.account.id}>
                  <td>{l.account.code}</td>
                  <td>{l.account.name}</td>
                  <td>{l.account.type}</td>
                  <td style={{ textAlign: "right" }}>{l.debit > 0 ? `Nu ${l.debit.toLocaleString()}` : "—"}</td>
                  <td style={{ textAlign: "right" }}>{l.credit > 0 ? `Nu ${l.credit.toLocaleString()}` : "—"}</td>
                </tr>
              ))}
            {lines.length > 0 && (
              <tr style={{ borderTop: "2px solid var(--border)", fontWeight: 700 }}>
                <td colSpan={3}>Totals</td>
                <td style={{ textAlign: "right" }}>Nu {lines.reduce((s, l) => s + l.debit, 0).toLocaleString()}</td>
                <td style={{ textAlign: "right" }}>Nu {lines.reduce((s, l) => s + l.credit, 0).toLocaleString()}</td>
              </tr>
            )}
            {lines.length === 0 && (
              <tr><td colSpan={5} className="muted">No approved entries for this period.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {allAccounts.length === 0 && (
        <div className="card" style={{ border: "1px solid var(--accent)" }}>
          <h3>Getting started with reports</h3>
          <ol style={{ paddingLeft: "1.25rem", lineHeight: 1.8 }}>
            <li>Go to <strong>Chart of Accounts</strong> and add your account codes (e.g. 1100 – Cash at Bank, 4100 – Grant Income, 5100 – Salaries).</li>
            <li>When posting journal entries, select the matching account from the dropdown.</li>
            <li>After the CFO approves entries, they appear in these statements.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
