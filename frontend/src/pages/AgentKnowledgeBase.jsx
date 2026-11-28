
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AgentKnowledgeBase.css";

function AgentKnowledgeBase() {
  const navigate = useNavigate();

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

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

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      article.title?.toLowerCase().includes(search.toLowerCase()) ||
      article.content?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      !categoryFilter || article.category === categoryFilter;

    return matchesSearch && matchesCategory;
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
    <div className="agent-knowledge-page">
      <header className="agent-knowledge-header">
        <div>
          <h1>SmartDesk AI</h1>
          <p>Agent Knowledge Base</p>
        </div>

        <div className="agent-knowledge-header-actions">
          <button
            className="agent-knowledge-dashboard-btn"
            onClick={() => navigate("/agent")}
          >
            Dashboard
          </button>

          <button
            className="agent-knowledge-logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="agent-knowledge-container">
        <section className="agent-knowledge-heading">
          <h2>Knowledge Base</h2>
          <p>
            Browse helpful articles to resolve customer support issues.
          </p>
        </section>

        {error && (
          <div className="agent-knowledge-error">
            {error}
            <button onClick={fetchArticles}>Retry</button>
          </div>
        )}

        <section className="agent-knowledge-list-section">
          <div className="agent-knowledge-list-heading">
            <div>
              <h3>Published Articles</h3>
              <p>
                Total Articles: {articles.length}
              </p>
            </div>

            <button
              className="agent-knowledge-refresh-btn"
              onClick={fetchArticles}
            >
              Refresh
            </button>
          </div>

          <div className="agent-knowledge-filters">
            <input
              type="text"
              placeholder="Search articles by title or content..."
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
          </div>

          {loading ? (
            <p className="agent-knowledge-message">
              Loading knowledge articles...
            </p>
          ) : error ? null : filteredArticles.length === 0 ? (
            <p className="agent-knowledge-message">
              No published articles found.
            </p>
          ) : (
            <div className="agent-knowledge-grid">
              {filteredArticles.map((article) => (
                <article
                  className="agent-knowledge-card"
                  key={article.id}
                >
                  <div className="agent-knowledge-card-top">
                    <span className="agent-knowledge-category">
                      {getCategoryLabel(article.category)}
                    </span>

                    <span className="agent-knowledge-published">
                      Published
                    </span>
                  </div>

                  <h4>{article.title}</h4>

                  <p className="agent-knowledge-content">
                    {article.content}
                  </p>

                  <div className="agent-knowledge-meta">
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
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AgentKnowledgeBase;
