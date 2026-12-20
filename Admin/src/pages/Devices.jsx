import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Smartphone,
  CheckCircle,
  AlertCircle,
  X,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  getDevices,
  createDevice,
  updateDevice,
  deleteDevice,
} from "../services/api";

import "./Products.css";

const CATEGORIES = [
  "Mobile Phone",
  "iPad",
  "Tablet",
  "Laptop",
  "Smartwatch",
  "Console",
  "Other",
];

const REPAIR_KEYS = [
  { key: "screen", label: "Screen Replacement (£)" },
  { key: "battery", label: "Battery Replacement (£)" },
  { key: "charging-port", label: "Charging Port (£)" },
  { key: "back-glass", label: "Back Glass (£)" },
  { key: "camera", label: "Camera (£)" },
  { key: "water-damage", label: "Water Damage (£)" },
];

const emptyForm = {
  name: "",
  brand: "",
  category: "Mobile Phone",
  isActive: true,
  repairPrices: {},
};

export default function Devices() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadDevices = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getDevices();
      setDevices(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load device models.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
  }, []);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(t);
  }, [success]);

  const handleAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  };

  const handleEdit = (device) => {
    setEditing(device);
    setForm({
      name: device.name || "",
      brand: device.brand || "",
      category: device.category || "Mobile Phone",
      isActive: device.isActive !== undefined ? device.isActive : true,
      repairPrices: device.repairPrices || {},
    });
    setError("");
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.brand.trim()) {
      setError("Model name and brand are required.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        category: form.category,
        isActive: form.isActive,
        repairPrices: form.repairPrices,
      };

      if (editing) {
        await updateDevice(editing.id, payload);
        setSuccess("Device model updated successfully.");
      } else {
        await createDevice(payload);
        setSuccess("Device model added successfully.");
      }
      setShowModal(false);
      await loadDevices();
    } catch (err) {
      setError(err.message || "Failed to save device model.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (device) => {
    if (!window.confirm(`Delete "${device.brand} ${device.name}"?`)) return;
    try {
      setDeletingId(device.id);
      await deleteDevice(device.id);
      setDevices((prev) => prev.filter((d) => d.id !== device.id));
      setSuccess("Device model deleted.");
    } catch (err) {
      setError(err.message || "Failed to delete device model.");
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      const catOk = categoryFilter === "All" || d.category === categoryFilter;
      const searchOk =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.brand.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [devices, search, categoryFilter]);

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <span className="products-eyebrow">REPAIR CATALOGUE</span>
          <h1>Device Models &amp; Repair Prices</h1>
          <p>Manage supported device models and optional model-specific repair prices.</p>
        </div>

        <div className="products-header-actions">
          <button className="products-refresh-btn" onClick={loadDevices} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            Refresh
          </button>
          <button className="products-add-btn" onClick={handleAdd}>
            <Plus size={18} />
            Add Device Model
          </button>
        </div>
      </div>

      {success && (
        <div className="products-alert success">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {error && !showModal && (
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
            placeholder="Search by brand or model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="products-filters">
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="products-table-card">
        {loading ? (
          <div className="products-loading">
            <Loader2 size={28} className="spin" />
            <p>Loading device models...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="products-empty">
            <Smartphone size={36} />
            <h3>No device models found</h3>
            <p>Add a device model to customize your repair catalogue and pricing.</p>
          </div>
        ) : (
          <div className="products-table-wrapper">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Brand</th>
                  <th>Model</th>
                  <th>Category</th>
                  <th>Repair Price Overrides</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => {
                  const overrides = Object.entries(d.repairPrices || {}).filter(
                    ([, v]) => v !== "" && v !== null && Number(v) > 0
                  );
                  return (
                    <tr key={d.id}>
                      <td><strong>{d.brand}</strong></td>
                      <td>{d.name}</td>
                      <td>{d.category}</td>
                      <td>
                        {overrides.length > 0
                          ? overrides.map(([k, v]) => `${k}: £${v}`).join(", ")
                          : "Default service pricing"}
                      </td>
                      <td>{d.isActive ? "Active" : "Hidden"}</td>
                      <td>
                        <div className="products-actions">
                          <button
                            className="action-btn edit"
                            onClick={() => handleEdit(d)}
                            title="Edit device"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="action-btn delete"
                            onClick={() => handleDelete(d)}
                            disabled={deletingId === d.id}
                            title="Delete device"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? "Edit Device Model" : "Add Device Model"}</h2>
              <button className="modal-close" onClick={() => !saving && setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="products-alert error" style={{ margin: "12px 20px 0" }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="form-grid">
                <label className="form-group">
                  <span>Brand *</span>
                  <input
                    name="brand"
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                    placeholder="e.g. Apple, Samsung"
                    required
                  />
                </label>

                <label className="form-group">
                  <span>Model Name *</span>
                  <input
                    name="name"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. iPhone 15 Pro"
                    required
                  />
                </label>

                <label className="form-group">
                  <span>Category *</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-group">
                  <span>Visibility</span>
                  <select
                    value={form.isActive ? "1" : "0"}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.value === "1" }))}
                  >
                    <option value="1">Active on Website</option>
                    <option value="0">Hidden</option>
                  </select>
                </label>
              </div>

              <div style={{ marginTop: 14 }}>
                <strong style={{ display: "block", marginBottom: 8, fontSize: 13 }}>
                  Model-Specific Repair Prices (optional — leave blank for default)
                </strong>
                <div className="form-grid">
                  {REPAIR_KEYS.map((rk) => (
                    <label className="form-group" key={rk.key}>
                      <span>{rk.label}</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.repairPrices?.[rk.key] ?? ""}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            repairPrices: {
                              ...(p.repairPrices || {}),
                              [rk.key]: e.target.value,
                            },
                          }))
                        }
                        placeholder="Default"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-save-btn" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Save Changes" : "Add Model"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
