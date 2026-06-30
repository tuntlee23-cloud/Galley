import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { requestAccess, fulfillAccessRequest, rejectAccessRequest } from "./actions";

export default async function AccessRequestsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isITAdmin = user.role === "IT_ADMIN";
  const isDeptHead = user.role === "DEPARTMENT_HEAD";

  const requests = await prisma.accessRequest.findMany({
    where: isITAdmin ? {} : { requestedById: user.id },
    orderBy: { createdAt: "desc" },
    include: { requestedBy: true },
  });

  return (
    <div>
      <div className="topbar">
        <h1>Access Requests</h1>
      </div>
      <p className="muted" style={{ marginBottom: "1rem" }}>
        Account creation rule: when a new employee is hired, the department head submits an access
        request here. Only the IT department can create the account and assign system access.
      </p>

      {isDeptHead && (
        <div className="card">
          <h3>Submit Access Request</h3>
          <form action={requestAccess}>
            <label>Employee Name</label>
            <input name="employeeName" required />
            <label>Requested Role</label>
            <select name="requestedRole" defaultValue="STAFF">
              <option value="STAFF">Staff</option>
              <option value="DEPARTMENT_HEAD">Department Head</option>
            </select>
            <label>Justification</label>
            <textarea name="justification" rows={2} />
            <div className="actions-row">
              <button type="submit">Submit Request</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>{isITAdmin ? "All Requests" : "Your Requests"}</h3>
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Role</th>
              <th>Requested By</th>
              <th>Status</th>
              {isITAdmin && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>{r.employeeName}</td>
                <td>{r.department}</td>
                <td>{r.requestedRole}</td>
                <td>{r.requestedBy.name}</td>
                <td><StatusBadge status={r.status} /></td>
                {isITAdmin && (
                  <td>
                    {r.status === "PENDING" ? (
                      <details>
                        <summary className="muted" style={{ cursor: "pointer" }}>Create account</summary>
                        <form action={fulfillAccessRequest} style={{ marginTop: "0.5rem", minWidth: "220px" }}>
                          <input type="hidden" name="requestId" value={r.id} />
                          <label>Full name</label>
                          <input name="name" defaultValue={r.employeeName} required />
                          <label>Email</label>
                          <input name="email" type="email" required placeholder="name@rbcc.bt" />
                          <label>Temporary password</label>
                          <input name="tempPassword" required minLength={8} />
                          <div className="actions-row">
                            <button type="submit">Create Account</button>
                          </div>
                        </form>
                        <form action={rejectAccessRequest} style={{ marginTop: "0.4rem" }}>
                          <input type="hidden" name="requestId" value={r.id} />
                          <button type="submit" className="danger">Reject Request</button>
                        </form>
                      </details>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">No access requests.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
