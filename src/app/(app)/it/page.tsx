import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { roleLabel } from "@/lib/permissions";
import { toggleUserStatus, grantGuestAccess, revokeGuestAccess } from "./actions";

export default async function ITPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "IT_ADMIN") {
    return (
      <div className="card">
        <h1>IT Administration</h1>
        <p className="muted">This area is restricted to the IT department.</p>
      </div>
    );
  }

  const [users, guests, logs] = await Promise.all([
    prisma.user.findMany({ orderBy: [{ department: "asc" }, { role: "asc" }] }),
    prisma.guestAccess.findMany({ orderBy: { createdAt: "desc" }, include: { grantedBy: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 40, include: { user: true } }),
  ]);

  return (
    <div>
      <div className="topbar">
        <h1>IT Administration</h1>
      </div>

      <div className="card">
        <h3>User Accounts</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.department || "—"}</td>
                <td>{roleLabel(u.role)}</td>
                <td>{u.status}</td>
                <td>
                  {u.id !== user.id && (
                    <form action={toggleUserStatus}>
                      <input type="hidden" name="id" value={u.id} />
                      <button type="submit" className={u.status === "ACTIVE" ? "danger" : ""}>
                        {u.status === "ACTIVE" ? "Disable" : "Enable"}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: "0.75rem" }}>
          New accounts are created from the Access Requests page, which routes requests from
          department heads to IT for fulfillment.
        </p>
      </div>

      <div className="card">
        <h3>Guest / Visitor Access</h3>
        <form action={grantGuestAccess}>
          <div className="grid-2">
            <div>
              <label>Visitor Name</label>
              <input name="visitorName" required />
            </div>
            <div>
              <label>Access Valid Until</label>
              <input name="validUntil" type="date" required />
            </div>
          </div>
          <label>Purpose</label>
          <input name="purpose" placeholder="e.g. Prospective investor site tour" />
          <div className="actions-row">
            <button type="submit">Grant Read-Only Guest Access</button>
          </div>
        </form>

        <table style={{ marginTop: "1rem" }}>
          <thead>
            <tr>
              <th>Visitor</th>
              <th>Purpose</th>
              <th>Granted By</th>
              <th>Valid Until</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <tr key={g.id}>
                <td>{g.visitorName}</td>
                <td>{g.purpose}</td>
                <td>{g.grantedBy.name}</td>
                <td>{g.validUntil.toLocaleDateString()}</td>
                <td>{g.revoked ? "Revoked" : "Active"}</td>
                <td>
                  {!g.revoked && (
                    <form action={revokeGuestAccess}>
                      <input type="hidden" name="id" value={g.id} />
                      <button type="submit" className="danger">Revoke</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {guests.length === 0 && (
              <tr><td colSpan={6} className="muted">No guest accounts provisioned.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>System-Wide Activity Log</h3>
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>User</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>{l.createdAt.toLocaleString()}</td>
                <td>{l.user.name}</td>
                <td>{l.action}</td>
                <td>{l.entity}</td>
                <td>{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
