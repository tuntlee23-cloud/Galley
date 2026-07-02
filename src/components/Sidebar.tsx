import Link from "next/link";
import LogoutButton from "./LogoutButton";
import type { Department, RoleLevel } from "@prisma/client";

type NavItem = {
  href: string;
  label: string;
  dept?: Department;
  itOnly?: boolean;
  headAndITOnly?: boolean;
  indent?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },

  { href: "/finance", label: "Finance", dept: "FINANCE" },
  { href: "/finance/invoices", label: "Invoices", dept: "FINANCE", indent: true },
  { href: "/finance/expenses", label: "Expenses", dept: "FINANCE", indent: true },
  { href: "/finance/assets", label: "Fixed Assets", dept: "FINANCE", indent: true },
  { href: "/finance/budget", label: "Grant Budget", dept: "FINANCE", indent: true },
  { href: "/finance/reconciliation", label: "Bank Recon.", dept: "FINANCE", indent: true },
  { href: "/finance/accounts", label: "Chart of Accounts", dept: "FINANCE", indent: true },
  { href: "/finance/reports", label: "Reports", dept: "FINANCE", indent: true },

  { href: "/hr", label: "Human Resources", dept: "HR" },
  { href: "/hr/employees", label: "Employees", dept: "HR", indent: true },
  { href: "/hr/leave", label: "Leave", dept: "HR", indent: true },
  { href: "/hr/welfare", label: "Welfare Fund", dept: "HR", indent: true },

  { href: "/procurement", label: "Procurement", dept: "PROCUREMENT" },
  { href: "/procurement/vendors", label: "Vendors", dept: "PROCUREMENT", indent: true },
  { href: "/procurement/inventory", label: "Inventory", dept: "PROCUREMENT", indent: true },

  { href: "/legal", label: "Legal", dept: "LEGAL" },

  { href: "/it", label: "IT Administration", itOnly: true },
  { href: "/access-requests", label: "Access Requests", headAndITOnly: true },
];

export default function Sidebar({
  name,
  roleText,
  department,
  role,
}: {
  name: string;
  roleText: string;
  department: Department | null;
  role: RoleLevel;
}) {
  const visible = NAV_ITEMS.filter((item) => {
    if (item.itOnly) return role === "IT_ADMIN";
    if (item.headAndITOnly) return role === "DEPARTMENT_HEAD" || role === "IT_ADMIN";
    if (!item.dept) return true;
    if (role === "IT_ADMIN") return false;
    if (role === "GUEST") return !item.indent;
    return item.dept === department;
  });

  return (
    <aside className="sidebar">
      <h2>RBCC IMS</h2>
      {visible.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          style={item.indent ? { paddingLeft: "1.4rem", fontSize: "0.82rem", opacity: 0.85 } : {}}
        >
          {item.label}
        </Link>
      ))}
      <div className="user-block">
        <div style={{ color: "#fff", fontWeight: 600 }}>{name}</div>
        <div>{roleText}{department ? ` · ${department}` : ""}</div>
        <LogoutButton />
      </div>
    </aside>
  );
}
