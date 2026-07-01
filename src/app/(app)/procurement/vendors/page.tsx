import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createVendor } from "./actions";

export default async function VendorsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "PROCUREMENT" || user.role === "IT_ADMIN";

  const vendors = await prisma.vendor.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });

  const byCategory: Record<string, typeof vendors> = {};
  for (const v of vendors) {
    if (!byCategory[v.category]) byCategory[v.category] = [];
    byCategory[v.category].push(v);
  }

  return (
    <div>
      <div className="topbar">
        <h1>Vendor &amp; Supplier Records</h1>
      </div>

      {canAct && (
        <div className="card">
          <h3>Add Vendor</h3>
          <form action={createVendor}>
            <div className="grid-2">
              <div>
                <label>Vendor Name</label>
                <input name="name" required />
              </div>
              <div>
                <label>Category</label>
                <input name="category" required placeholder="e.g. Construction, IT, Hospitality" />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Contact Person</label>
                <input name="contactName" />
              </div>
              <div>
                <label>Phone</label>
                <input name="phone" />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Email</label>
                <input name="email" type="email" />
              </div>
              <div>
                <label>Tax ID / TPN</label>
                <input name="taxId" />
              </div>
            </div>
            <label>Address</label>
            <input name="address" />
            <label>Notes</label>
            <textarea name="notes" rows={2} />
            <div className="actions-row">
              <button type="submit">Add Vendor</button>
            </div>
          </form>
        </div>
      )}

      {Object.entries(byCategory).map(([cat, list]) => (
        <div key={cat} className="card">
          <h3>{cat}</h3>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Tax ID</th>
                <th>Address</th>
              </tr>
            </thead>
            <tbody>
              {list.map((v) => (
                <tr key={v.id}>
                  <td>{v.name}{v.notes && <div className="muted">{v.notes}</div>}</td>
                  <td>{v.contactName || "—"}</td>
                  <td>{v.phone || "—"}</td>
                  <td>{v.email || "—"}</td>
                  <td>{v.taxId || "—"}</td>
                  <td>{v.address || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {vendors.length === 0 && (
        <div className="card muted">No vendors registered yet.</div>
      )}
    </div>
  );
}
