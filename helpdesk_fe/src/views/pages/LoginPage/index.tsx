import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema, type LoginInput } from '@helpdesk/shared'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router-dom'
import type { ApiError } from '../../../api/axiosClient'
import { useAuth } from '../../../hooks/useAuth'
import { inputClass, primaryButtonClass } from '../../../components/ui/styles'

export function LoginPage() {
  const { status, signIn } = useAuth()
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  if (status === 'authenticated') {
    return <Navigate to="/home" replace />
  }

  async function onSubmit(input: LoginInput) {
    setError('')
    try {
      await signIn(input)
    } catch (apiError) {
      setError((apiError as ApiError).message)
    }
  }

  return (
    <main className="min-h-screen bg-[#F6F6FB] lg:grid lg:grid-cols-[1.1fr_1fr]">
      <section className="relative flex min-h-[340px] flex-col justify-between gap-8 overflow-hidden bg-linear-to-br from-[#3B1585] via-[#6D28D9] to-[#8B5CF6] p-6 text-white lg:min-h-screen lg:p-12">
        <div aria-hidden="true" className="absolute -right-20 -top-24 size-72 rounded-full border-[44px] border-white/10" />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-[10px] bg-white font-extrabold text-[#5B21B6]">
            H
          </span>
          <strong>Helpdesk Portal</strong>
        </div>

        <div className="relative max-w-xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#DDD6FE]">StackMentalist IT</p>
          <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight lg:text-[40px]">
            Support you can follow from start to finish.
          </h1>
          <p className="mt-4 text-[#EDE9FE]">
            Raise a request, see who is working on it, and keep the full history in one place.
          </p>

          <div className="mt-8 hidden max-w-[460px] rounded-2xl bg-white p-5 text-[#1A1730] shadow-[0_30px_60px_-20px_rgba(16,5,46,.55)] lg:block">
            <strong className="block text-sm font-extrabold">HD-1042: VPN not connecting</strong>
            <p className="mt-0.5 text-xs text-[#5B6481]">Assigned to IT Network</p>
            <div className="mt-4 grid grid-cols-4 gap-2 text-[11px] font-bold text-[#8B91A7]">
              <span className="border-t-4 border-[#6D28D9] pt-2 text-[#1A1730]">Submitted</span>
              <span className="border-t-4 border-[#6D28D9] pt-2 text-[#1A1730]">Being handled</span>
              <span className="border-t-4 border-[#E5DCF8] pt-2">Resolved</span>
              <span className="border-t-4 border-[#E5DCF8] pt-2">Closed</span>
            </div>
          </div>
        </div>

        <ul className="relative hidden flex-wrap gap-2 lg:flex">
          <li className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold">Simple requests</li>
          <li className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold">Clear updates</li>
          <li className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold">Full history</li>
        </ul>
      </section>

      <section className="grid place-items-center px-4 py-10">
        <div className="w-full max-w-[400px] rounded-2xl border border-[#F0EEF6] bg-white p-7 shadow-[0_20px_50px_-24px_rgba(26,23,48,.16)] sm:p-8">
          <span className="grid size-9 place-items-center rounded-[10px] bg-[#6D28D9] font-extrabold text-white">
            H
          </span>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1A1730]">Sign in to Helpdesk</h2>
          <p className="mt-1 text-sm text-[#5B6481]">Enter your work email to continue.</p>

          <form className="mt-5 grid gap-3.5" onSubmit={handleSubmit(onSubmit)} noValidate>
            <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]" htmlFor="email">
              Work email
              <input
                className={inputClass}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                {...register('email')}
              />
            </label>
            {errors.email && <span className="text-xs font-semibold text-[#B4232A]">{errors.email.message}</span>}
            {error && (
              <div className="rounded-xl bg-[#FDE8E9] px-3.5 py-2.5 text-xs font-bold text-[#B4232A]" role="alert">
                {error}
              </div>
            )}
            <button className={`${primaryButtonClass} mt-1 min-h-11 w-full`} type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Continue'}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}
