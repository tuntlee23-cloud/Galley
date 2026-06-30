import Link from "next/link";
import LogoutButton from "./LogoutButton";
import type { Department, RoleLevel } from "@prisma/client";

const NAV_ITEMS: { href: string; label: string; dept?: Department; itOnly?: boolean; headAndITOnly?: boolean }[] = [
  { href: "/", label: "Dashboard" },
  { href: "/finance", label: "Finance", dept: "FINANCE" },
  { href: "/hr", label: "Human Resources", dept: "HR" },
  { href: "/procurement", label: "Procurement", dept: "PROCUREMENT" },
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
    if (role === "GUEST") return item.dept !== undefined; // guests see read-only dept pages they're granted
    return item.dept === department;
  });

  return (
    <aside className="sidebar">
      <h2>RBCC IMS</h2>
      {visible.map((item) => (
        <Link key={item.href} href={item.href}>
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
