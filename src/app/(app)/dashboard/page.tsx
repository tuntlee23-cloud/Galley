import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [pendingJournals, openCases, pendingRequisitions, recentLogs] = await Promise.all([
    prisma.journalEntry.count({ where: { status: "PENDING" } }),
    prisma.legalCase.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.requisition.count({ where: { status: "REQUESTED" } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: true },
    }),
  ]);

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Welcome, {user.name}</h1>
          <p className="muted">Royal Bhutan Country Club Ltd — Integrated Management System</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Pending Journal Entries (Maker-Checker)</h3>
          <p style={{ fontSize: "2rem", fontWeight: 700 }}>{pendingJournals}</p>
          <p className="muted">Awaiting Chief Finance Officer review</p>
        </div>
        <div className="card">
          <h3>Open Legal Cases</h3>
          <p style={{ fontSize: "2rem", fontWeight: 700 }}>{openCases}</p>
          <p className="muted">Internal and external matters</p>
        </div>
        <div className="card">
          <h3>Pending Purchase Requisitions</h3>
          <p style={{ fontSize: "2rem", fontWeight: 700 }}>{pendingRequisitions}</p>
          <p className="muted">Awaiting approval / quotation review</p>
        </div>
      </div>

      <div className="card">
        <h3>Recent System Activity</h3>
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>User</th>
              <th>Action</th>
              <th>Entity</th>
            </tr>
          </thead>
          <tbody>
            {recentLogs.map((log) => (
              <tr key={log.id}>
                <td>{log.createdAt.toLocaleString()}</td>
                <td>{log.user.name}</td>
                <td>{log.action}</td>
                <td>{log.entity}</td>
              </tr>
            ))}
            {recentLogs.length === 0 && (
              <tr>
                <td colSpan={4} className="muted">
                  No activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
