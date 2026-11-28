
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminAnalytics.css";

function AdminAnalytics() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [overview, setOverview] = useState(null);
  const [agents, setAgents] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [sla, setSla] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        setError("");
        const results = await Promise.allSettled([
          api.get("/analytics/overview/"),
          api.get("/analytics/agents/"),
          api.get("/analytics/customers/"),
          api.get("/analytics/sla/"),
        ]);

        const setters = [
          setOverview,
          setAgents,
          setCustomers,
          setSla,
        ];

        const errors = [];

        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            setters[index](result.value.data);
          } else {
            errors.push(
              result.reason?.response?.data?.detail ||
              "One or more analytics sections could not be loaded."
            );
          }
        });

        if (errors.length) setError(errors[0]);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const formatLabel = (value) =>
    String(value || "")
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const Metric = ({ label, value }) => (
    <div className="admin-analytics-metric">
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </div>
  );

  const Breakdown = ({ title, rows }) => (
    <section className="admin-analytics-panel">
      <h2>{title}</h2>
      {Array.isArray(rows) && rows.length ? (
        <div className="admin-analytics-table-wrap">
          <table className="admin-analytics-table">
            <thead>
              <tr><th>Name</th><th>Count</th></tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.status || row.priority || row.category}-${index}`}>
                  <td>{formatLabel(row.status || row.priority || row.category)}</td>
                  <td>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="admin-analytics-empty">No data available.</p>
      )}
    </section>
  );

  if (loading) {
    return <div className="admin-analytics-loading">Loading Analytics...</div>;
  }

  return (
    <div className="admin-analytics-page">
      <header className="admin-analytics-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Administration Portal</p>
        </div>
        <div className="admin-analytics-header-right">
          <span>{user?.username || "Administrator"}</span>
          <button onClick={() => navigate("/admin")}>Dashboard</button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="admin-analytics-content">
        <div className="admin-analytics-heading">
          <div>
            <h1>Analytics Dashboard</h1>
            <p>Review ticket activity, team performance and service levels.</p>
          </div>
          <button onClick={() => window.location.reload()}>Refresh</button>
        </div>

        {error && <div className="admin-analytics-error">{error}</div>}

        <section className="admin-analytics-section">
          <h2>Ticket Overview</h2>
          <div className="admin-analytics-grid">
            <Metric label="Total Tickets" value={overview?.total_tickets} />
            <Metric label="Active Tickets" value={overview?.active_tickets} />
            <Metric label="Resolved Tickets" value={overview?.resolved_tickets} />
            <Metric label="Closed Tickets" value={overview?.closed_tickets} />
          </div>
        </section>

        <div className="admin-analytics-breakdowns">
          <Breakdown title="Ticket Status Breakdown" rows={overview?.status_breakdown} />
          <Breakdown title="Ticket Priority Breakdown" rows={overview?.priority_breakdown} />
          <Breakdown title="Ticket Category Breakdown" rows={overview?.category_breakdown} />
        </div>

        <section className="admin-analytics-panel">
          <h2>Agent Performance</h2>
          <div className="admin-analytics-grid compact">
            <Metric label="Total Agents" value={agents?.total_agents} />
          </div>
          <div className="admin-analytics-table-wrap">
            <table className="admin-analytics-table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Email</th>
                  <th>Assigned</th>
                  <th>Resolved</th>
                  <th>Closed</th>
                  <th>In Progress</th>
                  <th>Active Workload</th>
                </tr>
              </thead>
              <tbody>
                {(agents?.agent_performance || []).map((agent) => (
                  <tr key={agent.agent_id}>
                    <td>{agent.username}</td>
                    <td>{agent.email}</td>
                    <td>{agent.total_assigned}</td>
                    <td>{agent.resolved_tickets}</td>
                    <td>{agent.closed_tickets}</td>
                    <td>{agent.in_progress_tickets}</td>
                    <td>{agent.active_workload}</td>
                  </tr>
                ))}
                {!agents?.agent_performance?.length && (
                  <tr><td colSpan="7">No agent performance data.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-analytics-panel">
          <h2>Customer Analytics</h2>
          <div className="admin-analytics-grid">
            <Metric label="Total Customers" value={customers?.total_customers} />
            <Metric label="Active Customers" value={customers?.active_customers} />
            <Metric label="Inactive Customers" value={customers?.inactive_customers} />
            <Metric label="Customer Tickets" value={customers?.total_customer_tickets} />
          </div>
          <h3>Customer Performance</h3>
          <div className="admin-analytics-table-wrap">
            <table className="admin-analytics-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Company</th>
                  <th>Tickets</th>
                  <th>Account Status</th>
                </tr>
              </thead>
              <tbody>
                {(customers?.customer_performance || []).map((customer) => (
                  <tr key={customer.customer_id}>
                    <td>{customer.username}</td>
                    <td>{customer.email}</td>
                    <td>{customer.company_name || "—"}</td>
                    <td>{customer.total_tickets}</td>
                    <td>{customer.is_active ? "Active" : "Inactive"}</td>
                  </tr>
                ))}
                {!customers?.customer_performance?.length && (
                  <tr><td colSpan="5">No customer analytics available.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-analytics-panel">
          <h2>SLA Performance</h2>
          <div className="admin-analytics-grid">
            <Metric label="Total SLA Records" value={sla?.total_sla_records} />
            <Metric label="First Responses Completed" value={sla?.first_responses_completed} />
            <Metric label="Resolutions Completed" value={sla?.resolutions_completed} />
            <Metric label="First Response Breaches" value={sla?.first_response_breaches} />
            <Metric label="Resolution Breaches" value={sla?.resolution_breaches} />
            <Metric label="Total Escalations" value={sla?.total_escalations} />
            <Metric label="Completed SLA Records" value={sla?.completed_sla_records} />
            <Metric label="Compliant SLA Records" value={sla?.compliant_sla_records} />
            <Metric
              label="SLA Compliance"
              value={`${sla?.sla_compliance_percentage ?? 0}%`}
            />
          </div>

          <h3>Ticket SLA Details</h3>
          <div className="admin-analytics-table-wrap">
            <table className="admin-analytics-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Response Breach</th>
                  <th>Resolution Breach</th>
                  <th>Escalations</th>
                </tr>
              </thead>
              <tbody>
                {(sla?.ticket_sla_details || []).map((item) => (
                  <tr key={item.ticket_id}>
                    <td>{item.ticket_number}</td>
                    <td>{item.priority}</td>
                    <td>{formatLabel(item.status)}</td>
                    <td>{item.first_response_breached ? "Yes" : "No"}</td>
                    <td>{item.resolution_breached ? "Yes" : "No"}</td>
                    <td>{item.escalation_count}</td>
                  </tr>
                ))}
                {!sla?.ticket_sla_details?.length && (
                  <tr><td colSpan="6">No ticket SLA details available.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminAnalytics;
