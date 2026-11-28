
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminNotifications.css";

function AdminNotifications() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const getList = (data) =>
    Array.isArray(data) ? data : data?.results || [];

  const loadNotifications = async () => {
    try {
      setError("");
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

  const markAsRead = async (id) => {
    try {
      setUpdatingId(id);
      setError("");
      await api.patch(`/notifications/${id}/read/`);

      setNotifications((old) =>
        old.map((item) =>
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

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const visibleNotifications = notifications.filter((item) => {
    if (filter === "UNREAD") return !item.is_read;
    if (filter === "READ") return item.is_read;
    return true;
  });

  const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "—";

  if (loading) {
    return (
      <div className="admin-notifications-loading">
        Loading Notifications...
      </div>
    );
  }

  return (
    <div className="admin-notifications-page">
      <header className="admin-notifications-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Administration Portal</p>
        </div>
        <div className="admin-notifications-header-right">
          <span>{user?.username || "Administrator"}</span>
          <button onClick={() => navigate("/admin")}>Dashboard</button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="admin-notifications-content">
        <div className="admin-notifications-heading">
          <div>
            <h1>Notifications</h1>
            <p>Review updates and alerts for your administrator account.</p>
          </div>
          <button onClick={loadNotifications}>Refresh</button>
        </div>

        {error && <div className="admin-notifications-error">{error}</div>}

        <section className="admin-notifications-summary">
          <div>
            <span>Total Notifications</span>
            <strong>{notifications.length}</strong>
          </div>
          <div>
            <span>Unread Notifications</span>
            <strong>{unreadCount}</strong>
          </div>
          <div>
            <span>Read Notifications</span>
            <strong>{notifications.length - unreadCount}</strong>
          </div>
        </section>

        <div className="admin-notifications-filters">
          <button
            className={filter === "ALL" ? "selected" : ""}
            onClick={() => setFilter("ALL")}
          >
            All ({notifications.length})
          </button>
          <button
            className={filter === "UNREAD" ? "selected" : ""}
            onClick={() => setFilter("UNREAD")}
          >
            Unread ({unreadCount})
          </button>
          <button
            className={filter === "READ" ? "selected" : ""}
            onClick={() => setFilter("READ")}
          >
            Read ({notifications.length - unreadCount})
          </button>
        </div>

        <section className="admin-notifications-list">
          {visibleNotifications.length ? (
            visibleNotifications.map((item) => (
              <article
                className={`admin-notification-card ${item.is_read ? "read" : "unread"}`}
                key={item.id}
              >
                <div className="admin-notification-main">
                  <div className="admin-notification-title">
                    <h3>{String(item.notification_type || "Notification").replace(/_/g, " ")}</h3>
                    <span className={item.is_read ? "read-label" : "unread-label"}>
                      {item.is_read ? "Read" : "Unread"}
                    </span>
                  </div>

                  <p>{item.message}</p>

                  <div className="admin-notification-meta">
                    {item.ticket_number && (
                      <span>Ticket: {item.ticket_number}</span>
                    )}
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>

                {!item.is_read && (
                  <button
                    className="admin-notification-read-button"
                    onClick={() => markAsRead(item.id)}
                    disabled={updatingId === item.id}
                  >
                    {updatingId === item.id ? "Updating..." : "Mark as Read"}
                  </button>
                )}
              </article>
            ))
          ) : (
            <div className="admin-notifications-empty">
              <h3>No notifications found</h3>
              <p>
                {filter === "UNREAD"
                  ? "You have no unread notifications."
                  : filter === "READ"
                    ? "You have no read notifications."
                    : "Notifications will appear here when available."}
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminNotifications;
