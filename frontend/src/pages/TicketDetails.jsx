
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import "./TicketDetails.css";

function TicketDetails() {
  const { ticketNumber } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  const [newMessage, setNewMessage] = useState("");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(true);
  const [messageLoading, setMessageLoading] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [closeLoading, setCloseLoading] = useState(false);

  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [closeError, setCloseError] = useState("");
  const [success, setSuccess] = useState("");

  const getList = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.messages)) return data.messages;
    if (Array.isArray(data?.history)) return data.history;
    return [];
  };

  const fetchTicketData = async () => {
    try {
      setError("");

      const [ticketResponse, messageResponse, historyResponse] =
        await Promise.all([
          api.get(`/tickets/detail/${ticketNumber}/`),
          api.get(`/tickets/${ticketNumber}/messages/`),
          api.get(`/tickets/${ticketNumber}/status-history/`),
        ]);

      setTicket(ticketResponse.data.ticket || ticketResponse.data);
      setMessages(getList(messageResponse.data));
      setHistory(getList(historyResponse.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load ticket details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketData();
  }, [ticketNumber]);

  const handleSendMessage = async (event) => {
    event.preventDefault();

    if (!newMessage.trim()) {
      setMessageError("Please enter a message.");
      return;
    }

    setMessageLoading(true);
    setMessageError("");
    setSuccess("");

    try {
      await api.post(
        `/tickets/${ticketNumber}/messages/`,
        {
          message: newMessage.trim(),
          is_internal: false,
        }
      );

      setNewMessage("");
      setSuccess("Message sent successfully.");

      const response = await api.get(
        `/tickets/${ticketNumber}/messages/`
      );

      setMessages(getList(response.data));
    } catch (err) {
      setMessageError(
        err.response?.data?.detail ||
        "Unable to send message."
      );
    } finally {
      setMessageLoading(false);
    }
  };

  const handleFeedback = async (event) => {
    event.preventDefault();

    setFeedbackLoading(true);
    setFeedbackError("");
    setSuccess("");

    try {
      await api.post(
        `/tickets/${ticketNumber}/feedback/`,
        {
          rating: Number(rating),
          comment: comment.trim(),
        }
      );

      setSuccess("Thank you! Your feedback was submitted.");
      setComment("");
    } catch (err) {
      const data = err.response?.data;

      setFeedbackError(
        data?.detail ||
        (data && typeof data === "object"
          ? Object.entries(data)
              .map(([key, value]) =>
                `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
              )
              .join(" | ")
          : "Unable to submit feedback.")
      );
    } finally {
      setFeedbackLoading(false);
    }
  };

  // Customer closes a resolved ticket
  const handleCloseTicket = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to close this ticket?"
    );

    if (!confirmed) return;

    setCloseLoading(true);
    setCloseError("");
    setSuccess("");

    try {
      await api.post(`/tickets/${ticketNumber}/close/`);

      setSuccess("Ticket closed successfully.");

      await fetchTicketData();
    } catch (err) {
      setCloseError(
        err.response?.data?.detail ||
        "Unable to close this ticket."
      );
    } finally {
      setCloseLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="ticket-details-loading">
        Loading ticket details...
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="ticket-details-page">
        <p className="details-error">
          {error || "Ticket not found."}
        </p>

        <button onClick={() => navigate("/customer/my-tickets")}>
          Back to My Tickets
        </button>
      </div>
    );
  }

  return (
    <div className="ticket-details-page">

      <header className="details-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Customer Support Portal</p>
        </div>

        <button onClick={() => navigate("/customer/my-tickets")}>
          Back to My Tickets
        </button>
      </header>

      <main className="details-content">

        <button
          className="details-back-link"
          onClick={() => navigate("/customer/my-tickets")}
        >
          ← My Tickets
        </button>

        <section className="details-card">
          <div className="details-title-row">
            <div>
              <h1>{ticket.ticket_number}</h1>
              <p>{ticket.subject}</p>
            </div>

            <span className={`details-status ${ticket.status?.toLowerCase()}`}>
              {ticket.status?.replace("_", " ")}
            </span>
          </div>

          <div className="details-grid">
            <div>
              <span>Category</span>
              <strong>{ticket.category}</strong>
            </div>

            <div>
              <span>Priority</span>
              <strong>{ticket.priority}</strong>
            </div>

            <div>
              <span>Assigned Agent</span>
              <strong>
                {ticket.assigned_agent_username || "Not assigned"}
              </strong>
            </div>

            <div>
              <span>Created</span>
              <strong>
                {ticket.created_at
                  ? new Date(ticket.created_at).toLocaleString()
                  : "Not available"}
              </strong>
            </div>
          </div>

          <div className="ticket-description">
            <h3>Description</h3>
            <p>{ticket.description}</p>
          </div>

          {ticket.status === "RESOLVED" && (
            <div className="close-ticket-section">
              <h3>Issue Resolved?</h3>
              <p>
                If your issue has been resolved successfully,
                you can close this ticket.
              </p>

              {closeError && (
                <p className="details-error">{closeError}</p>
              )}

              <button
                type="button"
                onClick={handleCloseTicket}
                disabled={closeLoading}
              >
                {closeLoading ? "Closing Ticket..." : "Close Ticket"}
              </button>
            </div>
          )}
        </section>

        {success && (
          <div className="details-success">{success}</div>
        )}

        <section className="details-card">
          <h2>Conversation</h2>

          {messages.length === 0 && (
            <p className="details-muted">No messages yet.</p>
          )}

          <div className="message-list">
            {messages.map((item) => (
              <div className="message-item" key={item.id}>
                <div className="message-heading">
                  <strong>{item.sender_username || "User"}</strong>
                  <span>
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString()
                      : ""}
                  </span>
                </div>

                <p>{item.message}</p>
              </div>
            ))}
          </div>

          {ticket.status !== "CLOSED" && (
            <form onSubmit={handleSendMessage} className="message-form">
              <label htmlFor="newMessage">Send a message</label>

              <textarea
                id="newMessage"
                value={newMessage}
                onChange={(event) => setNewMessage(event.target.value)}
                placeholder="Type your message..."
                rows="4"
              />

              {messageError && (
                <p className="details-error">{messageError}</p>
              )}

              <button type="submit" disabled={messageLoading}>
                {messageLoading ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </section>

        <section className="details-card">
          <h2>Status History</h2>

          {history.length === 0 && (
            <p className="details-muted">
              No status history available.
            </p>
          )}

          <div className="history-list">
            {history.map((item, index) => (
              <div className="history-item" key={item.id || index}>
                <strong>
                  {item.previous_status || "Created"} → {item.new_status}
                </strong>

                <span>
                  {item.changed_by_username || "System"}
                </span>

                <small>
                  {item.changed_at
                    ? new Date(item.changed_at).toLocaleString()
                    : ""}
                </small>
              </div>
            ))}
          </div>
        </section>

        {ticket.status === "RESOLVED" && (
          <section className="details-card">
            <h2>Rate Your Support Experience</h2>

            <form onSubmit={handleFeedback} className="feedback-form">
              <label htmlFor="rating">Rating</label>

              <select
                id="rating"
                value={rating}
                onChange={(event) => setRating(event.target.value)}
              >
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Very Good</option>
                <option value="3">3 - Good</option>
                <option value="2">2 - Fair</option>
                <option value="1">1 - Poor</option>
              </select>

              <label htmlFor="feedbackComment">Comment</label>

              <textarea
                id="feedbackComment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share your feedback..."
                rows="4"
              />

              {feedbackError && (
                <p className="details-error">{feedbackError}</p>
              )}

              <button type="submit" disabled={feedbackLoading}>
                {feedbackLoading ? "Submitting..." : "Submit Feedback"}
              </button>
            </form>
          </section>
        )}

      </main>
    </div>
  );
}

export default TicketDetails;
