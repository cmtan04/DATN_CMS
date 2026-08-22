export interface User {
  id: number
  email: string
  userRole?: number
  hostId?: string | number
  status?: string | number
  fullName?: string
  phoneNumber?: string
  avatarUrl?: string
  createdAt?: string
  updatedAt?: string
}

export interface LoginRequest {
  email: string
  password: string
  rememberMe?: boolean
}

export interface AuthResponse {
  accessToken?: string
  refreshToken?: string
  user?: User
  message?: string
}
