import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import axios from "axios"
import {
  clearAuthStorage,
  getRefreshToken,
  registerUnauthorizedHandler,
  setAccessToken,
  setRefreshToken,
} from "@/lib/api"
import { authService } from "@/services/authService"
import type { User } from "@/types/auth"

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api"

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: { email: string; password: string }) => Promise<void>
  register: (payload: { name: string; email: string; password: string }) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const handleForceLogout = useCallback(() => {
    clearAuthStorage()
    setUser(null)
  }, [])

  useEffect(() => {
    registerUnauthorizedHandler(handleForceLogout)
  }, [handleForceLogout])

  useEffect(() => {
    let active = true

    async function bootstrapAuth() {
      const savedRefreshToken = getRefreshToken()
      if (!savedRefreshToken) {
        if (active) setIsLoading(false)
        return
      }

      try {
        const { data } = await axios.post<{
          accessToken: string
          refreshToken?: string
        }>(`${API_BASE_URL}/auth/refresh`, {
          refreshToken: savedRefreshToken,
        })

        setAccessToken(data.accessToken)
        if (data.refreshToken) {
          setRefreshToken(data.refreshToken)
        }

        const currentUser = await authService.getCurrentUser()
        if (active) {
          setUser(currentUser)
        }
      } catch {
        handleForceLogout()
      } finally {
        if (active) setIsLoading(false)
      }
    }

    bootstrapAuth()
    return () => {
      active = false
    }
  }, [handleForceLogout])

  const login = useCallback(async (credentials: { email: string; password: string }) => {
    const res = await authService.login(credentials)
    setAccessToken(res.accessToken)
    setRefreshToken(res.refreshToken)
    setUser(res.user)
  }, [])

  const register = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const res = await authService.register(payload)
      setAccessToken(res.accessToken)
      setRefreshToken(res.refreshToken)
      setUser(res.user)
    },
    []
  )

  const logout = useCallback(async () => {
    const rt = getRefreshToken()
    await authService.logout(rt)
    handleForceLogout()
  }, [handleForceLogout])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider")
  }
  return ctx
}