import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import Link from "next/link";
import { submitPayrollInstruction } from "./actions";

export default async function HRPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "HR" || user.role === "IT_ADMIN";

  const [employeeCount, pendingLeave, welfareBalance, disciplinaryCases, instructions] =
    await Promise.all([
      prisma.employee.count({ where: { employmentStatus: "ACTIVE" } }),
      prisma.leaveRequest.count({ where: { status: "PENDING" } }),
      prisma.welfareFundTransaction
        .findMany()
        .then((txs) =>
          txs.reduce(
            (s, t) => s + (t.type === "CONTRIBUTION" ? t.amount : -t.amount),
            0
          )
        ),
      prisma.disciplinaryCase.findMany({
        orderBy: { createdAt: "desc" },
        include: { employee: true, legalCase: true },
        take: 10,
      }),
      prisma.payrollInstruction.findMany({
        orderBy: { createdAt: "desc" },
        include: { submittedBy: true },
        take: 20,
      }),
    ]);

  return (
    <div>
      <div className="topbar">
        <h1>Human Resources</h1>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Active Staff</h3>
          <p style={{ fontSize: "2rem", fontWeight: 700 }}>{employeeCount}</p>
          <Link href="/hr/employees" className="muted">Manage employee records →</Link>
        </div>
        <div className="card">
          <h3>Pending Leave Requests</h3>
          <p style={{ fontSize: "2rem", fontWeight: 700 }}>{pendingLeave}</p>
          <Link href="/hr/leave" className="muted">Manage leave →</Link>
        </div>
        <div className="card">
          <h3>Welfare Fund Balance</h3>
          <p style={{ fontSize: "2rem", fontWeight: 700 }}>Nu {welfareBalance.toLocaleString()}</p>
          <Link href="/hr/welfare" className="muted">View welfare fund →</Link>
        </div>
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
            <div className="grid-2">
              <div>
                <label>Employee Name</label>
                <input name="employeeName" required />
              </div>
              <div>
                <label>Bank Account</label>
                <input name="bankAccount" required />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Gross Salary (Nu)</label>
                <input name="grossSalary" type="number" step="0.01" required />
              </div>
              <div>
                <label>Tax Deduction (Nu)</label>
                <input name="taxDeduction" type="number" step="0.01" defaultValue={0} />
              </div>
            </div>
            <label>Welfare Fund Deduction (Nu)</label>
            <input name="welfareDeduction" type="number" step="0.01" defaultValue={0} style={{ width: "50%" }} />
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
                <td>Nu {p.grossSalary.toLocaleString()}</td>
                <td>Nu {(p.grossSalary - p.taxDeduction - p.welfareDeduction).toLocaleString()}</td>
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

      <div className="card">
        <h3>Disciplinary Cases (shared with Legal)</h3>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Description</th>
              <th>Status</th>
              <th>Legal Case</th>
              <th>Logged</th>
            </tr>
          </thead>
          <tbody>
            {disciplinaryCases.map((c) => (
              <tr key={c.id}>
                <td>{c.employee.fullName}</td>
                <td>{c.description}</td>
                <td>{c.status}</td>
                <td>{c.legalCase ? c.legalCase.title : "—"}</td>
                <td>{c.createdAt.toLocaleDateString()}</td>
              </tr>
            ))}
            {disciplinaryCases.length === 0 && (
              <tr><td colSpan={5} className="muted">No disciplinary cases logged.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
