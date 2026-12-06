import { api } from "@/lib/api"
import type { AuthResponse, User } from "@/types/auth"

export const authService = {
  async login(credentials: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/login", credentials)
    return data
  },

  async register(payload: {
    name: string
    email: string
    password: string
  }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/register", payload)
    return data
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await api.get<User>("/auth/me")
    return data
  },

  async logout(refreshToken: string | null): Promise<void> {
    if (!refreshToken) return
    await api.post("/auth/logout", { refreshToken }).catch(() => {
      // Ignore network/logout errors so local session still clears
    })
  },
}