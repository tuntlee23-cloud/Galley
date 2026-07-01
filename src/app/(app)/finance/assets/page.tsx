import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createFixedAsset, recordDepreciation, disposeAsset } from "./actions";

export default async function AssetsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const canAct = user.department === "FINANCE" || user.role === "IT_ADMIN";

  const assets = await prisma.fixedAsset.findMany({ orderBy: { createdAt: "desc" } });

  const totalCost = assets.reduce((s, a) => s + a.cost, 0);
  const totalNBV = assets
    .filter((a) => !a.disposalDate)
    .reduce((s, a) => s + (a.cost - a.accumulatedDepreciation), 0);

  return (
    <div>
      <div className="topbar">
        <h1>Fixed Asset Register</h1>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Total Cost</h3>
          <p style={{ fontSize: "1.8rem", fontWeight: 700 }}>Nu {totalCost.toLocaleString()}</p>
        </div>
        <div className="card">
          <h3>Net Book Value (active)</h3>
          <p style={{ fontSize: "1.8rem", fontWeight: 700 }}>Nu {totalNBV.toLocaleString()}</p>
        </div>
      </div>

      {canAct && (
        <div className="card">
          <h3>Add Asset</h3>
          <form action={createFixedAsset}>
            <div className="grid-2">
              <div>
                <label>Asset Name</label>
                <input name="name" required />
              </div>
              <div>
                <label>Category</label>
                <select name="category" defaultValue="EQUIPMENT">
                  <option value="LAND">Land</option>
                  <option value="BUILDING">Building</option>
                  <option value="VEHICLE">Vehicle</option>
                  <option value="EQUIPMENT">Equipment</option>
                  <option value="CIP">Construction in Progress</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Cost (Nu)</label>
                <input name="cost" type="number" step="0.01" required />
              </div>
              <div>
                <label>Acquisition Date</label>
                <input name="acquisitionDate" type="date" required />
              </div>
            </div>
            <div className="grid-2">
              <div>
                <label>Annual Depreciation Rate (%)</label>
                <input name="depreciationRate" type="number" step="0.01" defaultValue={0} />
              </div>
              <div>
                <label>Location</label>
                <input name="location" />
              </div>
            </div>
            <label>Notes</label>
            <textarea name="notes" rows={2} />
            <div className="actions-row">
              <button type="submit">Add to Register</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Asset Register</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Cost</th>
              <th>Accum. Depn.</th>
              <th>Net Book Value</th>
              <th>Rate</th>
              <th>Acquired</th>
              <th>Location</th>
              <th>Status</th>
              {canAct && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => {
              const nbv = a.cost - a.accumulatedDepreciation;
              const annual = (a.cost * a.depreciationRate) / 100;
              return (
                <tr key={a.id}>
                  <td>{a.name}{a.notes && <div className="muted">{a.notes}</div>}</td>
                  <td>{a.category}</td>
                  <td>Nu {a.cost.toLocaleString()}</td>
                  <td>Nu {a.accumulatedDepreciation.toLocaleString()}</td>
                  <td>Nu {nbv.toLocaleString()}</td>
                  <td>{a.depreciationRate ? `${a.depreciationRate}% / yr` : "—"}</td>
                  <td>{a.acquisitionDate.toLocaleDateString()}</td>
                  <td>{a.location || "—"}</td>
                  <td>{a.disposalDate ? `Disposed ${a.disposalDate.toLocaleDateString()}` : "Active"}</td>
                  {canAct && (
                    <td>
                      {!a.disposalDate && (
                        <details>
                          <summary className="muted" style={{ cursor: "pointer" }}>Manage</summary>
                          <div style={{ marginTop: "0.5rem", display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: 190 }}>
                            <form action={recordDepreciation}>
                              <input type="hidden" name="id" value={a.id} />
                              <label>Record Depreciation (Nu)</label>
                              <input name="amount" type="number" step="0.01" defaultValue={annual} />
                              <button type="submit" style={{ marginTop: "0.3rem" }}>Apply</button>
                            </form>
                            <form action={disposeAsset}>
                              <input type="hidden" name="id" value={a.id} />
                              <label>Disposal Date</label>
                              <input name="disposalDate" type="date" required />
                              <button type="submit" className="danger" style={{ marginTop: "0.3rem" }}>Dispose Asset</button>
                            </form>
                          </div>
                        </details>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {assets.length === 0 && (
              <tr><td colSpan={10} className="muted">No assets registered.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
