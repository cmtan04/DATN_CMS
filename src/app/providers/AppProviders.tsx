import { QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, ConfigProvider } from "antd";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "@modules/auth";
import { useNotificationStream } from "@modules/notifications";
import { MockModeBanner } from "@shared/components/MockModeBanner";
import { getAppTheme, queryClient } from "../config";
import { ThemeProvider, useTheme } from "./ThemeProvider";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <NotificationStream />
          <ThemedAntdShell>{children}</ThemedAntdShell>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function ThemedAntdShell({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();

  return (
    <ConfigProvider theme={getAppTheme(resolvedTheme)}>
      <AntdApp>
        <MockModeBanner />
        {children}
      </AntdApp>
    </ConfigProvider>
  );
}

const NotificationStream = () => {
  const { isAuthenticated, user, accessToken } = useAuth();

  useNotificationStream({
    accessToken,
    enabled: isAuthenticated,
    userId: user?.id,
  });

  return null;
};
