
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AgentNotifications.css";

function getList(data) {
  if (Array.isArray(data)) return data;
  return data?.results || [];
}

function AgentNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const loadNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/notifications/");
      setNotifications(getList(response.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const readCount = notifications.length - unreadCount;

  const filteredNotifications = useMemo(() => {
    if (filter === "UNREAD") {
      return notifications.filter((n) => !n.is_read);
    }
    if (filter === "READ") {
      return notifications.filter((n) => n.is_read);
    }
    return notifications;
  }, [notifications, filter]);

  const markAsRead = async (id) => {
    setUpdatingId(id);
    try {
      await api.patch(`/notifications/${id}/read/`);
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, is_read: true } : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to mark notification as read."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="agent-notifications-page">
      <header className="agent-notifications-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Agent Workspace</p>
        </div>
        <div className="agent-notifications-actions">
          <button onClick={() => navigate("/agent")}>Dashboard</button>
          <button onClick={loadNotifications} disabled={loading}>Refresh</button>
        </div>
      </header>

      <main className="agent-notifications-content">
        <h2>Notifications</h2>
        <p className="agent-notifications-subtitle">
          Review updates and alerts for your agent account.
        </p>

        <section className="agent-notification-stats">
          <div><span>Total Notifications</span><strong>{notifications.length}</strong></div>
          <div><span>Unread Notifications</span><strong>{unreadCount}</strong></div>
          <div><span>Read Notifications</span><strong>{readCount}</strong></div>
        </section>

        <div className="agent-notification-filters">
          {["ALL", "UNREAD", "READ"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item === "ALL" ? `All (${notifications.length})` :
                item === "UNREAD" ? `Unread (${unreadCount})` :
                `Read (${readCount})`}
            </button>
          ))}
        </div>

        {loading && <p className="agent-notification-message">Loading notifications...</p>}
        {error && <p className="agent-notification-error">{error}</p>}

        {!loading && !error && filteredNotifications.length === 0 && (
          <p className="agent-notification-message">No notifications found.</p>
        )}

        {!loading && !error && filteredNotifications.map((item) => (
          <article className="agent-notification-card" key={item.id}>
            <div className="agent-notification-card-top">
              <strong>{(item.notification_type || "Notification").replaceAll("_", " ")}</strong>
              <span className={item.is_read ? "read" : "unread"}>
                {item.is_read ? "Read" : "Unread"}
              </span>
            </div>
            <p>{item.message}</p>
            <small>
              {item.ticket_number ? `Ticket: ${item.ticket_number} · ` : ""}
              {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
            </small>
            {!item.is_read && (
              <button
                onClick={() => markAsRead(item.id)}
                disabled={updatingId === item.id}
              >
                {updatingId === item.id ? "Updating..." : "Mark as Read"}
              </button>
            )}
          </article>
        ))}
      </main>
    </div>
  );
}

export default AgentNotifications;
