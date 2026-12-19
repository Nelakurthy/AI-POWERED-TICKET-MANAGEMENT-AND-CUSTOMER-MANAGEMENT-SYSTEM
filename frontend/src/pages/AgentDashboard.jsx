
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AgentDashboard.css";

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.tickets)) return data.tickets;
  return [];
}

function AgentDashboard({ showOnlyTickets = false }) {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/tickets/list/");
      setTickets(getList(response.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load assigned tickets. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter((t) => t.status === "OPEN").length,
    assigned: tickets.filter((t) => t.status === "ASSIGNED").length,
    inProgress: tickets.filter((t) => t.status === "IN_PROGRESS").length,
    resolved: tickets.filter((t) => t.status === "RESOLVED").length,
    closed: tickets.filter((t) => t.status === "CLOSED").length,
  }), [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        ticket.ticket_number?.toLowerCase().includes(searchText) ||
        ticket.subject?.toLowerCase().includes(searchText) ||
        ticket.customer_username?.toLowerCase().includes(searchText) ||
        ticket.customer_email?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" || ticket.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, statusFilter]);

  const formatDate = (date) =>
    date ? new Date(date).toLocaleString() : "—";

  return (
    <div className={`agent-dashboard ${showOnlyTickets ? "agent-dashboard--tickets-only" : ""}`}>

      {/* Header */}
      <header className="agent-header">

        <div>
          <h1>SmartDesk AI</h1>
          <p>Agent Workspace</p>
        </div>

        <div className="agent-header-actions">

          <button
            onClick={() => navigate("/agent/knowledge-base")}
            className="agent-knowledge-button"
          >
            Knowledge Base
          </button>

          <button
            onClick={() => navigate("/agent/sla")}
            className="agent-sla-button"
          >
            SLA Management
          </button>

          <button
            onClick={() => navigate("/agent/notifications")}
            className="agent-notifications-button"
          >
            Notifications
          </button>

          {/* Robot AI Assistant Button */}
          <button
            onClick={() => navigate("/ai-assistant")}
            className="dashboard-ai-button"
          >
            <span className="ai-robot-icon">🤖</span>
            <span>AI Assistant</span>
            <span className="ai-button-arrow">→</span>
          </button>

          <button
            onClick={fetchTickets}
            className="refresh-button"
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh Tickets"}
          </button>

        </div>
      </header>

      {/* Dashboard Content */}
      <main className="agent-content">

        <section className="agent-welcome">
          <div>
            <h2>Agent Dashboard</h2>
            <p>View and manage the tickets assigned to you.</p>
          </div>
          <button className="refresh-button" onClick={fetchTickets} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh Tickets"}
          </button>
        </section>

        {/* Ticket Statistics */}
        <section className="agent-stats">

          <div className="agent-stat-card">
            <span>Total Tickets</span>
            <strong>{stats.total}</strong>
          </div>

          <div className="agent-stat-card">
            <span>Open</span>
            <strong>{stats.open}</strong>
          </div>

          <div className="agent-stat-card">
            <span>Assigned</span>
            <strong>{stats.assigned}</strong>
          </div>

          <div className="agent-stat-card">
            <span>In Progress</span>
            <strong>{stats.inProgress}</strong>
          </div>

          <div className="agent-stat-card">
            <span>Resolved</span>
            <strong>{stats.resolved}</strong>
          </div>

          <div className="agent-stat-card">
            <span>Closed</span>
            <strong>{stats.closed}</strong>
          </div>

        </section>

        {/* Assigned Tickets */}
        <section className="agent-ticket-section" id="assigned-tickets">

          <div className="agent-section-heading">
            <h2>My Assigned Tickets</h2>
            <p>Tickets assigned to your agent account.</p>
          </div>

          {/* Search and Filters */}
          <div className="agent-filters">

            <input
              type="text"
              placeholder="Search ticket number, subject or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

          </div>

          {/* Ticket Results */}
          {loading ? (

            <p className="agent-message">
              Loading tickets...
            </p>

          ) : error ? (

            <div className="agent-error">
              <p>{error}</p>
              <button onClick={fetchTickets}>
                Try Again
              </button>
            </div>

          ) : filteredTickets.length === 0 ? (

            <p className="agent-message">
              No assigned tickets found.
            </p>

          ) : (

            <div className="agent-table-wrapper">

              <table className="agent-ticket-table">

                <thead>
                  <tr>
                    <th>Ticket Number</th>
                    <th>Subject</th>
                    <th>Customer</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredTickets.map((ticket) => (

                    <tr key={ticket.id}>

                      <td className="agent-ticket-number">
                        <Link
                          to={`/agent/tickets/${ticket.ticket_number}`}
                        >
                          {ticket.ticket_number}
                        </Link>
                      </td>

                      <td>{ticket.subject}</td>

                      <td>
                        <div>
                          {ticket.customer_username || "—"}
                        </div>
                        <small>
                          {ticket.customer_email || ""}
                        </small>
                      </td>

                      <td>{ticket.category}</td>

                      <td>
                        <span
                          className={`priority-badge ${ticket.priority?.toLowerCase()}`}
                        >
                          {ticket.priority}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`agent-status ${ticket.status?.toLowerCase()}`}
                        >
                          {ticket.status?.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td>{formatDate(ticket.created_at)}</td>

                      <td>
                        <Link
                          className="agent-view-link"
                          to={`/agent/tickets/${ticket.ticket_number}`}
                        >
                          View
                        </Link>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

      </main>
    </div>
  );
}

export default AgentDashboard;
