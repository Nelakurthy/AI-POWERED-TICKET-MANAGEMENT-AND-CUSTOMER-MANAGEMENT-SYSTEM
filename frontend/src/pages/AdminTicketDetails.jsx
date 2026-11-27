
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import "./AdminTicketDetails.css";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const getList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.messages)) return data.messages;
  if (Array.isArray(data?.history)) return data.history;
  return [];
};

const getAdminStatusOptions = (status) => {
  const transitions = {
    OPEN: ["OPEN", "ASSIGNED"],
    ASSIGNED: ["ASSIGNED"],
    IN_PROGRESS: ["IN_PROGRESS"],
    RESOLVED: ["RESOLVED", "CLOSED", "IN_PROGRESS"],
    CLOSED: ["CLOSED", "OPEN"],
  };

  return transitions[status] || [status];
};

function AdminTicketDetails() {
  const { ticketNumber } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  const [newMessage, setNewMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [success, setSuccess] = useState("");

  const getErrorMessage = (err) => {
    const data = err.response?.data;

    if (!data) return "Something went wrong. Please try again.";
    if (typeof data.detail === "string") return data.detail;

    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : typeof value === "string"
            ? value
            : JSON.stringify(value);

        return `${key}: ${message}`;
      })
      .join(" | ");
  };

  const fetchTicketData = async () => {
    try {
      setError("");

      const [
        ticketResponse,
        messageResponse,
        historyResponse,
        agentResponse,
      ] = await Promise.all([
        api.get(`/tickets/detail/${ticketNumber}/`),
        api.get(`/tickets/${ticketNumber}/messages/`),
        api.get(`/tickets/${ticketNumber}/status-history/`),
        api.get("/agents/list/"),
      ]);

      const ticketData =
        ticketResponse.data.ticket || ticketResponse.data;

      const agentData = Array.isArray(agentResponse.data)
        ? agentResponse.data
        : agentResponse.data.results || [];

      setTicket(ticketData);
      setMessages(getList(messageResponse.data));
      setHistory(getList(historyResponse.data));
      setAgents(agentData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketData();
  }, [ticketNumber]);

  const updateTicket = async (payload) => {
    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/tickets/admin/${ticketNumber}/update/`,
        payload
      );

      setSuccess(
        response.data.message || "Ticket updated successfully."
      );

      await fetchTicketData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const handleAgentChange = async (event) => {
    const value = event.target.value;
    const agentUserId = value === "" ? null : Number(value);

    if (agentUserId === (ticket.assigned_agent ?? null)) return;

    await updateTicket({
      assigned_agent: agentUserId,
    });
  };

  const handlePriorityChange = async (event) => {
    const priority = event.target.value;

    if (priority === ticket.priority) return;

    await updateTicket({ priority });
  };

  const handleStatusChange = async (event) => {
    const status = event.target.value;

    if (status === ticket.status) return;

    await updateTicket({ status });
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    if (!newMessage.trim()) {
      setMessageError("Please enter a message.");
      return;
    }

    try {
      setSending(true);
      setMessageError("");
      setError("");
      setSuccess("");

      await api.post(
        `/tickets/${ticketNumber}/messages/`,
        {
          message: newMessage.trim(),
          is_internal: isInternal,
        }
      );

      setNewMessage("");
      setIsInternal(false);

      setSuccess(
        isInternal
          ? "Internal note added successfully."
          : "Reply sent successfully."
      );

      const response = await api.get(
        `/tickets/${ticketNumber}/messages/`
      );

      setMessages(getList(response.data));
    } catch (err) {
      setMessageError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleString();
  };

  if (loading) {
    return (
      <div className="admin-ticket-details-loading">
        Loading ticket details...
      </div>
    );
  }

  if (error && !ticket) {
    return (
      <div className="admin-ticket-details-page">
        <p className="admin-detail-error">{error}</p>

        <button onClick={() => navigate("/admin/tickets")}>
          Back to Tickets
        </button>
      </div>
    );
  }

  if (!ticket) return null;

  const statusOptions = getAdminStatusOptions(ticket.status);

  return (
    <div className="admin-ticket-details-page">
      <header className="admin-detail-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Administration Portal</p>
        </div>

        <button
          onClick={() => navigate("/admin/tickets")}
          className="admin-detail-back-button"
        >
          Back to Tickets
        </button>
      </header>

      <main className="admin-detail-container">
        <button
          className="admin-detail-back-link"
          onClick={() => navigate("/admin/tickets")}
        >
          ← Ticket Management
        </button>

        <section className="admin-detail-card">
          <div className="admin-detail-title-row">
            <div>
              <h2>{ticket.ticket_number}</h2>
              <h3>{ticket.subject}</h3>
            </div>

            <span
              className={`admin-detail-status ${ticket.status?.toLowerCase()}`}
            >
              {ticket.status?.replace("_", " ")}
            </span>
          </div>

          <div className="admin-detail-grid">
            <div>
              <span>Customer</span>
              <strong>{ticket.customer_username || "-"}</strong>
            </div>

            <div>
              <span>Customer Email</span>
              <strong>{ticket.customer_email || "-"}</strong>
            </div>

            <div>
              <span>Category</span>
              <strong>{ticket.category}</strong>
            </div>

            <div>
              <span>Created</span>
              <strong>{formatDate(ticket.created_at)}</strong>
            </div>

            <div>
              <span>Last Updated</span>
              <strong>{formatDate(ticket.updated_at)}</strong>
            </div>

            <div>
              <span>Ticket ID</span>
              <strong>{ticket.id}</strong>
            </div>
          </div>

          <div className="admin-detail-description">
            <h3>Description</h3>
            <p>{ticket.description}</p>
          </div>
        </section>

        {error && (
          <div className="admin-detail-error">{error}</div>
        )}

        {success && (
          <div className="admin-detail-success">{success}</div>
        )}

        <section className="admin-detail-card">
          <h2>Manage Ticket</h2>

          <div className="admin-manage-grid">
            <div className="admin-manage-field">
              <label htmlFor="assignedAgent">Assigned Agent</label>

              <select
                id="assignedAgent"
                value={ticket.assigned_agent ?? ""}
                onChange={handleAgentChange}
                disabled={updating}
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
            </div>

            <div className="admin-manage-field">
              <label htmlFor="ticketPriority">Priority</label>

              <select
                id="ticketPriority"
                value={ticket.priority}
                onChange={handlePriorityChange}
                disabled={updating}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-manage-field">
              <label htmlFor="ticketStatus">Status</label>

              <select
                id="ticketStatus"
                value={ticket.status}
                onChange={handleStatusChange}
                disabled={updating || statusOptions.length === 1}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {updating && (
            <p className="admin-detail-muted">
              Updating ticket...
            </p>
          )}
        </section>

        <section className="admin-detail-card">
          <h2>Conversation and Internal Notes</h2>

          {messages.length === 0 ? (
            <p className="admin-detail-muted">
              No messages yet.
            </p>
          ) : (
            <div className="admin-message-list">
              {messages.map((item) => (
                <div
                  className={`admin-message-item ${
                    item.is_internal ? "internal-note" : ""
                  }`}
                  key={item.id}
                >
                  <div className="admin-message-heading">
                    <strong>
                      {item.sender_username || "User"}
                    </strong>

                    <span>
                      {formatDate(item.created_at)}
                    </span>
                  </div>

                  {item.is_internal && (
                    <span className="admin-internal-label">
                      INTERNAL NOTE
                    </span>
                  )}

                  <p>{item.message}</p>
                </div>
              ))}
            </div>
          )}

          {ticket.status !== "CLOSED" && (
            <form
              className="admin-message-form"
              onSubmit={handleSendMessage}
            >
              <label htmlFor="adminNewMessage">
                Write a reply or internal note
              </label>

              <textarea
                id="adminNewMessage"
                rows="4"
                value={newMessage}
                onChange={(event) =>
                  setNewMessage(event.target.value)
                }
                placeholder="Type your message..."
              />

              <label className="admin-internal-checkbox">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(event) =>
                    setIsInternal(event.target.checked)
                  }
                />
                Add as internal note (not visible to customer)
              </label>

              {messageError && (
                <p className="admin-detail-error">
                  {messageError}
                </p>
              )}

              <button type="submit" disabled={sending}>
                {sending
                  ? "Sending..."
                  : isInternal
                    ? "Add Internal Note"
                    : "Send Reply"}
              </button>
            </form>
          )}

          {ticket.status === "CLOSED" && (
            <p className="admin-detail-muted">
              This ticket is closed. Reopen it before sending a message.
            </p>
          )}
        </section>

        <section className="admin-detail-card">
          <h2>Status History</h2>

          {history.length === 0 ? (
            <p className="admin-detail-muted">
              No status history available.
            </p>
          ) : (
            <div className="admin-history-list">
              {history.map((item, index) => (
                <div
                  className="admin-history-item"
                  key={item.id || index}
                >
                  <strong>
                    {item.previous_status || "Created"} →{" "}
                    {item.new_status}
                  </strong>

                  <span>
                    Changed by: {item.changed_by_username || "System"}
                  </span>

                  <small>{formatDate(item.changed_at)}</small>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}

export default AdminTicketDetails;
