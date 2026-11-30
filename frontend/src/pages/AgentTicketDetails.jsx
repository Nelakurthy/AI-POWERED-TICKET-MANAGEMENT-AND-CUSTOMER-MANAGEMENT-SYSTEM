
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import "./AgentTicketDetails.css";

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.messages)) return data.messages;
  if (Array.isArray(data?.history)) return data.history;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getErrorMessage(err, fallback) {
  const data = err?.response?.data;

  if (typeof data?.detail === "string") return data.detail;
  if (typeof data?.error === "string") return data.error;

  if (data && typeof data === "object") {
    const firstError = Object.values(data).flat()[0];
    if (typeof firstError === "string") return firstError;
  }

  return fallback;
}

function AgentTicketDetails() {
  const { ticketNumber } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  const [message, setMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [newStatus, setNewStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchTicketData = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);

      setError("");

      const ticketResponse = await api.get(
        `/tickets/detail/${ticketNumber}/`
      );

      const ticketData =
        ticketResponse.data?.ticket || ticketResponse.data;

      setTicket(ticketData);
      setNewStatus(ticketData.status || "");

      const [messagesResult, historyResult] =
        await Promise.allSettled([
          api.get(`/tickets/${ticketNumber}/messages/`),
          api.get(`/tickets/${ticketNumber}/status-history/`),
        ]);

      if (messagesResult.status === "fulfilled") {
        setMessages(getList(messagesResult.value.data));
      } else {
        setMessages([]);
        setError(
          getErrorMessage(
            messagesResult.reason,
            "Unable to load ticket messages."
          )
        );
      }

      if (historyResult.status === "fulfilled") {
        setHistory(getList(historyResult.value.data));
      } else {
        setHistory([]);
        setError((previous) =>
          previous
            ? `${previous} Status history could not be loaded.`
            : "Unable to load ticket status history."
        );
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load ticket details.")
      );
    } finally {
      setLoading(false);
    }
  }, [ticketNumber]);

  useEffect(() => {
    fetchTicketData(true);
  }, [fetchTicketData]);

  const getAvailableStatuses = () => {
    if (ticket?.status === "OPEN") {
      return ["OPEN", "IN_PROGRESS"];
    }

    if (ticket?.status === "ASSIGNED") {
      return ["ASSIGNED", "IN_PROGRESS"];
    }

    if (ticket?.status === "IN_PROGRESS") {
      return ["IN_PROGRESS", "RESOLVED"];
    }

    return [ticket?.status].filter(Boolean);
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();

    if (!newStatus || newStatus === ticket?.status) return;

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      await api.patch(
        `/tickets/agent/${ticketNumber}/update/`,
        { status: newStatus }
      );

      setSuccess("Ticket status updated successfully.");
      await fetchTicketData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update ticket status.")
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim()) {
      setError("Please enter a message.");
      return;
    }

    try {
      setSending(true);
      setError("");
      setSuccess("");

      const wasInternal = isInternal;

      await api.post(`/tickets/${ticketNumber}/messages/`, {
        message: message.trim(),
        is_internal: wasInternal,
      });

      setMessage("");
      setIsInternal(false);

      setSuccess(
        wasInternal
          ? "Internal note added successfully."
          : "Reply sent successfully."
      );

      await fetchTicketData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to send message.")
      );
    } finally {
      setSending(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString();
  };

  if (loading) {
    return (
      <div className="agent-detail-loading">
        Loading ticket details...
      </div>
    );
  }

  if (error && !ticket) {
    return (
      <div className="agent-detail-error">
        <p>{error}</p>
        <button onClick={() => fetchTicketData(true)}>
          Retry
        </button>
        <button onClick={() => navigate("/agent")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!ticket) {
    return <p>Ticket not found.</p>;
  }

  const availableStatuses = getAvailableStatuses();

  return (
    <div className="agent-detail-page">
      <header className="agent-detail-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Agent Workspace</p>
        </div>

        <Link to="/agent" className="agent-back-link">
          Back to Dashboard
        </Link>
      </header>

      <main className="agent-detail-container">
        <div className="agent-detail-top">
          <div>
            <p className="agent-breadcrumb">
              <Link to="/agent">Agent Dashboard</Link>
              {" / "}Ticket Details
            </p>

            <h2>{ticket.ticket_number}</h2>
            <h3>{ticket.subject}</h3>
          </div>

          <span
            className={`agent-detail-status ${ticket.status?.toLowerCase()}`}
          >
            {ticket.status?.replaceAll("_", " ")}
          </span>
        </div>

        {error && (
          <div className="agent-alert error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="agent-alert success" role="status">
            {success}
          </div>
        )}

        <section className="agent-detail-card">
          <h3>Ticket Information</h3>

          <div className="agent-info-grid">
            <div>
              <span>Customer</span>
              <strong>{ticket.customer_username || "—"}</strong>
            </div>

            <div>
              <span>Customer Email</span>
              <strong>{ticket.customer_email || "—"}</strong>
            </div>

            <div>
              <span>Category</span>
              <strong>{ticket.category || "—"}</strong>
            </div>

            <div>
              <span>Priority</span>
              <strong>{ticket.priority || "—"}</strong>
            </div>

            <div>
              <span>Created</span>
              <strong>{formatDate(ticket.created_at)}</strong>
            </div>

            <div>
              <span>Last Updated</span>
              <strong>{formatDate(ticket.updated_at)}</strong>
            </div>
          </div>

          <div className="agent-description">
            <h4>Description</h4>
            <p>{ticket.description || "No description available."}</p>
          </div>
        </section>

        <section className="agent-detail-card">
          <h3>Update Ticket Status</h3>

          <form
            className="agent-status-form"
            onSubmit={handleStatusUpdate}
          >
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              disabled={updating || availableStatuses.length <= 1}
            >
              {availableStatuses.map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={
                updating ||
                newStatus === ticket.status ||
                availableStatuses.length <= 1
              }
            >
              {updating ? "Updating..." : "Update Status"}
            </button>
          </form>

          {ticket.status === "OPEN" && (
            <p className="agent-help-text">
              This ticket is open. Change its status to In Progress
              when you start investigating the issue.
            </p>
          )}

          {ticket.status === "ASSIGNED" && (
            <p className="agent-help-text">
              Start working on this ticket by changing its status
              to In Progress.
            </p>
          )}

          {ticket.status === "IN_PROGRESS" && (
            <p className="agent-help-text">
              When the issue is resolved, change its status to Resolved.
            </p>
          )}

          {ticket.status === "RESOLVED" && (
            <p className="agent-help-text">
              This ticket has been resolved.
            </p>
          )}

          {ticket.status === "CLOSED" && (
            <p className="agent-help-text">
              This ticket is closed. No further status updates are available.
            </p>
          )}
        </section>

        <section className="agent-detail-card">
          <h3>Conversation</h3>

          <div className="agent-message-list">
            {messages.length === 0 ? (
              <p className="agent-empty">No messages yet.</p>
            ) : (
              messages.map((item) => (
                <div
                  key={item.id}
                  className={`agent-message-item ${
                    item.is_internal ? "internal" : ""
                  }`}
                >
                  <div className="agent-message-heading">
                    <strong>
                      {item.sender_username || "User"}
                    </strong>
                    <span>{formatDate(item.created_at)}</span>
                  </div>

                  {item.is_internal && (
                    <span className="agent-internal-label">
                      INTERNAL NOTE
                    </span>
                  )}

                  <p>{item.message}</p>
                </div>
              ))
            )}
          </div>

          {ticket.status !== "CLOSED" && (
            <form
              className="agent-reply-form"
              onSubmit={handleSendMessage}
            >
              <h4>Send Reply or Internal Note</h4>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your reply or internal note..."
                rows="4"
                required
              />

              <label className="agent-internal-checkbox">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                />
                Add as internal note (not visible to customer)
              </label>

              <button type="submit" disabled={sending}>
                {sending
                  ? "Sending..."
                  : isInternal
                    ? "Add Internal Note"
                    : "Send Reply"}
              </button>
            </form>
          )}
        </section>

        <section className="agent-detail-card">
          <h3>Status History</h3>

          {history.length === 0 ? (
            <p className="agent-empty">
              No status history available.
            </p>
          ) : (
            <div className="agent-history-list">
              {history.map((item) => (
                <div
                  className="agent-history-item"
                  key={item.id}
                >
                  <div>
                    <strong>
                      {item.previous_status || "CREATED"}
                      {" → "}
                      {item.new_status}
                    </strong>

                    <p>{item.changed_by_username || "System"}</p>
                  </div>

                  <span>{formatDate(item.changed_at)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AgentTicketDetails;
