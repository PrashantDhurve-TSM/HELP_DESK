import type { AuthUser, LoginInput } from '@helpdesk/shared'
import { axiosClient } from './axiosClient'

interface AuthResponse {
  user: AuthUser
  accessToken: string
}

interface ApiEnvelope<T> {
  success: true
  data: T
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const response = await axiosClient.post<ApiEnvelope<AuthResponse>>('/auth/login', input)
  return response.data.data
}

export async function refresh(): Promise<AuthResponse> {
  const response = await axiosClient.post<ApiEnvelope<AuthResponse>>('/auth/refresh')
  return response.data.data
}

export async function logout(): Promise<void> {
  await axiosClient.post('/auth/logout')
}

export async function getMe(): Promise<AuthUser> {
  const response = await axiosClient.get<ApiEnvelope<AuthUser>>('/auth/me')
  return response.data.data
}
