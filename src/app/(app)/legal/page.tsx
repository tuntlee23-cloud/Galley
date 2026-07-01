import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import Attachments from "@/components/Attachments";
import { createLegalCase, updateLegalCaseStatus, escalateDisciplinaryCase } from "./actions";

export default async function LegalPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "LEGAL" || user.role === "IT_ADMIN";

  const [cases, pendingDisciplinary, legalAttachments] = await Promise.all([
    prisma.legalCase.findMany({
      orderBy: { createdAt: "desc" },
      include: { owner: true, disciplinaryCase: { include: { employee: true } } },
      take: 30,
    }),
    prisma.disciplinaryCase.findMany({
      where: { status: "OPEN" },
      include: { employee: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.attachment.findMany({ where: { entityType: "LegalCase" } }),
  ]);
  const attachByCase: Record<string, typeof legalAttachments> = {};
  for (const a of legalAttachments) (attachByCase[a.entityId] ??= []).push(a);

  return (
    <div>
      <div className="topbar">
        <h1>Legal</h1>
      </div>

      {canAct && pendingDisciplinary.length > 0 && (
        <div className="card" style={{ border: "1px solid var(--warn)" }}>
          <h3>Disciplinary Cases Awaiting Escalation (from HR)</h3>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Description</th>
                <th>Logged</th>
                <th>Escalate to Legal</th>
              </tr>
            </thead>
            <tbody>
              {pendingDisciplinary.map((dc) => (
                <tr key={dc.id}>
                  <td>{dc.employee.fullName}</td>
                  <td>{dc.description}</td>
                  <td>{dc.createdAt.toLocaleDateString()}</td>
                  <td>
                    <details>
                      <summary className="muted" style={{ cursor: "pointer" }}>Open Case</summary>
                      <form action={escalateDisciplinaryCase} style={{ marginTop: "0.5rem", minWidth: 220 }}>
                        <input type="hidden" name="disciplinaryCaseId" value={dc.id} />
                        <label>Case Title</label>
                        <input name="title" defaultValue={`Disciplinary — ${dc.employee.fullName}`} required />
                        <label>Additional Details</label>
                        <textarea name="description" rows={2} />
                        <button type="submit" style={{ marginTop: "0.4rem" }}>Create Legal Case</button>
                      </form>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canAct && (
        <div className="card">
          <h3>New External / Internal Case</h3>
          <form action={createLegalCase}>
            <label>Title</label>
            <input name="title" required />
            <label>Type</label>
            <select name="type" defaultValue="EXTERNAL">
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
              <th>Logged</th>
              {canAct && <th>Update</th>}
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.title}
                  <div className="muted">{c.description}</div>
                  {c.disciplinaryCase && (
                    <div className="muted">Employee: {c.disciplinaryCase.employee.fullName}</div>
                  )}
                  {c.resolutionNote && <div className="muted">Resolution: {c.resolutionNote}</div>}
                  <Attachments entityType="LegalCase" entityId={c.id} initial={attachByCase[c.id] ?? []} canUpload={canAct} />
                </td>
                <td>{c.type}</td>
                <td>{c.owner.name}</td>
                <td><StatusBadge status={c.status} /></td>
                <td>{c.createdAt.toLocaleDateString()}</td>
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
              <tr><td colSpan={6} className="muted">No cases logged.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
