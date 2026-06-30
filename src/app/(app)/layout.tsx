import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { roleLabel } from "@/lib/permissions";
import Sidebar from "@/components/Sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="shell">
      <Sidebar
        name={user.name}
        roleText={roleLabel(user.role)}
        department={user.department}
        role={user.role}
      />
      <main className="main">{children}</main>
    </div>
  );
}
