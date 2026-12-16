import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { store } from '../app/store'
import { unauthenticated } from '../store/authSlice'
import { refreshAccessToken, shouldRefreshToken, stopAuthRefresh } from './authRefresh'

export interface ApiError {
  code: string
  message: string
  details?: unknown
}

interface ApiErrorEnvelope {
  success: false
  error: ApiError
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

export const axiosClient = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
})

axiosClient.interceptors.request.use((config) => {
  if (shouldRefreshToken() && !config.url?.includes('/auth/refresh')) {
    void refreshAccessToken().catch(() => {
      stopAuthRefresh()
      store.dispatch(unauthenticated())
    })
  }
  const token = store.getState().auth.accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorEnvelope>) => {
    const request = error.config as RetryConfig | undefined
    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      ['/auth/login', '/auth/refresh', '/auth/logout'].includes(request.url ?? '')
    ) {
      throw toApiError(error)
    }

    request._retry = true
    try {
      const token = await refreshAccessToken()
      request.headers.Authorization = `Bearer ${token}`
      return axiosClient(request)
    } catch (refreshError) {
      stopAuthRefresh()
      store.dispatch(unauthenticated())
      throw toApiError(refreshError)
    }
  },
)

function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return error.response?.data.error ?? {
      code: 'NETWORK_ERROR',
      message: error.message,
    }
  }
  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred',
  }
}
