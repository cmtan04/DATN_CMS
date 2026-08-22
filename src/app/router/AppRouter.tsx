import { Suspense } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import { CmsLayout } from "@app/layouts";
import { RouterFallback } from "./RouterFallback";
import {
  LoginPage,
  UnauthorizedPage,
  useAuth,
  getUserRoleDashboardPath,
  getUserRoleName,
} from "@modules/auth";
import { DashboardPage } from "@modules/dashboard";
import { ManagementPage } from "@modules/records";
import { ReportsPage } from "@modules/reports";
import ProtectedRoute from "./ProtectedRoute";

function PublicOnlyRoute({ children }: { children: React.JSX.Element }) {
  const { isAuthenticated, isBootstrapping, user } = useAuth();

  if (isBootstrapping) {
    return <RouterFallback />;
  }

  if (isAuthenticated && user) {
    const rolePath = getUserRoleDashboardPath(user.userRole);
    return <Navigate to={rolePath ?? "/unauthorized"} replace />;
  }

  return children;
}

function HomeRedirect() {
  const { isAuthenticated, isBootstrapping, user } = useAuth();

  if (isBootstrapping) {
    return <RouterFallback />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const roleName = getUserRoleName(user.userRole);
  if (!roleName) {
    return <Navigate to="/unauthorized" replace />;
  }

  return (
    <Navigate
      to={getUserRoleDashboardPath(user.userRole) ?? "/unauthorized"}
      replace
    />
  );
}

export function AppRouter() {
  return (
    <Router>
      <Suspense fallback={<RouterFallback />}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<CmsLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route
                path="hosts"
                element={<ManagementPage section="hosts" />}
              />
              <Route
                path="locations"
                element={<ManagementPage section="locations" />}
              />
              <Route
                path="rooms"
                element={<Navigate to="locations" replace />}
              />
              <Route
                path="users"
                element={<ManagementPage section="users" />}
              />
              <Route
                path="bookings"
                element={<ManagementPage section="bookings" />}
              />
              <Route path="reports" element={<ReportsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["host"]} />}>
            <Route path="/host" element={<CmsLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route
                path="locations"
                element={<ManagementPage section="locations" />}
              />
              <Route
                path="rooms"
                element={<Navigate to="locations" replace />}
              />
              <Route
                path="calendar"
                element={<ManagementPage section="calendar" />}
              />
              <Route
                path="customers"
                element={<ManagementPage section="customers" />}
              />
              <Route
                path="bookings"
                element={<ManagementPage section="bookings" />}
              />
              <Route path="reports" element={<ReportsPage />} />
            </Route>
          </Route>

          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
