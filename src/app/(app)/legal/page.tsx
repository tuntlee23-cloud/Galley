import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { createLegalCase, updateLegalCaseStatus } from "./actions";

export default async function LegalPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "LEGAL" || user.role === "IT_ADMIN";

  const cases = await prisma.legalCase.findMany({
    orderBy: { createdAt: "desc" },
    include: { owner: true },
    take: 30,
  });

  return (
    <div>
      <div className="topbar">
        <h1>Legal</h1>
      </div>

      {canAct && (
        <div className="card">
          <h3>New Case</h3>
          <form action={createLegalCase}>
            <label>Title</label>
            <input name="title" required />
            <label>Type</label>
            <select name="type" defaultValue="INTERNAL">
              <option value="INTERNAL">Internal (employee disciplinary, escalated from HR)</option>
              <option value="EXTERNAL">External (customer, vendor, or other company)</option>
            </select>
            <label>Description</label>
            <textarea name="description" rows={3} required />
            <div className="actions-row">
              <button type="submit">Log Case</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Cases</h3>
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Owner</th>
              <th>Status</th>
              {canAct && <th>Update</th>}
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.title}
                  <div className="muted">{c.description}</div>
                  {c.resolutionNote && <div className="muted">Note: {c.resolutionNote}</div>}
                </td>
                <td>{c.type}</td>
                <td>{c.owner.name}</td>
                <td><StatusBadge status={c.status} /></td>
                {canAct && (
                  <td>
                    <details>
                      <summary className="muted" style={{ cursor: "pointer" }}>Update</summary>
                      <form action={updateLegalCaseStatus} style={{ marginTop: "0.5rem", minWidth: 200 }}>
                        <input type="hidden" name="id" value={c.id} />
                        <label>Status</label>
                        <select name="status" defaultValue={c.status}>
                          <option value="OPEN">Open</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="CLOSED">Closed</option>
                        </select>
                        <label>Resolution Note</label>
                        <textarea name="resolutionNote" rows={2} defaultValue={c.resolutionNote || ""} />
                        <button type="submit" style={{ marginTop: "0.5rem" }}>Save</button>
                      </form>
                    </details>
                  </td>
                )}
              </tr>
            ))}
            {cases.length === 0 && (
              <tr><td colSpan={5} className="muted">No cases logged.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
