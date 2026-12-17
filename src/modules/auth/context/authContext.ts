import { createContext } from "react";
import type { AuthResponse, LoginRequest, User } from "../types";

export interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  isSigningIn: boolean;
  authError: string;
  setUser: (user: User | null) => void;
  signIn: (values: LoginRequest) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
