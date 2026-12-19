
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [overview, setOverview] = useState(null);
  const [agents, setAgents] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [sla, setSla] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setError("");

        const responses = await Promise.all([
          api.get("/analytics/overview/"),
          api.get("/analytics/agents/"),
          api.get("/analytics/customers/"),
          api.get("/analytics/sla/"),
        ]);

        setOverview(responses[0].data);
        setAgents(responses[1].data);
        setCustomers(responses[2].data);
        setSla(responses[3].data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load dashboard analytics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  useEffect(() => {
    if (!loading && window.location.hash) {
      const target = document.getElementById(window.location.hash.slice(1));
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch {
      setError("Unable to logout. Please try again.");
    }
  };

  const formatLabel = (key) =>
    key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const renderMetrics = (data) => {
    if (!data || typeof data !== "object") return null;

    return Object.entries(data)
      .filter(([, value]) =>
        value === null ||
        ["string", "number", "boolean"].includes(typeof value)
      )
      .map(([key, value]) => (
        <div className="admin-metric" key={key}>
          <span>{formatLabel(key)}</span>
          <strong>{value === null ? "N/A" : String(value)}</strong>
        </div>
      ));
  };

  if (loading) {
    return (
      <div className="admin-loading">
        Loading Admin Dashboard...
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Administration Portal</p>
        </div>

        <div className="admin-header-right">
          <span>{user?.username || "Administrator"}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="admin-content">
        <section className="admin-welcome">
          <div>
            <h1>Admin Dashboard</h1>
            <p>
              Monitor tickets, customers, agents and SLA performance
              from one place.
            </p>
          </div>

          <div className="admin-dashboard-actions">

            {/* Ticket Management */}
            <button
              className="admin-tickets-button"
              onClick={() => navigate("/admin/tickets")}
            >
              Ticket Management
            </button>

            {/* FAQ Management */}
            <button
              className="admin-faq-button"
              onClick={() => navigate("/admin/faqs")}
            >
              FAQ Management
            </button>

            {/* Knowledge Base */}
            <button
              className="admin-knowledge-button"
              onClick={() => navigate("/admin/knowledge-base")}
            >
              Knowledge Base
            </button>

            {/* SLA Management */}
            <button
              className="admin-sla-button"
              onClick={() => navigate("/admin/sla")}
            >
              SLA Management
            </button>

            {/* Analytics */}
            <button
              className="admin-analytics-button"
              onClick={() => navigate("/admin/analytics")}
            >
              Analytics
            </button>

            {/* Notifications */}
            <button
              className="admin-notifications-button"
              onClick={() => navigate("/admin/notifications")}
            >
              Notifications
            </button>

            {/* AI Assistant */}
            <button
              className="dashboard-ai-button"
              onClick={() => navigate("/ai-assistant")}
            >
              <span className="ai-robot-icon">🤖</span>
              <span>AI Assistant</span>
              <span className="ai-button-arrow">→</span>
            </button>

          </div>
        </section>

        {error && (
          <div className="admin-error">
            {error}
          </div>
        )}

        {/* Overall Analytics */}
        <section className="admin-section">
          <h2>Overall Analytics</h2>
          <div className="admin-metrics-grid">
            {renderMetrics(overview)}
            {!overview && <p>No overview data available.</p>}
          </div>
        </section>

        {/* Agent Analytics */}
        <section className="admin-section" id="agent-analytics">
          <h2>Agent Analytics</h2>
          <div className="admin-metrics-grid">
            {renderMetrics(agents)}
            {!agents && <p>No agent analytics available.</p>}
          </div>
        </section>

        {/* Customer Analytics */}
        <section className="admin-section" id="customer-analytics">
          <h2>Customer Analytics</h2>
          <div className="admin-metrics-grid">
            {renderMetrics(customers)}
            {!customers && <p>No customer analytics available.</p>}
          </div>
        </section>

        {/* SLA Performance */}
        <section className="admin-section">
          <h2>SLA Performance</h2>
          <div className="admin-metrics-grid">
            {renderMetrics(sla)}
            {!sla && <p>No SLA analytics available.</p>}
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
