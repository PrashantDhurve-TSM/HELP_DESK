import type { AuthUser } from '@helpdesk/shared'
import { store } from '../app/store'
import { authenticated, unauthenticated } from '../store/authSlice'
import { refresh } from './authApi'

const refreshIntervalMs = 60_000
const refreshBeforeExpiryMs = 60_000

let intervalId: number | undefined
let refreshPromise: Promise<string> | null = null

export function startAuthRefresh(): void {
  stopAuthRefresh()
  intervalId = window.setInterval(() => {
    void refreshAccessToken().catch(() => {
      stopAuthRefresh()
      store.dispatch(unauthenticated())
    })
  }, refreshIntervalMs)
}

export function stopAuthRefresh(): void {
  if (intervalId !== undefined) {
    window.clearInterval(intervalId)
    intervalId = undefined
  }
}

export async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = refresh()
    .then((session) => {
      store.dispatch(authenticated(session))
      return session.accessToken
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

export function shouldRefreshToken(): boolean {
  const expiresAt = store.getState().auth.expiresAt
  return expiresAt !== null && Date.now() >= expiresAt - refreshBeforeExpiryMs
}

export function setSession(session: { user: AuthUser; accessToken: string }): void {
  store.dispatch(authenticated(session))
  startAuthRefresh()
}
