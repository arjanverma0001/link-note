import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api"
const REFRESH_TOKEN_KEY = "novaui_refresh_token"

let accessTokenMemory: string | null = null

export function setAccessToken(token: string | null) {
  accessTokenMemory = token
}

export function getAccessToken(): string | null {
  return accessTokenMemory
}

export function setRefreshToken(token: string | null) {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token)
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function clearAuthStorage() {
  accessTokenMemory = null
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Separate client without refresh interceptor to avoid infinite loops on /auth/refresh
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Attach access token to outgoing requests
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessTokenMemory && config.headers) {
    config.headers.Authorization = `Bearer ${accessTokenMemory}`
  }
  return config
})

type FailedRequestResolver = {
  resolve: (token: string) => void
  reject: (err: unknown) => void
}

let isRefreshing = false
let failedQueue: FailedRequestResolver[] = []
let onUnauthorizedCallback: (() => void) | null = null

export function registerUnauthorizedHandler(handler: () => void) {
  onUnauthorizedCallback = handler
}

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error || !token) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  failedQueue = []
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

// Refresh access token on 401 and replay queued requests
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register") ||
      originalRequest.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((newToken) => {
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
        }
        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    const currentRefreshToken = getRefreshToken()
    if (!currentRefreshToken) {
      isRefreshing = false
      processQueue(error, null)
      clearAuthStorage()
      onUnauthorizedCallback?.()
      return Promise.reject(error)
    }

    try {
      const { data } = await refreshClient.post<{
        accessToken: string
        refreshToken?: string
      }>("/auth/refresh", {
        refreshToken: currentRefreshToken,
      })

      setAccessToken(data.accessToken)
      if (data.refreshToken) {
        setRefreshToken(data.refreshToken)
      }

      processQueue(null, data.accessToken)

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
      }
      return api(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      clearAuthStorage()
      onUnauthorizedCallback?.()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)