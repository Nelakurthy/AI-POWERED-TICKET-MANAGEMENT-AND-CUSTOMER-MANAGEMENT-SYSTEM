
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminSLA.css";

const emptyForm = {
  priority: "LOW",
  first_response_minutes: 30,
  resolution_minutes: 1440,
  is_active: true,
};

function AdminSLA() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [rules, setRules] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getList = (data) =>
    Array.isArray(data) ? data : data?.results || [];

  const loadData = async () => {
    try {
      setError("");
      const [ruleRes, ticketRes, escalationRes] = await Promise.all([
        api.get("/sla/rules/"),
        api.get("/sla/tickets/"),
        api.get("/sla/escalations/"),
      ]);

      setRules(getList(ruleRes.data));
      setTickets(getList(ticketRes.data));
      setEscalations(getList(escalationRes.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load SLA information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((old) => ({
      ...old,
      [name]: type === "checkbox"
        ? checked
        : ["first_response_minutes", "resolution_minutes"].includes(name)
          ? Number(value)
          : value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        await api.patch(`/sla/rules/${editingId}/`, form);
        setSuccess("SLA rule updated successfully.");
      } else {
        await api.post("/sla/rules/", form);
        setSuccess("SLA rule created successfully.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      const data = err.response?.data;
      setError(
        typeof data === "string"
          ? data
          : data?.detail ||
            Object.values(data || {}).flat().join(" ") ||
            "Unable to save SLA rule."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rule) => {
    setEditingId(rule.id);
    setForm({
      priority: rule.priority,
      first_response_minutes: rule.first_response_minutes,
      resolution_minutes: rule.resolution_minutes,
      is_active: rule.is_active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this SLA rule?")) {
      return;
    }

    try {
      setError("");
      await api.delete(`/sla/rules/${id}/`);
      setSuccess("SLA rule deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete this SLA rule. It may be linked to ticket SLA records."
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "—";

  if (loading) {
    return <div className="admin-sla-loading">Loading SLA Management...</div>;
  }

  return (
    <div className="admin-sla-page">
      <header className="admin-sla-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Administration Portal</p>
        </div>
        <div className="admin-sla-header-right">
          <span>{user?.username || "Administrator"}</span>
          <button onClick={() => navigate("/admin")}>Dashboard</button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="admin-sla-content">
        <div className="admin-sla-heading">
          <div>
            <h1>SLA Management</h1>
            <p>Configure service targets and monitor ticket SLA performance.</p>
          </div>
        </div>

        {error && <div className="admin-sla-error">{error}</div>}
        {success && <div className="admin-sla-success">{success}</div>}

        <section className="admin-sla-panel">
          <h2>{editingId ? "Edit SLA Rule" : "Create SLA Rule"}</h2>

          <form className="admin-sla-form" onSubmit={handleSubmit}>
            <label>
              Priority
              <select
                name="priority"
                value={form.priority}
                onChange={handleChange}
                disabled={Boolean(editingId)}
                required
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </label>

            <label>
              First Response (minutes)
              <input
                type="number"
                name="first_response_minutes"
                min="1"
                value={form.first_response_minutes}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Resolution (minutes)
              <input
                type="number"
                name="resolution_minutes"
                min="1"
                value={form.resolution_minutes}
                onChange={handleChange}
                required
              />
            </label>

            <label className="admin-sla-checkbox">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleChange}
              />
              Active rule
            </label>

            <div className="admin-sla-form-actions">
              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Rule" : "Create Rule"}
              </button>
              {editingId && (
                <button type="button" className="admin-sla-cancel" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="admin-sla-panel">
          <h2>SLA Rules ({rules.length})</h2>
          <div className="admin-sla-table-wrap">
            <table className="admin-sla-table">
              <thead>
                <tr>
                  <th>Priority</th>
                  <th>First Response</th>
                  <th>Resolution</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.id}>
                    <td>{rule.priority}</td>
                    <td>{rule.first_response_minutes} min</td>
                    <td>{rule.resolution_minutes} min</td>
                    <td>
                      <span className={rule.is_active ? "sla-active" : "sla-inactive"}>
                        {rule.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="admin-sla-actions">
                      <button onClick={() => handleEdit(rule)}>Edit</button>
                      <button className="delete" onClick={() => handleDelete(rule.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {rules.length === 0 && (
                  <tr><td colSpan="5">No SLA rules found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-sla-panel">
          <h2>Ticket SLA Records ({tickets.length})</h2>
          <div className="admin-sla-table-wrap">
            <table className="admin-sla-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Customer</th>
                  <th>Agent</th>
                  <th>Priority</th>
                  <th>First Response Due</th>
                  <th>Resolution Due</th>
                  <th>Breaches</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((item) => (
                  <tr key={item.id}>
                    <td>{item.ticket_number || item.ticket}</td>
                    <td>{item.customer_username}</td>
                    <td>{item.assigned_agent_username || "Unassigned"}</td>
                    <td>{item.priority}</td>
                    <td>{formatDate(item.first_response_due_at)}</td>
                    <td>{formatDate(item.resolution_due_at)}</td>
                    <td>
                      {item.first_response_breached && <span className="sla-breach">Response</span>}
                      {item.resolution_breached && <span className="sla-breach">Resolution</span>}
                      {!item.first_response_breached && !item.resolution_breached && "None"}
                    </td>
                  </tr>
                ))}
                {tickets.length === 0 && (
                  <tr><td colSpan="7">No ticket SLA records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-sla-panel">
          <h2>SLA Escalations ({escalations.length})</h2>
          <div className="admin-sla-table-wrap">
            <table className="admin-sla-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Breach Type</th>
                  <th>Description</th>
                  <th>Escalated At</th>
                </tr>
              </thead>
              <tbody>
                {escalations.map((item) => (
                  <tr key={item.id}>
                    <td>{item.ticket_number || item.ticket_sla}</td>
                    <td>{item.breach_type}</td>
                    <td>{item.description}</td>
                    <td>{formatDate(item.escalated_at)}</td>
                  </tr>
                ))}
                {escalations.length === 0 && (
                  <tr><td colSpan="4">No escalations found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminSLA;
