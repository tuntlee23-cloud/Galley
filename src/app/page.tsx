import Link from "next/link";

const DEPARTMENTS = [
  {
    key: "FINANCE",
    label: "Finance",
    href: "/login?dept=FINANCE",
    description: "Journal entries, budgets, fixed assets, reconciliation, financial reports",
    icon: "💼",
  },
  {
    key: "HR",
    label: "Human Resources",
    href: "/login?dept=HR",
    description: "Employee records, leave management, welfare fund, payroll",
    icon: "👥",
  },
  {
    key: "PROCUREMENT",
    label: "Procurement",
    href: "/login?dept=PROCUREMENT",
    description: "Purchase requisitions, vendor directory, inventory",
    icon: "📦",
  },
  {
    key: "LEGAL",
    label: "Legal",
    href: "/login?dept=LEGAL",
    description: "Legal cases, disciplinary escalations, contract disputes",
    icon: "⚖️",
  },
  {
    key: "IT",
    label: "IT Administration",
    href: "/login?dept=IT",
    description: "User accounts, access requests, guest access, audit log",
    icon: "🖥️",
  },
];

export default function LandingPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <header style={{
        background: "var(--primary)",
        color: "#fff",
        padding: "2rem 2.5rem",
        display: "flex",
        alignItems: "center",
        gap: "1.5rem",
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.6rem", fontWeight: 700, letterSpacing: "0.02em" }}>
            Royal Bhutan Country Club Ltd
          </h1>
          <p style={{ margin: "0.3rem 0 0", color: "rgba(255,255,255,0.75)", fontSize: "0.95rem" }}>
            Integrated Management System · Gelephu Mindfulness City
          </p>
        </div>
      </header>

      {/* Body */}
      <main style={{ flex: 1, padding: "2.5rem", maxWidth: 900, margin: "0 auto", width: "100%" }}>
        <h2 style={{ marginBottom: "0.3rem" }}>Select your department</h2>
        <p className="muted" style={{ marginBottom: "2rem" }}>
          Tap a department to sign in and access your workspace.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.25rem" }}>
          {DEPARTMENTS.map((dept) => (
            <Link
              key={dept.key}
              href={dept.href}
              style={{
                display: "block",
                background: "var(--panel)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "1.5rem",
                textDecoration: "none",
                color: "inherit",
                transition: "border-color 0.15s, box-shadow 0.15s",
              }}
              className="dept-card"
            >
              <div style={{ fontSize: "2rem", marginBottom: "0.6rem" }}>{dept.icon}</div>
              <h3 style={{ margin: "0 0 0.4rem", color: "var(--primary)" }}>{dept.label}</h3>
              <p className="muted" style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5 }}>
                {dept.description}
              </p>
            </Link>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer style={{ textAlign: "center", padding: "1.25rem", color: "var(--muted)", fontSize: "0.8rem" }}>
        RBCC IMS · Confidential · Authorised personnel only
      </footer>

      <style>{`
        .dept-card:hover {
          border-color: var(--primary);
          box-shadow: 0 2px 12px rgba(31,92,63,0.12);
        }
      `}</style>
    </div>
  );
}
