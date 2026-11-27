
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./CreateTicket.css";

function CreateTicket() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    category: "TECH",
    priority: "MEDIUM",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post(
        "/tickets/create/",
        formData
      );

      setSuccess(
        `Ticket created successfully! Ticket Number: ${
          response.data.ticket_number || response.data.ticket?.ticket_number || ""
        }`
      );

      setTimeout(() => {
        navigate("/customer");
      }, 1500);
    } catch (err) {
      const data = err.response?.data;

      if (typeof data === "object" && data !== null) {
        setError(
          Object.entries(data)
            .map(([field, messages]) =>
              `${field}: ${
                Array.isArray(messages)
                  ? messages.join(", ")
                  : messages
              }`
            )
            .join(" | ")
        );
      } else {
        setError("Unable to create ticket. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-ticket-page">
      <div className="create-ticket-card">

        <button
          className="back-button"
          type="button"
          onClick={() => navigate("/customer")}
        >
          ← Back to Dashboard
        </button>

        <h1>Create Support Ticket</h1>
        <p>Describe your issue and our support team will help you.</p>

        {error && <div className="ticket-error">{error}</div>}
        {success && <div className="ticket-success">{success}</div>}

        <form onSubmit={handleSubmit}>

          <label htmlFor="subject">Subject</label>
          <input
            id="subject"
            type="text"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            placeholder="Enter ticket subject"
            required
          />

          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Explain your issue in detail"
            rows="5"
            required
          />

          <label htmlFor="category">Category</label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange}
          >
            <option value="TECH">Technical</option>
            <option value="BILL">Billing</option>
            <option value="ACC">Accounts</option>
            <option value="GEN">General</option>
          </select>

          <label htmlFor="priority">Priority</label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleChange}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>

          <button
            type="submit"
            className="submit-ticket-button"
            disabled={loading}
          >
            {loading ? "Creating Ticket..." : "Submit Ticket"}
          </button>

        </form>
      </div>
    </div>
  );
}

export default CreateTicket;
