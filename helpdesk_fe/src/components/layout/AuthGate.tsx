import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export function AuthGate() {
  const { status, restoreSession } = useAuth()

  useEffect(() => {
    if (status === 'loading') {
      void restoreSession()
    }
  }, [restoreSession, status])

  if (status === 'loading') {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F6F6FB] px-4 text-[#1A1730]">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-[#F0EEF6] bg-white px-8 py-7 shadow-[0_20px_50px_-24px_rgba(26,23,48,.18)]">
          <span className="grid size-12 animate-pulse place-items-center rounded-2xl bg-linear-to-br from-[#3B1585] to-[#6D28D9] text-lg font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(109,40,217,.7)]">
            H
          </span>
          <div className="text-center">
            <p className="text-sm font-bold text-[#1A1730]">Checking your session</p>
            <p className="mt-0.5 text-xs text-[#5B6481]">Preparing your workspace...</p>
          </div>
        </div>
      </div>
    )
  }
  return status === 'authenticated' ? <Outlet /> : <Navigate to="/login" replace />
}
