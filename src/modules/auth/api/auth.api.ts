import { axiosClient } from "@shared/services";
import { getAccessToken } from "./auth.storage";
import { AUTH_ENDPOINT } from "./auth.endpoints";
import type { AuthResponse, LoginRequest} from "../types";

export const authApi = {
  async signIn(payload: LoginRequest) {
    const { data } = await axiosClient.post<AuthResponse>(
      AUTH_ENDPOINT.signIn,
      payload,
    );
    return data;
  },

  async getCurrentUser() {
    const { data } = await axiosClient.get("/users/me");
    return data;
  },


  hasAccessToken() {
    return Boolean(getAccessToken());
  },
};
