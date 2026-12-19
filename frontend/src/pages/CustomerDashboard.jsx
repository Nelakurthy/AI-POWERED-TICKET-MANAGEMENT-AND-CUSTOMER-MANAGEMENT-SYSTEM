
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./CustomerDashboard.css";

function CustomerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const response = await api.get("/tickets/list/");
        const data = response.data;
        setTickets(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load your tickets."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const activeTickets = tickets.filter((ticket) =>
    ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(ticket.status)
  );

  const resolvedTickets = tickets.filter(
    (ticket) => ticket.status === "RESOLVED"
  );

  const closedTickets = tickets.filter(
    (ticket) => ticket.status === "CLOSED"
  );

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // AuthContext handles local token cleanup.
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="customer-dashboard">
      <header className="dashboard-header">
        <div>
          <h2>SmartDesk AI</h2>
          <span>Customer Support Portal</span>
        </div>

        <div className="dashboard-user">
          <span>{user?.username}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="welcome-section">
          <div>
            <h1>Welcome, {user?.username}!</h1>
            <p>Manage your support requests from one place.</p>
          </div>

          <div className="customer-dashboard-actions">
            <button
              className="create-ticket-button"
              onClick={() => navigate("/customer/create-ticket")}
            >
              + Create Ticket
            </button>

            <button
              className="my-tickets-button"
              onClick={() => navigate("/customer/my-tickets")}
            >
              My Tickets
            </button>

            <button
              className="view-faq-button"
              onClick={() => navigate("/customer/faqs")}
            >
              View FAQs
            </button>

            <button
              className="customer-knowledge-button"
              onClick={() => navigate("/customer/knowledge-base")}
            >
              Knowledge Base
            </button>

            <button
              className="customer-sla-button"
              onClick={() => navigate("/customer/sla")}
            >
              SLA Management
            </button>

            <button
              className="customer-notifications-button"
              onClick={() => navigate("/customer/notifications")}
            >
              Notifications
            </button>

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

        <section className="stats-grid">
          <div className="stat-card">
            <span>Total Tickets</span>
            <h2>{tickets.length}</h2>
          </div>

          <div className="stat-card">
            <span>Active Tickets</span>
            <h2>{activeTickets.length}</h2>
          </div>

          <div className="stat-card">
            <span>Resolved Tickets</span>
            <h2>{resolvedTickets.length}</h2>
          </div>

          <div className="stat-card">
            <span>Closed Tickets</span>
            <h2>{closedTickets.length}</h2>
          </div>
        </section>

        <section className="tickets-section" id="customer-tickets">
          <h2>My Recent Tickets</h2>

          {loading && <p>Loading your tickets...</p>}

          {error && <p className="dashboard-error">{error}</p>}

          {!loading && !error && tickets.length === 0 && (
            <p>You haven't created any tickets yet.</p>
          )}

          {!loading && !error && tickets.length > 0 && (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Ticket Number</th>
                    <th>Subject</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>

                <tbody>
                  {tickets.slice(0, 10).map((ticket) => (
                    <tr key={ticket.id}>
                      <td>
                        <button
                          type="button"
                          className="dashboard-ticket-link"
                          onClick={() =>
                            navigate(
                              `/customer/tickets/${ticket.ticket_number}`
                            )
                          }
                        >
                          {ticket.ticket_number}
                        </button>
                      </td>

                      <td>{ticket.subject}</td>
                      <td>{ticket.priority}</td>

                      <td>
                        <span className="ticket-status">
                          {ticket.status}
                        </span>
                      </td>

                      <td>
                        {ticket.created_at
                          ? new Date(
                              ticket.created_at
                            ).toLocaleDateString()
                          : "-"}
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

export default CustomerDashboard;
