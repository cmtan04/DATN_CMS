import { Suspense } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import { CmsLayout } from "../layouts/CmsLayout";
import { RouterFallback } from "./RouterFallback";
import { LoginPage } from "@modules/auth/pages/LoginPage";
import { UnauthorizedPage } from "@modules/auth/pages/UnauthorizedPage";
import { useAuth } from "@modules/auth/hooks";
import { getUserRoleDashboardPath } from "@modules/auth/utils/role";
import { DashboardPage } from "@modules/dashboard/pages/DashboardPage";
import { ManagementPage } from "@modules/records/pages/ManagementPage";
import { ReportsPage } from "@modules/reports/pages/ReportsPage";
import ProtectedRoute from "./ProtectedRoute";

function HomeRedirect() {
  const { isAuthenticated, isBootstrapping, user } = useAuth();

  if (isBootstrapping) {
    return <RouterFallback />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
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
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<CmsLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="hosts" element={<ManagementPage section="hosts" />} />
              <Route path="rooms" element={<ManagementPage section="rooms" />} />
              <Route path="users" element={<ManagementPage section="users" />} />
              <Route path="reports" element={<ReportsPage />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute allowedRoles={["host"]} />}>
            <Route path="/host" element={<CmsLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="rooms" element={<ManagementPage section="rooms" />} />
              <Route path="calendar" element={<ManagementPage section="calendar" />} />
              <Route path="customers" element={<ManagementPage section="customers" />} />
              <Route path="reports" element={<ReportsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
