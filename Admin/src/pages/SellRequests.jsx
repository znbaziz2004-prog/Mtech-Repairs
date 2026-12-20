import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle,
  Eye,
  X,
  Tag,
} from "lucide-react";

import {
  getSellRequests,
  updateSellRequest,
  imageUrl,
} from "../services/api";

import "./Products.css";

const QUOTE_STATUSES = [
  "new",
  "reviewed",
  "quoted",
  "accepted",
  "rejected",
  "completed",
];

export default function SellRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState(null);

  const [editForm, setEditForm] = useState({
    quoteStatus: "new",
    offeredPrice: "",
    staffNotes: "",
  });

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getSellRequests();
      setRequests(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load sell requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(t);
  }, [success]);

  const openDetails = (item) => {
    const details = item.sellDetails || {};
    setSelected(item);
    setEditForm({
      quoteStatus: details.quoteStatus || "new",
      offeredPrice:
        details.offeredPrice !== null && details.offeredPrice !== undefined
          ? details.offeredPrice
          : item.price || "",
      staffNotes: details.staffNotes || "",
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      setSaving(true);
      setError("");
      const res = await updateSellRequest(selected.id, editForm);
      setRequests((prev) =>
        prev.map((r) => (r.id === selected.id ? res.data : r))
      );
      setSelected(res.data);
      setSuccess("Sell request updated.");
    } catch (err) {
      setError(err.message || "Failed to update sell request.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      const d = r.sellDetails || {};
      const st = d.quoteStatus || "new";
      const statusOk = statusFilter === "All" || st === statusFilter;
      const searchOk =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.brand.toLowerCase().includes(q) ||
        String(d.customerName || "").toLowerCase().includes(q) ||
        String(d.customerPhone || "").toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [requests, search, statusFilter]);

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <span className="products-eyebrow">BUYBACK &amp; QUOTES</span>
          <h1>Sell Your Device Requests</h1>
          <p>Review customer device submissions, photos, condition details, and send quotes.</p>
        </div>

        <div className="products-header-actions">
          <button className="products-refresh-btn" onClick={loadRequests} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {success && (
        <div className="products-alert success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="products-alert error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search by device, customer name, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="products-filters">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="products-table-card">
        {loading ? (
          <div className="products-loading">
            <Loader2 size={28} className="spin" />
            <p>Loading sell requests...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="products-empty">
            <Tag size={36} />
            <h3>No sell requests yet</h3>
            <p>Requests submitted via the Sell Your Device form will appear here.</p>
          </div>
        ) : (
          <div className="products-table-wrapper">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Customer</th>
                  <th>Condition</th>
                  <th>Offered Price</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const d = item.sellDetails || {};
                  const st = d.quoteStatus || "new";
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.brand} {item.name}</strong>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>
                          {[item.storage, item.color, d.network].filter(Boolean).join(" · ")}
                        </div>
                      </td>
                      <td>
                        <div>{d.customerName || "—"}</div>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>
                          {d.customerPhone || d.customerEmail || "—"}
                        </div>
                      </td>
                      <td>{d.cosmeticCondition || item.condition}</td>
                      <td>
                        {d.offeredPrice ? `£${Number(d.offeredPrice).toFixed(2)}` : "Pending"}
                      </td>
                      <td style={{ textTransform: "capitalize" }}>{st}</td>
                      <td>
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString("en-GB")
                          : "—"}
                      </td>
                      <td>
                        <button
                          className="action-btn view"
                          onClick={() => openDetails(item)}
                          title="Review & Quote"
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => !saving && setSelected(null)}>
          <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {selected.brand} {selected.name} — Quote Review
              </h2>
              <button className="modal-close" onClick={() => !saving && setSelected(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-form" style={{ maxHeight: "75vh", overflowY: "auto" }}>
              {(() => {
                const d = selected.sellDetails || {};
                const photos = Array.isArray(d.photos) ? d.photos : [];
                return (
                  <>
                    <div className="form-grid" style={{ marginBottom: 14 }}>
                      <div><strong>Customer:</strong> {d.customerName || "—"}</div>
                      <div><strong>Phone:</strong> {d.customerPhone || "—"}</div>
                      <div><strong>Email:</strong> {d.customerEmail || "—"}</div>
                      <div><strong>Device Type:</strong> {d.deviceType || "—"}</div>
                      <div><strong>Storage / Colour:</strong> {[selected.storage, selected.color].filter(Boolean).join(" · ") || "—"}</div>
                      <div><strong>Network:</strong> {d.network || "—"}</div>
                      <div><strong>Cosmetic:</strong> {d.cosmeticCondition || selected.condition}</div>
                      <div><strong>Working:</strong> {d.workingCondition || "—"}</div>
                      <div><strong>Dead Phone:</strong> {d.deadPhone ? "Yes (Does not switch on)" : "No"}</div>
                      <div><strong>Expected Price:</strong> {d.expectedPrice ? `£${Number(d.expectedPrice).toFixed(2)}` : "Not specified"}</div>
                      <div><strong>Screen:</strong> {d.screenCondition || "—"}</div>
                      <div><strong>Battery:</strong> {d.batteryCondition || "—"} {d.batteryHealthPct ? `(${d.batteryHealthPct}%)` : ""}</div>
                      <div><strong>Account Lock:</strong> {d.accountLockStatus || "—"}</div>
                      <div><strong>Previous Repairs:</strong> {d.previousRepairs || "—"}</div>
                    </div>

                    {Array.isArray(d.faults) && d.faults.length > 0 && (
                      <div style={{ marginBottom: 12 }}>
                        <strong>Reported Faults:</strong> {d.faults.join(", ")}
                      </div>
                    )}

                    {d.accessoriesIncluded && (
                      <div style={{ marginBottom: 12 }}>
                        <strong>Accessories Included:</strong> {d.accessoriesIncluded}
                      </div>
                    )}

                    {(d.notes || selected.description) && (
                      <div style={{ marginBottom: 12 }}>
                        <strong>Customer Notes:</strong> {d.notes || selected.description}
                      </div>
                    )}

                    {photos.length > 0 && (
                      <div style={{ marginBottom: 16 }}>
                        <strong style={{ display: "block", marginBottom: 6 }}>Uploaded Photos:</strong>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {photos.map((p, idx) => (
                            <a
                              key={`${p}-${idx}`}
                              href={imageUrl(p)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={imageUrl(p)}
                                alt={`Device ${idx + 1}`}
                                style={{
                                  width: 78,
                                  height: 78,
                                  objectFit: "cover",
                                  borderRadius: 8,
                                  border: "1px solid #e5e7eb",
                                }}
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}

              <form onSubmit={handleSave}>
                <div className="form-grid">
                  <label className="form-group">
                    <span>Quote Status</span>
                    <select
                      value={editForm.quoteStatus}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, quoteStatus: e.target.value }))
                      }
                    >
                      {QUOTE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-group">
                    <span>Offered Price (£)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editForm.offeredPrice}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, offeredPrice: e.target.value }))
                      }
                      placeholder="e.g. 220"
                    />
                  </label>
                </div>

                <label className="form-group" style={{ marginTop: 10 }}>
                  <span>Internal Staff Notes (Private)</span>
                  <textarea
                    rows={3}
                    value={editForm.staffNotes}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, staffNotes: e.target.value }))
                    }
                    placeholder="Private inspection notes, offer breakdown..."
                  />
                </label>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="modal-cancel-btn"
                    onClick={() => setSelected(null)}
                    disabled={saving}
                  >
                    Close
                  </button>
                  <button type="submit" className="modal-save-btn" disabled={saving}>
                    {saving ? "Saving..." : "Save Quote & Notes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
