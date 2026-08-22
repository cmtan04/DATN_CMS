import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@modules/auth/api/auth.api";
import { getAuthErrorMessage } from "@modules/auth/api/auth.errors";
import {
  clearAuthToken,
  persistAuthToken,
} from "@modules/auth/api/auth.storage";
import type { AuthResponse, LoginRequest, User } from "@modules/auth/types";
import type { ReactNode } from "react";
import { AuthContext } from "../context/authContext";

const CURRENT_USER_QUERY_KEY = ["auth", "current-user"] as const;

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState(() => authApi.hasAccessToken());
  const [authError, setAuthError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Bootstrap user từ access token đã lưu khi F5 / mở app.
  const currentUserQuery = useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: async () => {
      try {
        const userData = await authApi.getCurrentUser();
        setUser(userData);
        return userData;
      } catch (error) {
        clearAuthToken();
        setHasToken(false);
        setUser(null);
        throw error;
      }
    },
    enabled: hasToken && !user,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const currentUser = user ?? currentUserQuery.data ?? null;
  const isBootstrapping =
    hasToken &&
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
        // 1. Gửi request sign-in nhận accessToken, refreshToken
        const response = await authApi.signIn(values);

        // 2. Lưu token vào localStorage
        persistAuthToken(response);

        // 3. Fetch user qua queryClient: tự động cache và tránh gọi trùng lặp
        const userProfile = await queryClient.fetchQuery({
          queryKey: CURRENT_USER_QUERY_KEY,
          queryFn: authApi.getCurrentUser,
          staleTime: 5 * 60 * 1000,
        });

        setUser(userProfile);
        setHasToken(true);

        return {
          ...response,
          user: userProfile,
        };
      } catch (error) {
        const errorMsg = getAuthErrorMessage(error);
        setAuthError(errorMsg);
        clearAuthToken();
        setHasToken(false);
        setUser(null);
        throw error;
      } finally {
        setIsSigningIn(false);
      }
    },
    [queryClient],
  );

  const signOut = useCallback(() => {
    clearAuthToken();
    setHasToken(false);
    setUser(null);
    setAuthError("");
    queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
  }, [queryClient]);

  const contextValue = useMemo(
    () => ({
      user: currentUser,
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
