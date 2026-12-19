import { useMemo, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const roleMenus = {
  ADMIN: [
    { label: "Dashboard", icon: "⌂", to: "/admin", end: true },
    { label: "Tickets", icon: "▤", to: "/admin/tickets" },
    { label: "FAQs", icon: "?", to: "/admin/faqs" },
    { label: "Knowledge Base", icon: "▣", to: "/admin/knowledge-base" },
    { label: "SLA Management", icon: "◷", to: "/admin/sla" },
    { label: "Analytics", icon: "▥", to: "/admin/analytics" },
    { label: "Notifications", icon: "♢", to: "/admin/notifications" },
    { label: "AI Assistant", icon: "✧", to: "/ai-assistant" },
  ],
  AGENT: [
    { label: "Dashboard", icon: "⌂", to: "/agent", end: true },
    { label: "Knowledge Base", icon: "▣", to: "/agent/knowledge-base" },
    { label: "SLA Management", icon: "◷", to: "/agent/sla" },
    { label: "Notifications", icon: "♢", to: "/agent/notifications" },
    { label: "AI Assistant", icon: "✧", to: "/ai-assistant" },
  ],
  CUSTOMER: [
    { label: "Dashboard", icon: "⌂", to: "/customer", end: true },
    { label: "Create Ticket", icon: "+", to: "/customer/create-ticket" },
    { label: "My Tickets", icon: "▤", to: "/customer/my-tickets" },
    { label: "FAQs", icon: "?", to: "/customer/faqs" },
    { label: "Knowledge Base", icon: "▣", to: "/customer/knowledge-base" },
    { label: "SLA", icon: "◷", to: "/customer/sla" },
    { label: "Notifications", icon: "♢", to: "/customer/notifications" },
    { label: "AI Assistant", icon: "✧", to: "/ai-assistant" },
  ],
};

function getPageTitle(pathname) {
  if (pathname === "/ai-assistant") return "AI Assistant";
  if (pathname === "/agent/my-tickets") return "My Assigned Tickets";
  if (pathname.includes("/tickets/") || pathname.includes("/my-tickets")) return "Ticket Workspace";
  if (pathname.includes("/create-ticket")) return "Create Ticket";
  if (pathname.includes("/knowledge-base")) return "Knowledge Base";
  if (pathname.includes("/faqs")) return "Frequently Asked Questions";
  if (pathname.includes("/sla")) return "SLA Management";
  if (pathname.includes("/analytics")) return "Analytics & Reports";
  if (pathname.includes("/notifications")) return "Notifications";
  if (pathname === "/admin") return "Admin Dashboard";
  if (pathname === "/agent") return "Agent Workspace";
  if (pathname === "/customer") return "Customer Dashboard";
  return "SmartDesk AI";
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const role = String(user?.role || "").toUpperCase();
  const menu = useMemo(() => roleMenus[role] || [], [role]);
  const title = getPageTitle(location.pathname);
  const initial = (user?.username || user?.email || role || "U").charAt(0).toUpperCase();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  };

  const isActive = (item) => {
    if (item.end) return location.pathname === item.to;
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  return (
    <div className={`sd-app-shell ${role.toLowerCase()} ${mobileMenuOpen ? "sd-menu-open" : ""}`}>
      <button className="sd-mobile-menu-backdrop" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />
      <aside className="sd-sidebar">
        <div className="sd-brand">
          <span className="sd-brand-mark">S</span>
          <span className="sd-brand-copy"><strong>SmartDesk</strong><small>AI SUPPORT PLATFORM</small></span>
        </div>

        <div className="sd-sidebar-caption">WORKSPACE</div>
        <nav className="sd-navigation" aria-label="Main navigation">
          {menu.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={() => `sd-nav-link ${isActive(item) ? "active" : ""}`}
              title={item.label}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="sd-nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="sd-nav-label">{item.label}</span>
              {item.label === "AI Assistant" && <span className="sd-ai-pill">AI</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sd-sidebar-footer">
          <div className="sd-help-card">
            <span className="sd-help-icon">✦</span>
            <strong>Need a hand?</strong>
            <span>Ask SmartDesk AI for support.</span>
            <button type="button" onClick={() => navigate("/ai-assistant")}>Open assistant <span>→</span></button>
          </div>
          <div className="sd-sidebar-version">SMARTDESK AI · SUPPORT</div>
        </div>
      </aside>

      <section className="sd-shell-workspace">
        <header className="sd-topbar">
          <div className="sd-topbar-title">
            <button className="sd-mobile-brand" type="button" aria-label="Open navigation" onClick={() => setMobileMenuOpen(true)}>☰</button>
            <div><strong>{title}</strong><small>Manage your support workspace</small></div>
          </div>
          <div className="sd-topbar-actions">
            <span className="sd-role-chip">{role || "USER"}</span>
            <div className="sd-user-chip"><span className="sd-avatar">{initial}</span><span className="sd-user-name">{user?.username || user?.email || "User"}</span></div>
            <button className="sd-logout-button" type="button" onClick={handleLogout} disabled={loggingOut}>
              <span aria-hidden="true">↪</span><span>{loggingOut ? "Logging out…" : "Logout"}</span>
            </button>
          </div>
        </header>

        <main className="sd-shell-main">
          <div key={location.pathname + location.hash} className="sd-route-content">
            {children}
          </div>
        </main>
      </section>
    </div>
  );
}
