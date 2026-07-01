import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { recordWelfareTransaction } from "./actions";

export default async function WelfarePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "HR" || user.role === "IT_ADMIN";

  const [employees, transactions] = await Promise.all([
    prisma.employee.findMany({ where: { employmentStatus: "ACTIVE" }, orderBy: { fullName: "asc" } }),
    prisma.welfareFundTransaction.findMany({
      orderBy: { processedAt: "desc" },
      include: { employee: true },
    }),
  ]);

  const totalContributions = transactions
    .filter((t) => t.type === "CONTRIBUTION")
    .reduce((s, t) => s + t.amount, 0);
  const totalDisbursements = transactions
    .filter((t) => t.type === "DISBURSEMENT")
    .reduce((s, t) => s + t.amount, 0);
  const balance = totalContributions - totalDisbursements;

  return (
    <div>
      <div className="topbar">
        <h1>Staff Welfare Fund</h1>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Fund Balance</h3>
          <p style={{ fontSize: "1.8rem", fontWeight: 700 }}>Nu {balance.toLocaleString()}</p>
          <div className="muted">
            Contributions: Nu {totalContributions.toLocaleString()} &nbsp;|&nbsp;
            Disbursements: Nu {totalDisbursements.toLocaleString()}
          </div>
        </div>

        {canAct && (
          <div className="card">
            <h3>Record Transaction</h3>
            <form action={recordWelfareTransaction}>
              <label>Employee</label>
              <select name="employeeId" required>
                <option value="">— select —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.fullName}</option>
                ))}
              </select>
              <label>Type</label>
              <select name="type" defaultValue="CONTRIBUTION">
                <option value="CONTRIBUTION">Contribution (e.g. monthly deduction)</option>
                <option value="DISBURSEMENT">Disbursement (e.g. emergency, bereavement)</option>
              </select>
              <label>Amount (Nu)</label>
              <input name="amount" type="number" step="0.01" required />
              <label>Reason</label>
              <input name="reason" required />
              <div className="actions-row">
                <button type="submit">Record</button>
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Transaction History</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Employee</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td>{t.processedAt.toLocaleDateString()}</td>
                <td>{t.employee.fullName}</td>
                <td>
                  <span className={`badge ${t.type === "CONTRIBUTION" ? "badge-approved" : "badge-pending"}`}>
                    {t.type}
                  </span>
                </td>
                <td>Nu {t.amount.toLocaleString()}</td>
                <td>{t.reason}</td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr><td colSpan={5} className="muted">No transactions recorded.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
