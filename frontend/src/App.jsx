
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";

import Login from "./pages/Login";
import Register from "./pages/Register";

import ProtectedRoute from "./components/ProtectedRoute";

// Admin Pages
import AdminDashboard from "./pages/AdminDashboard";
import AdminTickets from "./pages/AdminTickets";
import AdminTicketDetails from "./pages/AdminTicketDetails";
import AdminFAQs from "./pages/AdminFAQs";
import AdminKnowledgeBase from "./pages/AdminKnowledgeBase";
import AdminSLA from "./pages/AdminSLA";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminNotifications from "./pages/AdminNotifications";

// Agent Pages
import AgentDashboard from "./pages/AgentDashboard";
import AgentTicketDetails from "./pages/AgentTicketDetails";
import AgentKnowledgeBase from "./pages/AgentKnowledgeBase";
import AgentSLA from "./pages/AgentSLA";
import AgentNotifications from "./pages/AgentNotifications";

// Customer Pages
import CustomerDashboard from "./pages/CustomerDashboard";
import CreateTicket from "./pages/CreateTicket";
import MyTickets from "./pages/MyTickets";
import TicketDetails from "./pages/TicketDetails";
import CustomerFAQs from "./pages/CustomerFAQs";
import CustomerKnowledgeBase from "./pages/CustomerKnowledgeBase";
import CustomerSLA from "./pages/CustomerSLA";
import CustomerNotifications from "./pages/CustomerNotifications";

// AI Assistant
import AIAssistant from "./pages/AIAssistant";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>

          {/* PUBLIC ROUTES */}
          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          {/* ADMIN ROUTES */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/tickets"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminTickets />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/tickets/:ticketNumber"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminTicketDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/faqs"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminFAQs />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/knowledge-base"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminKnowledgeBase />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/sla"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminSLA />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminAnalytics />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/notifications"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminNotifications />
              </ProtectedRoute>
            }
          />

          {/* AGENT ROUTES */}
          <Route
            path="/agent"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent/my-tickets"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentDashboard showOnlyTickets />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent/tickets/:ticketNumber"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentTicketDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent/knowledge-base"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentKnowledgeBase />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent/sla"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentSLA />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent/notifications"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentNotifications />
              </ProtectedRoute>
            }
          />

          {/* CUSTOMER ROUTES */}
          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/create-ticket"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <CreateTicket />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/my-tickets"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <MyTickets />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/tickets/:ticketNumber"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <TicketDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/faqs"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <CustomerFAQs />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/knowledge-base"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <CustomerKnowledgeBase />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/sla"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <CustomerSLA />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/notifications"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <CustomerNotifications />
              </ProtectedRoute>
            }
          />

          {/* SHARED AI ASSISTANT */}
          <Route
            path="/ai-assistant"
            element={
              <ProtectedRoute
                allowedRoles={["ADMIN", "AGENT", "CUSTOMER"]}
              >
                <AIAssistant />
              </ProtectedRoute>
            }
          />

          {/* OLD CUSTOMER AI URL */}
          <Route
            path="/customer/ai-assistant"
            element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}>
                <Navigate to="/ai-assistant" replace />
              </ProtectedRoute>
            }
          />

          {/* DEFAULT ROUTES */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
