import { QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, ConfigProvider } from "antd";
import type { ReactNode } from "react";
import { AuthProvider, getAccessToken, useAuth } from "@modules/auth";
import { useNotificationStream } from "@modules/notifications";
import { queryClient, appTheme } from "../config";


interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NotificationStream />
        <ConfigProvider theme={appTheme}>
          <AntdApp>{children}</AntdApp>
        </ConfigProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

const NotificationStream = () => {
  const { isAuthenticated, user } = useAuth();

  useNotificationStream({
    accessToken: getAccessToken(),
    enabled: isAuthenticated,
    userId: user?.id,
  });

  return null;
};
