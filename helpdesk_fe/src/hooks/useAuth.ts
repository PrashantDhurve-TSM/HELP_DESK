import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, logout } from '../api/authApi'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { unauthenticated } from '../store/authSlice'
import type { LoginInput } from '@helpdesk/shared'
import { refreshAccessToken, setSession, startAuthRefresh, stopAuthRefresh } from '../api/authRefresh'

export function useAuth() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const auth = useAppSelector((state) => state.auth)

  const signIn = useCallback(
    async (input: LoginInput) => {
      const session = await login(input)
      setSession(session)
      navigate('/')
    },
    [navigate],
  )

  const restoreSession = useCallback(async () => {
    try {
      await refreshAccessToken()
      startAuthRefresh()
    } catch {
      dispatch(unauthenticated())
    }
  }, [dispatch])

  const signOut = useCallback(async () => {
    await logout()
    stopAuthRefresh()
    dispatch(unauthenticated())
    navigate('/login')
  }, [dispatch, navigate])

  return { ...auth, signIn, restoreSession, signOut }
}
