import { Navigate, Outlet, useLocation } from "react-router-dom";
import { RouterFallback } from "./RouterFallback";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { getUserRoleName } from "@/modules/auth/utils/role";

interface ProtectedRouteProps {
  allowedRoles: string[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const location = useLocation();
  const { isAuthenticated, isBootstrapping, user } = useAuth();
  const userRoleName = getUserRoleName(user?.userRole);

  if (isBootstrapping) {
    return <RouterFallback />;
  }
  
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(userRoleName ?? "")) {
    // Đã đăng nhập nhưng sai Role
    return <Navigate to="/unauthorized" replace />;
  }

  // Đúng quyền -> Cho phép đi tiếp vào các route con
  return <Outlet />;
};

export default ProtectedRoute;
