
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./CustomerFAQs.css";

const categories = [
  { value: "TECH", label: "Technical" },
  { value: "BILL", label: "Billing" },
  { value: "ACC", label: "Accounts" },
  { value: "GEN", label: "General" },
];

function getError(err) {
  const data = err.response?.data;

  if (typeof data === "string") return data;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) =>
        `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
      )
      .join(" | ");
  }

  return "Something went wrong. Please try again.";
}

function CustomerFAQs() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [faqs, setFaqs] = useState([]);
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("GEN");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchFAQs = async () => {
    try {
      setError("");
      const response = await api.get("/faqs/");
      const data = response.data;

      setFaqs(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFAQs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.post("/faqs/create/", {
        question: question.trim(),
        category,
      });

      setQuestion("");
      setCategory("GEN");
      setSuccess(
        "Your question was submitted successfully. An administrator will review it."
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const filteredFAQs = faqs.filter((faq) => {
    const text = `${faq.question} ${faq.answer || ""}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  return (
    <div className="customer-faq-page">
      <header className="customer-faq-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Customer Support Portal</p>
        </div>

        <div>
          <span>{user?.username}</span>
          <button onClick={() => navigate("/customer")}>
            Dashboard
          </button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="customer-faq-main">
        <section className="customer-faq-heading">
          <h1>Frequently Asked Questions</h1>
          <p>Find answers to common questions or submit your own question.</p>
        </section>

        {error && <div className="customer-faq-error">{error}</div>}
        {success && <div className="customer-faq-success">{success}</div>}

        <section className="customer-faq-panel">
          <h2>Search FAQs</h2>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions and answers..."
          />

          {loading && <p>Loading FAQs...</p>}

          {!loading && filteredFAQs.length === 0 && (
            <p>No published FAQs found.</p>
          )}

          <div className="customer-faq-list">
            {filteredFAQs.map((faq) => (
              <article key={faq.id}>
                <span>
                  {categories.find(
                    (item) => item.value === faq.category
                  )?.label || faq.category}
                </span>

                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="customer-faq-panel">
          <h2>Submit a Question</h2>
          <p>
            Can't find your answer? Submit your question and our
            support team will review it.
          </p>

          <form onSubmit={handleSubmit}>
            <label>Question</label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={255}
              rows={4}
              placeholder="Enter your question..."
              required
            />

            <label>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <button type="submit" disabled={saving}>
              {saving ? "Submitting..." : "Submit Question"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

export default CustomerFAQs;
