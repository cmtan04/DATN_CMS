import {
  useCallback,
  useMemo,
  useState,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@modules/auth/api/auth.api";
import { getAuthErrorMessage } from "@modules/auth/api/auth.errors";
import {
  clearAuthToken,
  persistAuthToken,
} from "@modules/auth/api/auth.storage";
import type {
  AuthResponse,
  LoginRequest,
  User,
} from "@modules/auth/types";
import type { ReactNode } from "react";
import { AuthContext } from "../context/authContext";

const currentUserQueryKey = ["auth", "current-user"] as const;

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState(() => authApi.hasAccessToken());
  const [authError, setAuthError] = useState("");

  // AuthContext gom toàn bộ luồng xác thực để page chỉ cần gọi một API ổn định:
  // đăng nhập, đăng kí, đăng xuất, bootstrap user và trạng thái loading/error.
  // Cách này giúp tránh rải localStorage, mutation và xử lý lỗi auth ở nhiều hook/page.

  // Bootstrap user từ access token đã lưu. Nếu token cũ không còn hợp lệ,
  // provider chủ động xóa phiên đăng nhập để UI không giữ trạng thái user sai.
  const currentUserQuery = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: async () => {
      try {
        return await authApi.getCurrentUser();
      } catch (error) {
        clearAuthToken();
        setHasToken(false);
        setUser(null);
        throw error;
      }
    },
    enabled: hasToken && !user,
    retry: false,
  });

  const currentUser = user ?? currentUserQuery.data ?? null;
  const isBootstrapping =
    hasToken &&
    !currentUser &&
    (currentUserQuery.isFetching || currentUserQuery.isPending);

  // Lưu token và user sau khi đăng nhập/đăng kí thành công.
  // Backend có thể không trả user ngay, nên phần user chỉ được set khi response có dữ liệu.
  const persistAuthenticatedSession = useCallback((response: AuthResponse) => {
    persistAuthToken(response);
    setHasToken(authApi.hasAccessToken());

    if (response.user) {
      setUser(response.user);
    }
  }, []);

  const signInMutation = useMutation({
    mutationFn: (values: LoginRequest) => authApi.signIn(values),
    onMutate: () => {
      setAuthError("");
    },
    onSuccess: (response) => {
      persistAuthenticatedSession(response);
    },
    onError: (error) => {
      setAuthError(getAuthErrorMessage(error));
    },
  });

  const signIn = useCallback(
    (values: LoginRequest) => signInMutation.mutateAsync(values),
    [signInMutation],
  );

  // Đăng xuất phải dọn cả token local, state user và cache current-user.
  // Nếu không remove cache, tài khoản cũ có thể bị hiển thị lại khi user đổi phiên.
  const signOut = useCallback(() => {
    clearAuthToken();
    setHasToken(false);
    setUser(null);
    setAuthError("");
    queryClient.removeQueries({ queryKey: currentUserQueryKey });
  }, [queryClient]);

  const contextValue = useMemo(
    () => ({
      user: currentUser,
      isAuthenticated: Boolean(currentUser),
      isBootstrapping,
      isSigningIn: signInMutation.isPending,
      authError,
      setUser,
      signIn,
      signOut,
    }),
    [
      authError,
      currentUser,
      isBootstrapping,
      signIn,
      signInMutation.isPending,
      signOut,
    ],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
