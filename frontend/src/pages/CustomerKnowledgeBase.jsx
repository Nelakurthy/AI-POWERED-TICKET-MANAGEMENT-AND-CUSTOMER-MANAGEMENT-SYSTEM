

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./CustomerKnowledgeBase.css";

function CustomerKnowledgeBase() {
  const navigate = useNavigate();

  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categories = [
    { value: "ALL", label: "All Categories" },
    { value: "TECH", label: "Technical" },
    { value: "BILL", label: "Billing" },
    { value: "ACC", label: "Accounts" },
    { value: "GEN", label: "General" },
  ];

  const fetchArticles = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/knowledge-base/");

      const data = response.data;
      const articleList = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      setArticles(articleList);
    } catch (err) {
      console.error("Knowledge Base Error:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load Knowledge Base articles. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const filteredArticles = articles.filter((article) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      article.title?.toLowerCase().includes(searchText) ||
      article.content?.toLowerCase().includes(searchText);

    const matchesCategory =
      category === "ALL" || article.category === category;

    return matchesSearch && matchesCategory;
  });

  const getCategoryLabel = (value) => {
    const found = categories.find((item) => item.value === value);
    return found ? found.label : value;
  };

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("admin_access");
    localStorage.removeItem("customer_access");
    localStorage.removeItem("agent_access");

    navigate("/login");
  };

  return (
    <div className="customer-knowledge-page">
      <header className="customer-knowledge-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Customer Support Portal</p>
        </div>

        <div className="customer-knowledge-header-actions">
          <button
            className="customer-knowledge-dashboard-btn"
            onClick={() => navigate("/customer")}
          >
            Back to Dashboard
          </button>

          <button
            className="customer-knowledge-logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="customer-knowledge-container">
        <section className="customer-knowledge-heading">
          <h2>Knowledge Base</h2>
          <p>
            Find helpful articles, troubleshooting guides, and answers
            to common questions.
          </p>
        </section>

        <section className="customer-knowledge-list-section">
          <div className="customer-knowledge-list-heading">
            <div>
              <h3>Helpful Articles</h3>
              <p>
                {filteredArticles.length} article
                {filteredArticles.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <button
              className="customer-knowledge-refresh-btn"
              onClick={fetchArticles}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          <div className="customer-knowledge-filters">
            <input
              type="text"
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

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
          </div>

          {loading ? (
            <div className="customer-knowledge-message">
              Loading Knowledge Base articles...
            </div>
          ) : error ? (
            <div className="customer-knowledge-error">
              {error}
              <button onClick={fetchArticles}>Try Again</button>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="customer-knowledge-message">
              No articles found. Try changing your search or category.
            </div>
          ) : (
            <div className="customer-knowledge-grid">
              {filteredArticles.map((article) => (
                <article
                  className="customer-knowledge-card"
                  key={article.id}
                >
                  <div className="customer-knowledge-card-top">
                    <span className="customer-knowledge-category">
                      {getCategoryLabel(article.category)}
                    </span>

                    <span className="customer-knowledge-published">
                      Published
                    </span>
                  </div>

                  <h3>{article.title}</h3>

                  <p className="customer-knowledge-content">
                    {article.content}
                  </p>

                  <div className="customer-knowledge-meta">
                    {article.created_at && (
                      <span>
                        Published on:{" "}
                        {new Date(article.created_at).toLocaleDateString()}
                      </span>
                    )}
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

export default CustomerKnowledgeBase;
