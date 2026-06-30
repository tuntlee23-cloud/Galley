import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { submitPayrollInstruction } from "./actions";

export default async function HRPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "HR" || user.role === "IT_ADMIN";

  const instructions = await prisma.payrollInstruction.findMany({
    orderBy: { createdAt: "desc" },
    include: { submittedBy: true },
    take: 30,
  });

  return (
    <div>
      <div className="topbar">
        <h1>Human Resources</h1>
      </div>

      {canAct && (
        <div className="card">
          <h3>Monthly Payroll Instruction to Finance</h3>
          <form action={submitPayrollInstruction}>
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
            <label>Employee Name</label>
            <input name="employeeName" required />
            <div className="grid-2">
              <div>
                <label>Gross Salary</label>
                <input name="grossSalary" type="number" step="0.01" required />
              </div>
              <div>
                <label>Bank Account</label>
                <input name="bankAccount" required />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Tax Deduction</label>
                <input name="taxDeduction" type="number" step="0.01" defaultValue={0} />
              </div>
              <div>
                <label>Welfare Fund Deduction</label>
                <input name="welfareDeduction" type="number" step="0.01" defaultValue={0} />
              </div>
            </div>
            <div className="actions-row">
              <button type="submit">Send to Finance</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Payroll Instructions</h3>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Employee</th>
              <th>Gross</th>
              <th>Net</th>
              <th>Submitted By</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {instructions.map((p) => (
              <tr key={p.id}>
                <td>{p.periodMonth}/{p.periodYear}</td>
                <td>{p.employeeName}</td>
                <td>{p.grossSalary.toLocaleString()}</td>
                <td>{(p.grossSalary - p.taxDeduction - p.welfareDeduction).toLocaleString()}</td>
                <td>{p.submittedBy.name}</td>
                <td><StatusBadge status={p.status} /></td>
              </tr>
            ))}
            {instructions.length === 0 && (
              <tr><td colSpan={6} className="muted">No payroll instructions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
