import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { createEmployee, updateEmployeeStatus, escalateToDisciplinary } from "./actions";

export default async function EmployeesPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "HR" || user.role === "IT_ADMIN";

  const employees = await prisma.employee.findMany({
    orderBy: { createdAt: "desc" },
    include: { disciplinaryCases: true },
  });

  return (
    <div>
      <div className="topbar">
        <h1>Employee Records</h1>
      </div>

      {canAct && (
        <div className="card">
          <h3>Add Employee Record</h3>
          <form action={createEmployee}>
            <div className="grid-2">
              <div>
                <label>Full Name</label>
                <input name="fullName" required />
              </div>
              <div>
                <label>National ID</label>
                <input name="nationalId" />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Job Title</label>
                <input name="jobTitle" required />
              </div>
              <div>
                <label>Department</label>
                <select name="department" defaultValue="HR">
                  <option value="FINANCE">Finance</option>
                  <option value="HR">HR</option>
                  <option value="IT">IT</option>
                  <option value="LEGAL">Legal</option>
                  <option value="PROCUREMENT">Procurement</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Contract Type</label>
                <select name="contractType" defaultValue="Full-time">
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Intern">Intern</option>
                </select>
              </div>
              <div>
                <label>Start Date</label>
                <input name="startDate" type="date" required />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Phone</label>
                <input name="phone" />
              </div>
              <div>
                <label>Bank Account</label>
                <input name="bankAccount" />
              </div>
            </div>
            <label>Address</label>
            <input name="address" />
            <label>Notes</label>
            <textarea name="notes" rows={2} />
            <div className="actions-row">
              <button type="submit">Save Record</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Staff Records</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Job Title</th>
              <th>Dept</th>
              <th>Contract</th>
              <th>Start Date</th>
              <th>Status</th>
              {canAct && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id}>
                <td>
                  {e.fullName}
                  {e.nationalId && <div className="muted">ID: {e.nationalId}</div>}
                </td>
                <td>{e.jobTitle}</td>
                <td>{e.department}</td>
                <td>{e.contractType}</td>
                <td>{e.startDate.toLocaleDateString()}</td>
                <td><StatusBadge status={e.employmentStatus} /></td>
                {canAct && (
                  <td>
                    <details>
                      <summary className="muted" style={{ cursor: "pointer" }}>Manage</summary>
                      <div style={{ marginTop: "0.5rem", display: "flex", flexDirection: "column", gap: "0.75rem", minWidth: 200 }}>
                        <form action={updateEmployeeStatus}>
                          <input type="hidden" name="id" value={e.id} />
                          <label>Update Status</label>
                          <select name="employmentStatus" defaultValue={e.employmentStatus}>
                            <option value="ACTIVE">Active</option>
                            <option value="ON_LEAVE">On Leave</option>
                            <option value="RESIGNED">Resigned</option>
                            <option value="TERMINATED">Terminated</option>
                          </select>
                          <label>End Date (if leaving)</label>
                          <input name="endDate" type="date" />
                          <button type="submit" style={{ marginTop: "0.4rem" }}>Update</button>
                        </form>
                        <form action={escalateToDisciplinary}>
                          <input type="hidden" name="employeeId" value={e.id} />
                          <label>Log Disciplinary Case</label>
                          <textarea name="description" rows={2} placeholder="Describe the matter…" required />
                          <button type="submit" className="danger" style={{ marginTop: "0.4rem" }}>
                            Log Case → Legal
                          </button>
                        </form>
                      </div>
                    </details>
                  </td>
                )}
              </tr>
            ))}
            {employees.length === 0 && (
              <tr><td colSpan={7} className="muted">No employee records yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
