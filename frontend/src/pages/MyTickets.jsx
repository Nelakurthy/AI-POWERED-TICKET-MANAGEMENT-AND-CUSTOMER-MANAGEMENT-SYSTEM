
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./MyTickets.css";

function MyTickets() {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const response = await api.get("/tickets/list/");
        const data = response.data;

        setTickets(
          Array.isArray(data) ? data : data.results || []
        );
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load tickets."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch =
        ticket.ticket_number?.toLowerCase().includes(search.toLowerCase()) ||
        ticket.subject?.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || ticket.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, statusFilter]);

  return (
    <div className="my-tickets-page">

      <header className="my-tickets-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Customer Support Portal</p>
        </div>

        <button onClick={() => navigate("/customer")}>
          Back to Dashboard
        </button>
      </header>

      <main className="my-tickets-content">

        <div className="my-tickets-title">
          <div>
            <h1>My Tickets</h1>
            <p>View and track all your support requests.</p>
          </div>

          <button
            className="new-ticket-button"
            onClick={() => navigate("/customer/create-ticket")}
          >
            + Create Ticket
          </button>
        </div>

        <div className="ticket-filters">

          <input
            type="text"
            placeholder="Search ticket number or subject..."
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

        {loading && <p>Loading tickets...</p>}

        {error && <p className="my-tickets-error">{error}</p>}

        {!loading && !error && filteredTickets.length === 0 && (
          <div className="empty-tickets">
            <h3>No tickets found</h3>
            <p>Try changing your search or status filter.</p>
          </div>
        )}

        {!loading && !error && filteredTickets.length > 0 && (
          <div className="my-tickets-table-wrapper">
            <table className="my-tickets-table">
              <thead>
                <tr>
                  <th>Ticket Number</th>
                  <th>Subject</th>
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
                    <td>{ticket.ticket_number}</td>
                    <td>{ticket.subject}</td>
                    <td>{ticket.category}</td>
                    <td>{ticket.priority}</td>
                    <td>
                      <span className={`status-badge ${ticket.status.toLowerCase()}`}>
                        {ticket.status.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        className="view-ticket-button"
                        onClick={() =>
                          navigate(`/customer/tickets/${ticket.ticket_number}`)
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </main>
    </div>
  );
}

export default MyTickets;
