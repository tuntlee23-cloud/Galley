import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { createLeaveRequest, decideLeaveRequest } from "./actions";

export default async function LeavePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "HR" || user.role === "IT_ADMIN";
  const isHead = user.role === "DEPARTMENT_HEAD" && user.department === "HR";

  const [employees, requests] = await Promise.all([
    prisma.employee.findMany({ where: { employmentStatus: "ACTIVE" }, orderBy: { fullName: "asc" } }),
    prisma.leaveRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: { employee: true, approvedBy: true },
      take: 50,
    }),
  ]);

  const daysBetween = (a: Date, b: Date) =>
    Math.round(Math.abs((b.getTime() - a.getTime()) / 86400000)) + 1;

  return (
    <div>
      <div className="topbar">
        <h1>Leave Management</h1>
      </div>

      {canAct && (
        <div className="card">
          <h3>Submit Leave Request</h3>
          <form action={createLeaveRequest}>
            <div className="grid-2">
              <div>
                <label>Employee</label>
                <select name="employeeId" required>
                  <option value="">— select —</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.department})</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Leave Type</label>
                <select name="type" defaultValue="ANNUAL">
                  <option value="ANNUAL">Annual</option>
                  <option value="SICK">Sick</option>
                  <option value="MATERNITY">Maternity</option>
                  <option value="PATERNITY">Paternity</option>
                  <option value="BEREAVEMENT">Bereavement</option>
                  <option value="UNPAID">Unpaid</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Start Date</label>
                <input name="startDate" type="date" required />
              </div>
              <div>
                <label>End Date</label>
                <input name="endDate" type="date" required />
              </div>
            </div>
            <label>Reason</label>
            <textarea name="reason" rows={2} />
            <div className="actions-row">
              <button type="submit">Submit</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Leave Requests</h3>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Type</th>
              <th>From</th>
              <th>To</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Approved By</th>
              <th>Status</th>
              {isHead && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>{r.employee.fullName}</td>
                <td>{r.type}</td>
                <td>{r.startDate.toLocaleDateString()}</td>
                <td>{r.endDate.toLocaleDateString()}</td>
                <td>{daysBetween(r.startDate, r.endDate)}</td>
                <td>{r.reason}</td>
                <td>{r.approvedBy?.name || "—"}</td>
                <td><StatusBadge status={r.status} /></td>
                {isHead && (
                  <td>
                    {r.status === "PENDING" && (
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <form action={decideLeaveRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <button name="status" value="APPROVED" type="submit">Approve</button>
                        </form>
                        <form action={decideLeaveRequest}>
                          <input type="hidden" name="id" value={r.id} />
                          <button name="status" value="REJECTED" type="submit" className="danger">Reject</button>
                        </form>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={9} className="muted">No leave requests yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
