
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./CustomerSLA.css";

function getList(data) {
  if (Array.isArray(data)) return data;
  return data?.results || [];
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "—";
}

function CustomerSLA() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRecords = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/sla/tickets/");
      setRecords(getList(response.data));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load your ticket SLA information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  return (
    <div className="customer-sla-page">
      <header className="customer-sla-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Customer Support Portal</p>
        </div>
        <div className="customer-sla-actions">
          <button onClick={() => navigate("/customer")}>Dashboard</button>
          <button onClick={loadRecords} disabled={loading}>Refresh</button>
        </div>
      </header>

      <main className="customer-sla-content">
        <h2>My Ticket SLA</h2>
        <p className="customer-sla-subtitle">
          View response and resolution targets for your support tickets.
        </p>

        {loading && <p className="customer-sla-message">Loading your SLA records...</p>}
        {error && <p className="customer-sla-error">{error}</p>}

        {!loading && !error && records.length === 0 && (
          <p className="customer-sla-message">No SLA records are available for your tickets yet.</p>
        )}

        {!loading && !error && records.length > 0 && (
          <section className="customer-sla-section">
            <h3>My SLA Records ({records.length})</h3>
            <div className="customer-sla-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Priority</th>
                    <th>First Response Due</th>
                    <th>Resolution Due</th>
                    <th>First Response</th>
                    <th>Resolved At</th>
                    <th>SLA Breaches</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((item) => (
                    <tr key={item.id}>
                      <td>{item.ticket_number || item.ticket}</td>
                      <td>{item.priority}</td>
                      <td>{formatDate(item.first_response_due_at)}</td>
                      <td>{formatDate(item.resolution_due_at)}</td>
                      <td>{formatDate(item.first_response_at)}</td>
                      <td>{formatDate(item.resolved_at)}</td>
                      <td>
                        {item.first_response_breached && <span className="customer-sla-breach">Response</span>}
                        {item.resolution_breached && <span className="customer-sla-breach">Resolution</span>}
                        {!item.first_response_breached && !item.resolution_breached && "None"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default CustomerSLA;
