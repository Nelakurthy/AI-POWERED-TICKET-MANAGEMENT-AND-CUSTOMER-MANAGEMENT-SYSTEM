
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminFAQs.css";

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

function AdminFAQs() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [faqs, setFaqs] = useState([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("GEN");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    question: "",
    answer: "",
    category: "GEN",
    is_published: false,
  });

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

  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.post("/faqs/create/", {
        question: question.trim(),
        answer: answer.trim(),
        category,
        is_published: false,
      });

      setQuestion("");
      setAnswer("");
      setCategory("GEN");
      setSuccess("FAQ created successfully.");
      await fetchFAQs();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (faq) => {
    setEditingId(faq.id);
    setEditForm({
      question: faq.question || "",
      answer: faq.answer || "",
      category: faq.category || "GEN",
      is_published: faq.is_published,
    });
    setError("");
    setSuccess("");
  };

  const handleUpdate = async (id) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.patch(`/faqs/${id}/update/`, {
        question: editForm.question.trim(),
        answer: editForm.answer.trim(),
        category: editForm.category,
        is_published: editForm.is_published,
      });

      setEditingId(null);
      setSuccess("FAQ updated successfully.");
      await fetchFAQs();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this FAQ?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await api.delete(`/faqs/${id}/delete/`);

      setSuccess("FAQ deleted successfully.");
      await fetchFAQs();
    } catch (err) {
      setError(getError(err));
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
    const matchesSearch =
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      (faq.answer || "").toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "ALL" ||
      (filter === "PUBLISHED" && faq.is_published) ||
      (filter === "UNPUBLISHED" && !faq.is_published);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="admin-faq-page">
      <header className="faq-header">
        <div>
          <h2>SmartDesk AI</h2>
          <p>Administration Portal</p>
        </div>

        <div className="faq-header-actions">
          <span>{user?.username}</span>
          <button onClick={() => navigate("/admin")}>
            Dashboard
          </button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="faq-main">
        <div className="faq-page-heading">
          <div>
            <h1>FAQ Management</h1>
            <p>Create, review, answer and publish FAQs.</p>
          </div>
        </div>

        {error && <div className="faq-error">{error}</div>}
        {success && <div className="faq-success">{success}</div>}

        <section className="faq-panel">
          <h2>Create FAQ</h2>

          <form onSubmit={handleCreate}>
            <label>Question</label>
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={255}
              placeholder="Enter the FAQ question"
              required
            />

            <label>Answer</label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Enter an answer (optional)"
              rows={4}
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
              {saving ? "Creating..." : "Create FAQ"}
            </button>
          </form>
        </section>

        <section className="faq-panel">
          <h2>All FAQs ({faqs.length})</h2>

          <div className="faq-toolbar">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions or answers..."
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="ALL">All FAQs</option>
              <option value="PUBLISHED">Published</option>
              <option value="UNPUBLISHED">Unpublished</option>
            </select>

            <button type="button" onClick={fetchFAQs}>
              Refresh
            </button>
          </div>

          {loading && <p>Loading FAQs...</p>}

          {!loading && filteredFAQs.length === 0 && (
            <p>No FAQs found.</p>
          )}

          <div className="faq-list">
            {filteredFAQs.map((faq) => (
              <article className="faq-item" key={faq.id}>
                {editingId === faq.id ? (
                  <div className="faq-edit-form">
                    <label>Question</label>
                    <input
                      value={editForm.question}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          question: e.target.value,
                        })
                      }
                    />

                    <label>Answer</label>
                    <textarea
                      rows={4}
                      value={editForm.answer}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          answer: e.target.value,
                        })
                      }
                    />

                    <label>Category</label>
                    <select
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          category: e.target.value,
                        })
                      }
                    >
                      {categories.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>

                    <label className="faq-checkbox">
                      <input
                        type="checkbox"
                        checked={editForm.is_published}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            is_published: e.target.checked,
                          })
                        }
                      />
                      Published
                    </label>

                    <div className="faq-actions">
                      <button
                        disabled={saving}
                        onClick={() => handleUpdate(faq.id)}
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </button>

                      <button
                        type="button"
                        className="faq-secondary"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="faq-item-top">
                      <span className="faq-category">
                        {categories.find(
                          (item) => item.value === faq.category
                        )?.label || faq.category}
                      </span>

                      <span
                        className={
                          faq.is_published
                            ? "faq-status published"
                            : "faq-status unpublished"
                        }
                      >
                        {faq.is_published ? "Published" : "Unpublished"}
                      </span>
                    </div>

                    <h3>{faq.question}</h3>
                    <p>{faq.answer || "No answer provided yet."}</p>

                    <small>
                      Submitted by: {faq.created_by_username || "Unknown"}
                    </small>

                    <div className="faq-actions">
                      <button onClick={() => startEditing(faq)}>
                        Edit / Answer
                      </button>

                      <button
                        className="faq-danger"
                        onClick={() => handleDelete(faq.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminFAQs;
