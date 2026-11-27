
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AdminTickets.css";

const STATUSES = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const CATEGORIES = ["TECH", "BILL", "ACC", "GEN"];

function AdminTickets() {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [updatingTicket, setUpdatingTicket] = useState("");

  const getErrorMessage = (err) => {
    const data = err.response?.data;

    if (!data) {
      return "Something went wrong. Please try again.";
    }

    if (typeof data.detail === "string") {
      return data.detail;
    }

    return Object.values(data)
      .flat()
      .map((item) =>
        typeof item === "string" ? item : JSON.stringify(item)
      )
      .join(" ");
  };

  const fetchTickets = async () => {
    try {
      setError("");

      const response = await api.get("/tickets/list/");
      const data = response.data;

      setTickets(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const fetchAgents = async () => {
    try {
      const response = await api.get("/agents/list/");
      const data = response.data;

      const agentList = Array.isArray(data)
        ? data
        : data.results || data.agents || [];

      setAgents(agentList);
    } catch (err) {
      console.error("Agent loading failed:", err);
      setAgents([]);
    }
  };

  const loadData = async () => {
    setLoading(true);

    await Promise.all([
      fetchTickets(),
      fetchAgents(),
    ]);

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        ticket.ticket_number?.toLowerCase().includes(searchValue) ||
        ticket.subject?.toLowerCase().includes(searchValue) ||
        ticket.customer_username?.toLowerCase().includes(searchValue) ||
        ticket.customer_email?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" ||
        ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" ||
        ticket.priority === priorityFilter;

      const matchesCategory =
        categoryFilter === "ALL" ||
        ticket.category === categoryFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesCategory
      );
    });
  }, [
    tickets,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
  ]);

  const updateTicket = async (ticketNumber, payload) => {
    try {
      setUpdatingTicket(ticketNumber);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/tickets/admin/${ticketNumber}/update/`,
        payload
      );

      setSuccess(
        response.data.message || "Ticket updated successfully."
      );

      await fetchTickets();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingTicket("");
    }
  };

  const handleAgentChange = async (ticket, value) => {
    const agentUserId = value === "" ? null : Number(value);

    if (
      agentUserId === (ticket.assigned_agent ?? null)
    ) {
      return;
    }

    await updateTicket(ticket.ticket_number, {
      assigned_agent: agentUserId,
    });
  };

  const handlePriorityChange = async (ticket, priority) => {
    if (priority === ticket.priority) return;

    await updateTicket(ticket.ticket_number, { priority });
  };

  const handleStatusChange = async (ticket, status) => {
    if (status === ticket.status) return;

    await updateTicket(ticket.ticket_number, { status });
  };

  const getStatusClass = (status) =>
    `status-${status?.toLowerCase()}`;

  const getPriorityClass = (priority) =>
    `priority-${priority?.toLowerCase()}`;

  if (loading) {
    return (
      <div className="admin-tickets-loading">
        Loading tickets...
      </div>
    );
  }

  return (
    <div className="admin-tickets-page">
      <header className="admin-tickets-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Administration Portal</p>
        </div>

        <div className="admin-header-actions">
          <button
            className="admin-back-button"
            onClick={() => navigate("/admin")}
          >
            Dashboard
          </button>

          <button
            className="admin-refresh-button"
            onClick={loadData}
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="admin-tickets-container">
        <div className="admin-tickets-title">
          <div>
            <h2>Ticket Management</h2>
            <p>
              View, assign and manage customer support tickets.
            </p>
          </div>

          <div className="admin-ticket-total">
            Total Tickets: {tickets.length}
          </div>
        </div>

        {error && (
          <div className="admin-message admin-error">
            {error}
          </div>
        )}

        {success && (
          <div className="admin-message admin-success">
            {success}
          </div>
        )}

        <section className="admin-ticket-filters">
          <input
            type="text"
            placeholder="Search ticket, subject or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">All Priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </section>

        <section className="admin-tickets-table-section">
          {filteredTickets.length === 0 ? (
            <div className="admin-no-tickets">
              No tickets found.
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-tickets-table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Customer</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assigned Agent</th>
                    <th>Created</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTickets.map((ticket) => (
                    <tr key={ticket.id}>
                      <td>
                        <strong>{ticket.ticket_number}</strong>
                        <span className="admin-ticket-subject">
                          {ticket.subject}
                        </span>
                      </td>

                      <td>
                        <strong>{ticket.customer_username}</strong>
                        <span className="admin-ticket-email">
                          {ticket.customer_email}
                        </span>
                      </td>

                      <td>{ticket.category}</td>

                      <td>
                        <select
                          className={`admin-inline-select ${getPriorityClass(ticket.priority)}`}
                          value={ticket.priority}
                          disabled={updatingTicket === ticket.ticket_number}
                          onChange={(e) =>
                            handlePriorityChange(ticket, e.target.value)
                          }
                        >
                          {PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>
                              {priority}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        <select
                          className={`admin-inline-select ${getStatusClass(ticket.status)}`}
                          value={ticket.status}
                          disabled={updatingTicket === ticket.ticket_number}
                          onChange={(e) =>
                            handleStatusChange(ticket, e.target.value)
                          }
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        <select
                          className="admin-agent-select"
                          value={ticket.assigned_agent ?? ""}
                          disabled={updatingTicket === ticket.ticket_number}
                          onChange={(e) =>
                            handleAgentChange(ticket, e.target.value)
                          }
                        >
                          <option value="">Unassigned</option>

                          {agents.map((agent) => (
                            <option
                              key={agent.id}
                              value={agent.user_id}
                            >
                              {agent.username} - {agent.department}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        {ticket.created_at
                          ? new Date(
                              ticket.created_at
                            ).toLocaleDateString()
                          : "-"}
                      </td>

                      <td>
                        <Link
                          className="admin-view-ticket"
                          to={`/admin/tickets/${ticket.ticket_number}`}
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

        <p className="admin-filter-count">
          Showing {filteredTickets.length} of {tickets.length} tickets
        </p>
      </main>
    </div>
  );
}

export default AdminTickets;
