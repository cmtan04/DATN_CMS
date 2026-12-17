export interface DisplayUserLike {
  email?: string;
  userRole?: number;
  fullName?: string;
  avatarUrl?: string;
  profile?: {
    fullName?: string;
    avatarUrl?: string;
  } | null;
}

export const getUserDisplayName = (
  user?: DisplayUserLike | null,
  roleLabel?: string,
): string => {
  const fullName = user?.profile?.fullName?.trim() || user?.fullName?.trim();
  if (fullName) {
    return fullName;
  }
  if (roleLabel) {
    return roleLabel;
  }
  return user?.userRole === 0 ? "Admin" : "Chủ phòng";
};

export const getUserAvatarUrl = (
  user?: DisplayUserLike | null,
): string | undefined => {
  const url = user?.profile?.avatarUrl?.trim() || user?.avatarUrl?.trim();
  return url || undefined;
};
