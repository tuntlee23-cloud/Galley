import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createInventoryItem, adjustStock } from "./actions";

export default async function InventoryPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "PROCUREMENT" || user.role === "IT_ADMIN";

  const items = await prisma.inventoryItem.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });

  const lowStock = items.filter((i) => i.quantity <= i.minimumStock && i.minimumStock > 0);

  return (
    <div>
      <div className="topbar">
        <h1>Inventory</h1>
      </div>

      {lowStock.length > 0 && (
        <div className="card" style={{ border: "1px solid var(--danger)" }}>
          <h3 style={{ color: "var(--danger)" }}>Low / Out of Stock</h3>
          <ul style={{ paddingLeft: "1.25rem", marginTop: "0.5rem" }}>
            {lowStock.map((i) => (
              <li key={i.id}>
                {i.name} — {i.quantity} {i.unit} remaining (min: {i.minimumStock})
              </li>
            ))}
          </ul>
        </div>
      )}

      {canAct && (
        <div className="card">
          <h3>Add Item</h3>
          <form action={createInventoryItem}>
            <div className="grid-2">
              <div>
                <label>Item Name</label>
                <input name="name" required />
              </div>
              <div>
                <label>Category</label>
                <select name="category" defaultValue="CONSTRUCTION_MATERIAL">
                  <option value="CONSTRUCTION_MATERIAL">Construction Material</option>
                  <option value="FOOD_BEVERAGE">Food &amp; Beverage</option>
                  <option value="RETAIL">Retail</option>
                  <option value="OFFICE_SUPPLIES">Office Supplies</option>
                  <option value="EQUIPMENT">Equipment</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Unit</label>
                <input name="unit" required placeholder="bags, litres, units…" />
              </div>
              <div>
                <label>Initial Quantity</label>
                <input name="quantity" type="number" step="0.01" defaultValue={0} />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Minimum Stock Alert</label>
                <input name="minimumStock" type="number" step="0.01" defaultValue={0} />
              </div>
              <div>
                <label>Location</label>
                <input name="location" placeholder="e.g. Site Warehouse A" />
              </div>
            </div>
            <div className="actions-row">
              <button type="submit">Add Item</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Stock Levels</h3>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Min Stock</th>
              <th>Location</th>
              {canAct && <th>Adjust Stock</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} style={item.quantity <= item.minimumStock && item.minimumStock > 0 ? { background: "#fff5f5" } : {}}>
                <td>{item.name}</td>
                <td>{item.category.replace("_", " ")}</td>
                <td style={{ fontWeight: 600, color: item.quantity <= item.minimumStock && item.minimumStock > 0 ? "var(--danger)" : undefined }}>
                  {item.quantity}
                </td>
                <td>{item.unit}</td>
                <td>{item.minimumStock || "—"}</td>
                <td>{item.location || "—"}</td>
                {canAct && (
                  <td>
                    <form action={adjustStock} className="inline">
                      <input type="hidden" name="id" value={item.id} />
                      <input name="delta" type="number" step="0.01" style={{ width: 70 }} placeholder="±qty" required />
                      <button type="submit">Apply</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={7} className="muted">No inventory items yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
