
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AdminKnowledgeBase.css";

function AdminKnowledgeBase() {
  const navigate = useNavigate();

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "TECH",
    is_published: false,
  });

  const categories = [
    { value: "TECH", label: "Technical" },
    { value: "BILL", label: "Billing" },
    { value: "ACC", label: "Accounts" },
    { value: "GEN", label: "General" },
  ];

  useEffect(() => {
    fetchArticles();
  }, []);

  const fetchArticles = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/knowledge-base/");

      const data = response.data;
      setArticles(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load knowledge base articles."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      category: "TECH",
      is_published: false,
    });

    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    try {
      if (editingId) {
        await api.patch(
          `/knowledge-base/${editingId}/update/`,
          formData
        );

        setSuccess("Article updated successfully.");
      } else {
        await api.post("/knowledge-base/create/", formData);

        setSuccess("Article created successfully.");
      }

      resetForm();
      fetchArticles();
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
        data?.title?.[0] ||
        data?.content?.[0] ||
        "Unable to save article. Please try again."
      );
    }
  };

  const handleEdit = (article) => {
    setEditingId(article.id);

    setFormData({
      title: article.title || "",
      content: article.content || "",
      category: article.category || "TECH",
      is_published: article.is_published || false,
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this article?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/knowledge-base/${id}/delete/`);

      setSuccess("Article deleted successfully.");

      if (editingId === id) {
        resetForm();
      }

      fetchArticles();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete article."
      );
    }
  };

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      article.title?.toLowerCase().includes(search.toLowerCase()) ||
      article.content?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      !categoryFilter || article.category === categoryFilter;

    const matchesStatus =
      !statusFilter ||
      String(article.is_published) === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getCategoryLabel = (value) => {
    return (
      categories.find((category) => category.value === value)?.label ||
      value
    );
  };

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    navigate("/login");
  };

  return (
    <div className="knowledge-page">
      <header className="knowledge-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Knowledge Base Management</p>
        </div>

        <div className="knowledge-header-actions">
          <button
            className="knowledge-dashboard-btn"
            onClick={() => navigate("/admin")}
          >
            Dashboard
          </button>

          <button
            className="knowledge-logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="knowledge-container">
        <div className="knowledge-heading">
          <h2>Knowledge Base</h2>
          <p>
            Create, manage, update, and publish knowledge articles.
          </p>
        </div>

        {error && (
          <div className="knowledge-alert error-alert">
            {error}
          </div>
        )}

        {success && (
          <div className="knowledge-alert success-alert">
            {success}
          </div>
        )}

        <section className="knowledge-form-card">
          <h3>
            {editingId ? "Edit Article" : "Create New Article"}
          </h3>

          <form onSubmit={handleSubmit}>
            <div className="knowledge-form-group">
              <label htmlFor="title">Article Title</label>
              <input
                id="title"
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter article title"
                required
              />
            </div>

            <div className="knowledge-form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                {categories.map((category) => (
                  <option
                    key={category.value}
                    value={category.value}
                  >
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="knowledge-form-group">
              <label htmlFor="content">Article Content</label>
              <textarea
                id="content"
                name="content"
                value={formData.content}
                onChange={handleChange}
                placeholder="Write the knowledge article here..."
                rows="7"
                required
              />
            </div>

            <label className="knowledge-publish-option">
              <input
                type="checkbox"
                name="is_published"
                checked={formData.is_published}
                onChange={handleChange}
              />
              Publish this article
            </label>

            <div className="knowledge-form-actions">
              <button
                type="submit"
                className="knowledge-save-btn"
              >
                {editingId ? "Save Changes" : "Create Article"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="knowledge-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="knowledge-list-section">
          <div className="knowledge-list-heading">
            <div>
              <h3>All Articles</h3>
              <p>
                Total Articles: {articles.length}
              </p>
            </div>

            <button
              className="knowledge-refresh-btn"
              onClick={fetchArticles}
            >
              Refresh
            </button>
          </div>

          <div className="knowledge-filters">
            <input
              type="text"
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option
                  key={category.value}
                  value={category.value}
                >
                  {category.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="true">Published</option>
              <option value="false">Unpublished</option>
            </select>
          </div>

          {loading ? (
            <p className="knowledge-message">
              Loading articles...
            </p>
          ) : filteredArticles.length === 0 ? (
            <p className="knowledge-message">
              No articles found.
            </p>
          ) : (
            <div className="knowledge-articles-grid">
              {filteredArticles.map((article) => (
                <article
                  className="knowledge-article-card"
                  key={article.id}
                >
                  <div className="knowledge-article-top">
                    <span className="knowledge-category">
                      {getCategoryLabel(article.category)}
                    </span>

                    <span
                      className={
                        article.is_published
                          ? "knowledge-status published"
                          : "knowledge-status unpublished"
                      }
                    >
                      {article.is_published
                        ? "Published"
                        : "Unpublished"}
                    </span>
                  </div>

                  <h4>{article.title}</h4>

                  <p className="knowledge-article-content">
                    {article.content}
                  </p>

                  <div className="knowledge-article-meta">
                    <span>
                      Created by: {article.created_by_username || "Admin"}
                    </span>

                    {article.created_at && (
                      <span>
                        {new Date(
                          article.created_at
                        ).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  <div className="knowledge-article-actions">
                    <button
                      className="knowledge-edit-btn"
                      onClick={() => handleEdit(article)}
                    >
                      Edit
                    </button>

                    <button
                      className="knowledge-delete-btn"
                      onClick={() => handleDelete(article.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminKnowledgeBase;
