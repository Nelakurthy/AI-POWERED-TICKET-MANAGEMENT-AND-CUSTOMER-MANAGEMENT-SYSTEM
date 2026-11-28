
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AgentSLA.css";

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "—";
}

function AgentSLA() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [slaResponse, escalationResponse] = await Promise.all([
        api.get("/sla/tickets/"),
        api.get("/sla/escalations/"),
      ]);

      setRecords(getList(slaResponse.data));
      setEscalations(getList(escalationResponse.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load your SLA information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const responseCompleted = records.filter(
    (item) => item.first_response_at
  ).length;

  const resolutionCompleted = records.filter(
    (item) => item.resolved_at
  ).length;

  const responseBreaches = records.filter(
    (item) => item.first_response_breached
  ).length;

  const resolutionBreaches = records.filter(
    (item) => item.resolution_breached
  ).length;

  return (
    <div className="agent-sla-page">

      <header className="agent-sla-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Agent Workspace</p>
        </div>

        <div className="agent-sla-actions">
          <button onClick={() => navigate("/agent")}>
            Dashboard
          </button>

          <button onClick={loadData} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      <main className="agent-sla-content">

        <h2>SLA Management</h2>

        <p className="agent-sla-subtitle">
          Monitor response and resolution deadlines for your assigned tickets.
        </p>

        {!loading && !error && (
          <section className="agent-sla-stats">

            <div className="agent-sla-stat-card">
              <span>Total SLA Records</span>
              <strong>{records.length}</strong>
            </div>

            <div className="agent-sla-stat-card">
              <span>Responses Completed</span>
              <strong>{responseCompleted}</strong>
            </div>

            <div className="agent-sla-stat-card">
              <span>Resolutions Completed</span>
              <strong>{resolutionCompleted}</strong>
            </div>

            <div className="agent-sla-stat-card">
              <span>Response Breaches</span>
              <strong className="agent-sla-warning">
                {responseBreaches}
              </strong>
            </div>

            <div className="agent-sla-stat-card">
              <span>Resolution Breaches</span>
              <strong className="agent-sla-danger">
                {resolutionBreaches}
              </strong>
            </div>

            <div className="agent-sla-stat-card">
              <span>Total Escalations</span>
              <strong>{escalations.length}</strong>
            </div>

          </section>
        )}

        {loading && (
          <p className="agent-sla-message">
            Loading SLA records...
          </p>
        )}

        {error && (
          <div className="agent-sla-error">
            <p>{error}</p>
            <button onClick={loadData}>Try Again</button>
          </div>
        )}

        {!loading && !error && (
          <>

            {/* Assigned Ticket SLA Records */}
            <section className="agent-sla-section">

              <h3>
                Assigned Ticket SLA Records ({records.length})
              </h3>

              {records.length === 0 ? (
                <p className="agent-sla-message">
                  No SLA records found.
                </p>
              ) : (
                <div className="agent-sla-table-wrap">

                  <table>
                    <thead>
                      <tr>
                        <th>Ticket</th>
                        <th>Priority</th>
                        <th>First Response Due</th>
                        <th>Resolution Due</th>
                        <th>First Response</th>
                        <th>Resolved At</th>
                        <th>Response Status</th>
                        <th>Resolution Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {records.map((item) => (
                        <tr key={item.id}>

                          <td>{item.ticket_number || item.ticket}</td>

                          <td>
                            <span className={`agent-sla-priority ${item.priority?.toLowerCase()}`}>
                              {item.priority || "—"}
                            </span>
                          </td>

                          <td>{formatDate(item.first_response_due_at)}</td>

                          <td>{formatDate(item.resolution_due_at)}</td>

                          <td>{formatDate(item.first_response_at)}</td>

                          <td>{formatDate(item.resolved_at)}</td>

                          <td>
                            <span
                              className={
                                item.first_response_breached
                                  ? "agent-sla-status breached"
                                  : item.first_response_at
                                  ? "agent-sla-status completed"
                                  : "agent-sla-status pending"
                              }
                            >
                              {item.first_response_breached
                                ? "Breached"
                                : item.first_response_at
                                ? "Completed"
                                : "Pending"}
                            </span>
                          </td>

                          <td>
                            <span
                              className={
                                item.resolution_breached
                                  ? "agent-sla-status breached"
                                  : item.resolved_at
                                  ? "agent-sla-status completed"
                                  : "agent-sla-status pending"
                              }
                            >
                              {item.resolution_breached
                                ? "Breached"
                                : item.resolved_at
                                ? "Completed"
                                : "Pending"}
                            </span>
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>

                </div>
              )}

            </section>

            {/* Escalations */}
            <section className="agent-sla-section">

              <h3>
                SLA Escalations ({escalations.length})
              </h3>

              {escalations.length === 0 ? (
                <p className="agent-sla-message">
                  No escalations found.
                </p>
              ) : (
                <div className="agent-sla-table-wrap">

                  <table>
                    <thead>
                      <tr>
                        <th>Ticket</th>
                        <th>Breach Type</th>
                        <th>Description</th>
                        <th>Escalated At</th>
                      </tr>
                    </thead>

                    <tbody>
                      {escalations.map((item) => (
                        <tr key={item.id}>
                          <td>{item.ticket_number || "—"}</td>
                          <td>
                            <span className="agent-sla-status breached">
                              {item.breach_type?.replaceAll("_", " ") || "—"}
                            </span>
                          </td>
                          <td>{item.description || "—"}</td>
                          <td>{formatDate(item.escalated_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                </div>
              )}

            </section>

          </>
        )}

      </main>
    </div>
  );
}

export default AgentSLA;
