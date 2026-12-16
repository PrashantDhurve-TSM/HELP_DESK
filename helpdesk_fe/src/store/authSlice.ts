import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthUser } from '@helpdesk/shared'

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  expiresAt: number | null
  status: 'loading' | 'authenticated' | 'unauthenticated'
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  expiresAt: null,
  status: 'loading',
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authenticated(state, action: PayloadAction<{ user: AuthUser; accessToken: string }>) {
      state.user = action.payload.user
      state.accessToken = action.payload.accessToken
      state.expiresAt = getExpiry(action.payload.accessToken)
      state.status = 'authenticated'
    },
    unauthenticated(state) {
      state.user = null
      state.accessToken = null
      state.expiresAt = null
      state.status = 'unauthenticated'
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload
      state.expiresAt = getExpiry(action.payload)
    },
  },
})

export const { authenticated, unauthenticated, setAccessToken } = authSlice.actions
export default authSlice.reducer

function getExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    const decoded = JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/')))
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null
  } catch {
    return null
  }
}
