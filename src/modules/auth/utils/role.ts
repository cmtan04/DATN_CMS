import type { CmsSection, UserRole } from "@shared/types";
import type { User } from "../types";

export const ADMIN_USER_ROLE = 0;
export const OWNER_USER_ROLE = 1;
export const CUSTOMER_USER_ROLE = 2;

export const USER_ROLE_LABEL: Record<number, string> = {
  [ADMIN_USER_ROLE]: "Quản trị viên",
  [OWNER_USER_ROLE]: "Chủ cơ sở",
  [CUSTOMER_USER_ROLE]: "Khách hàng",
};

export type RoleRouteKey = "dashboard" | "reports" | "questions" | "unlock-requests" | CmsSection;

export const roleRouteKeys: Record<UserRole, RoleRouteKey[]> = {
  admin: [
    "dashboard",
    "owners",
    "locations",
    "unlock-requests",
    "users",
    "bookings",
    "reviews",
    "questions",
    "categories",
    "refunds",
    "payouts",
    "reports",
  ],
  owner: [
    "dashboard",
    "locations",
    "calendar",
    "customers",
    "bookings",
    "reviews",
    "questions",
    "payouts",
    "reports",
  ],
};

export const isRouteKeyAllowedForRole = (
  role: UserRole,
  routeKey?: string,
): boolean => {
  if (!routeKey) {
    return true;
  }

  return roleRouteKeys[role]?.includes(routeKey as RoleRouteKey) ?? false;
};

export const getUserRoleName = (userRole?: number): UserRole | null => {
  if (userRole === ADMIN_USER_ROLE) {
    return "admin";
  }

  if (userRole === OWNER_USER_ROLE) {
    return "owner";
  }

  return null;
};

export const getUserRoleDashboardPath = (userRole?: number): string | null => {
  const roleName = getUserRoleName(userRole);

  return roleName ? `/${roleName}/dashboard` : null;
};

export const getUserOwnerId = (user?: User | null): string | undefined => {
  if (!user || getUserRoleName(user.userRole) !== "owner") {
    return undefined;
  }

  return user.ownerId ? String(user.ownerId) : `owner-${user.id}`;
};

export const isPathAllowedForUserRole = (
  path: string,
  userRole?: number,
): boolean => {
  const roleName = getUserRoleName(userRole);

  if (!roleName) {
    return false;
  }

  const [pathname] = path.split(/[?#]/);
  const [prefix, routeKey] = pathname.split("/").filter(Boolean);

  return prefix === roleName && isRouteKeyAllowedForRole(roleName, routeKey);
};
