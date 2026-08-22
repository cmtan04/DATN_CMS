import { axiosClient } from "@shared/services";
import { getAccessToken } from "./auth.storage";
import { AUTH_ENDPOINT } from "./auth.endpoints";
import type { AuthResponse, LoginRequest, User } from "../types";

export const authApi = {
  async signIn(payload: LoginRequest): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>(
      AUTH_ENDPOINT.signIn,
      payload,
    );
    return data;
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await axiosClient.get<User>("/users/me");
    return data;
  },

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>("/auth/refresh-token", {
      refreshToken,
    });
    return data;
  },

  hasAccessToken(): boolean {
    return Boolean(getAccessToken());
  },
};

