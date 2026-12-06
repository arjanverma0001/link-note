export interface User {
  id: string
  name: string
  email: string
  role?: "user" | "admin"
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse extends AuthTokens {
  user: User
}