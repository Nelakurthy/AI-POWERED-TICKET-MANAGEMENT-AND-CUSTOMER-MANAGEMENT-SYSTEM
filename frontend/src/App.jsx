
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";

import AdminDashboard from "./pages/AdminDashboard";
import AdminTickets from "./pages/AdminTickets";
import AdminTicketDetails from "./pages/AdminTicketDetails";

import AgentDashboard from "./pages/AgentDashboard";
import AgentTicketDetails from "./pages/AgentTicketDetails";

import CustomerDashboard from "./pages/CustomerDashboard";
import CreateTicket from "./pages/CreateTicket";
import MyTickets from "./pages/MyTickets";
import TicketDetails from "./pages/TicketDetails";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Admin Routes */}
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

          {/* Agent Routes */}
          <Route
            path="/agent"
            element={
              <ProtectedRoute allowedRoles={["AGENT"]}>
                <AgentDashboard />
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

          {/* Customer Routes */}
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

          {/* Default Routes */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
