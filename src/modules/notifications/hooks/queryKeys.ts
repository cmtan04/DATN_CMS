export const notificationsQueryKeys = {
  me: (userId?: number) => ["notifications", "me", userId] as const,
};
