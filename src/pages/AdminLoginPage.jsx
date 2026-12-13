import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Loader2, Lock, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function AdminLoginPage() {
  const { user, isAdmin, loading: authLoading, reloadUserData, signOut } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate('/admin', { replace: true })
    }
  }, [authLoading, user, isAdmin, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured.')
      return
    }

    if (!email.trim() || !password) {
      setError('Enter your administrator email and password.')
      return
    }

    setLoading(true)
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (signInError) {
      setLoading(false)
      setError(signInError.message || 'Invalid credentials.')
      return
    }

    const { data: roleData, error: roleError } = await supabase
      .from('admin_roles')
      .select('id')
      .eq('user_id', data.user.id)
      .maybeSingle()

    await reloadUserData()
    setLoading(false)

    if (roleError) {
      setError(`Database error checking admin_roles: ${roleError.message}`)
      return
    }

    if (!roleData) {
      setError(
        `No row in public.admin_roles for user_id ${data.user.id}. Check that you ran the SQL in the same Supabase project as VITE_SUPABASE_URL.`
      )
      return
    }

    navigate('/admin', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-[#080B12] text-[#F5F7FF] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#98A3B8] hover:text-[#F5F7FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Royale Battle
        </Link>

        <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#35D9E8]/15 border border-[#35D9E8]/35 text-[#35D9E8]">
              <Shield className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FF]">Admin Portal</h1>
            <p className="text-xs text-[#98A3B8]">
              Authorised organisers only. All actions are verified by database RLS policies.
            </p>
          </div>

          {user && !isAdmin && !authLoading && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 text-xs text-amber-200 space-y-2">
              <p>
                Signed in as <strong>{user.phone || user.email}</strong>, which is not listed in{' '}
                <code>admin_roles</code>.
              </p>
              <button
                type="button"
                onClick={signOut}
                className="font-semibold text-[#35D9E8] hover:underline cursor-pointer"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#98A3B8] mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@royalebattle.gg"
                className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] focus:border-[#4385FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#98A3B8] mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] focus:border-[#4385FF] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In to Admin Panel
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
