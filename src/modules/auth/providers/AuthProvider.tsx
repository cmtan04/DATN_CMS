import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@modules/auth/api/auth.api";
import { getAuthErrorMessage } from "@modules/auth/api/auth.errors";
import {
  clearAuthToken,
  getAccessToken,
  getRefreshToken,
  persistAuthToken,
} from "@modules/auth/api/auth.storage";
import { getUserRoleName } from "@modules/auth/utils/role";
import type { AuthResponse, LoginRequest, User } from "@modules/auth/types";
import {
  setSessionExpiredHandler,
  setTokenRefreshedHandler,
} from "@shared/services";
import { AuthContext } from "../context/authContext";

const CURRENT_USER_QUERY_KEY = ["auth", "current-user"] as const;
const CMS_ACCESS_DENIED_MESSAGE =
  "Tài khoản không có quyền truy cập vào StayHub Web CMS.";

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    getAccessToken(),
  );
  const [authError, setAuthError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);

  const resetLocalSession = useCallback(
    (clearCache = true) => {
      clearAuthToken();
      setAccessToken(null);
      setUser(null);
      if (clearCache) {
        queryClient.clear();
      } else {
        queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      }
    },
    [queryClient],
  );

  useEffect(() => {
    setSessionExpiredHandler(() => {
      resetLocalSession(true);
    });
    setTokenRefreshedHandler((newToken) => {
      setAccessToken(newToken);
    });

    return () => {
      setSessionExpiredHandler(null);
      setTokenRefreshedHandler(null);
    };
  }, [resetLocalSession]);

  // Bootstrap user từ access token đã lưu khi F5 / mở app.
  const currentUserQuery = useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: async () => {
      try {
        const userData = await authApi.getCurrentUser();
        if (!getUserRoleName(userData.userRole)) {
          throw new Error(CMS_ACCESS_DENIED_MESSAGE);
        }
        setUser(userData);
        return userData;
      } catch (error) {
        resetLocalSession(false);
        throw error;
      }
    },
    enabled: Boolean(accessToken) && !user,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const currentUser = user ?? currentUserQuery.data ?? null;
  const isBootstrapping =
    Boolean(accessToken) &&
    !currentUser &&
    (currentUserQuery.isFetching || currentUserQuery.isPending);

  const clearError = useCallback(() => {
    setAuthError("");
  }, []);

  const signIn = useCallback(
    async (values: LoginRequest): Promise<AuthResponse> => {
      setIsSigningIn(true);
      setAuthError("");

      try {
        const response = await authApi.signIn(values);
        persistAuthToken(response);

        const userProfile = await queryClient.fetchQuery({
          queryKey: CURRENT_USER_QUERY_KEY,
          queryFn: authApi.getCurrentUser,
          staleTime: 5 * 60 * 1000,
        });

        if (!getUserRoleName(userProfile.userRole)) {
          throw new Error(CMS_ACCESS_DENIED_MESSAGE);
        }

        setUser(userProfile);
        setAccessToken(response.accessToken ?? getAccessToken());

        return {
          ...response,
          user: userProfile,
        };
      } catch (error) {
        const errorMsg = getAuthErrorMessage(error);
        resetLocalSession(false);
        setAuthError(errorMsg);
        throw error;
      } finally {
        setIsSigningIn(false);
      }
    },
    [queryClient, resetLocalSession],
  );

  const signOut = useCallback(async (): Promise<void> => {
    const refreshToken = getRefreshToken();

    try {
      await authApi.logout(refreshToken);
    } catch {
      // Always clean up local session and query cache even if server revocation fails
    } finally {
      resetLocalSession(true);
      setAuthError("");
    }
  }, [resetLocalSession]);

  const contextValue = useMemo(
    () => ({
      user: currentUser,
      accessToken,
      isAuthenticated: Boolean(currentUser),
      isBootstrapping,
      isSigningIn,
      authError,
      setUser,
      signIn,
      signOut,
      clearError,
    }),
    [
      accessToken,
      authError,
      clearError,
      currentUser,
      isBootstrapping,
      isSigningIn,
      signIn,
      signOut,
    ],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
