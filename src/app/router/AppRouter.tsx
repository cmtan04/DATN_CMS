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
  ForgotPasswordPage,
  LoginPage,
  OwnerRegisterPage,
  UnauthorizedPage,
  useAuth,
  getUserRoleDashboardPath,
  getUserRoleName,
} from "@modules/auth";
import {
  AdminDashboardPage,
  AdminOwnersPage,
  AdminLocationsPage,
  AdminUsersPage,
  AdminBookingsPage,
  AdminReportsPage,
} from "@modules/admin";
import {
  OwnerDashboardPage,
  OwnerLocationsPage,
  OwnerCalendarPage,
  OwnerCustomersPage,
  OwnerBookingsPage,
  OwnerReportsPage,
} from "@modules/owner";
import { AdminQuestionsPage, OwnerQuestionsPage } from "@modules/questions";
import { AdminReviewsPage, OwnerReviewsPage } from "@modules/reviews";
import { AdminCategoriesPage } from "@modules/admin/categories/pages/AdminCategoriesPage";
import { AdminRefundsPage } from "@modules/admin/refunds/pages/AdminRefundsPage";
import { AdminPayoutsPage } from "@modules/admin/payouts/pages/AdminPayoutsPage";
import { OwnerPayoutsPage } from "@modules/owner/payouts/pages/OwnerPayoutsPage";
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
          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPasswordPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register-owner"
            element={
              <PublicOnlyRoute>
                <OwnerRegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<CmsLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="owners" element={<AdminOwnersPage />} />
              <Route path="locations" element={<AdminLocationsPage />} />
              <Route
                path="rooms"
                element={<Navigate to="locations" replace />}
              />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="questions" element={<AdminQuestionsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="refunds" element={<AdminRefundsPage />} />
              <Route path="payouts" element={<AdminPayoutsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>
          </Route>

          {/* Owner Routes */}
          <Route element={<ProtectedRoute allowedRoles={["owner"]} />}>
            <Route path="/owner" element={<CmsLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<OwnerDashboardPage />} />
              <Route path="locations" element={<OwnerLocationsPage />} />
              <Route
                path="rooms"
                element={<Navigate to="locations" replace />}
              />
              <Route path="calendar" element={<OwnerCalendarPage />} />
              <Route path="customers" element={<OwnerCustomersPage />} />
              <Route path="bookings" element={<OwnerBookingsPage />} />
              <Route path="reviews" element={<OwnerReviewsPage />} />
              <Route path="questions" element={<OwnerQuestionsPage />} />
              <Route path="payouts" element={<OwnerPayoutsPage />} />
              <Route path="reports" element={<OwnerReportsPage />} />
            </Route>
          </Route>

          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
