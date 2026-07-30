import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { isAuthenticated, clearToken } from "./api/client";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import FieldMappingPage from "./pages/FieldMapping";
import AuditLogPage from "./pages/AuditLog";
import RetryQueuePage from "./pages/RetryQueue";

function ProtectedRoute({ children }: { children: JSX.Element }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const authed = isAuthenticated();

  return (
    <div className="app-shell">
      {authed && (
        <nav className="nav">
          <div className="nav-brand">Unified Integration Hub</div>
          <div className="nav-links">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/field-mapping">Field Mapping</NavLink>
            <NavLink to="/audit-log">Audit Log</NavLink>
            <NavLink to="/retry-queue">Retry / DLQ</NavLink>
          </div>
          <button
            className="btn-ghost"
            onClick={() => {
              clearToken();
              window.location.href = "/login";
            }}
          >
            Log out
          </button>
        </nav>
      )}

      <main className="main-content">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/field-mapping"
            element={
              <ProtectedRoute>
                <FieldMappingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit-log"
            element={
              <ProtectedRoute>
                <AuditLogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/retry-queue"
            element={
              <ProtectedRoute>
                <RetryQueuePage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
