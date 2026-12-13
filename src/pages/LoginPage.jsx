import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Gamepad2, Loader2, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { GAME_VERSIONS, validateFreeFireDetails } from '../lib/constants'

export function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/account'
  const { playerProfile, savePlayerProfile } = useAuth()

  const [ffUsername, setFfUsername] = useState(playerProfile?.ff_username || '')
  const [ffUid, setFfUid] = useState(playerProfile?.ff_uid || '')
  const [gameVersion, setGameVersion] = useState(playerProfile?.game_version || 'Free Fire MAX')
  const [phone, setPhone] = useState(playerProfile?.phone || '')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (playerProfile?.ff_username && playerProfile?.ff_uid && !searchParams.get('edit')) {
      navigate(redirectTo, { replace: true })
    }
  }, [playerProfile, navigate, redirectTo, searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const check = validateFreeFireDetails({
      ff_username: ffUsername,
      ff_uid: ffUid,
      game_version: gameVersion,
    })

    if (!check.valid) {
      setFieldErrors(check.errors)
      return
    }

    setFieldErrors({})
    setLoading(true)
    await savePlayerProfile({
      ...check.cleaned,
      phone: phone.trim(),
    })
    setLoading(false)
    navigate(redirectTo, { replace: true })
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-10 sm:py-16 pb-24">
      <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4385FF]/15 border border-[#4385FF]/35 text-[#4385FF]">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#F5F7FF]">Player Profile</h1>
          <p className="text-xs sm:text-sm text-[#98A3B8]">
            Save your Free Fire identity once to join tournaments and track your matches.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#98A3B8] mb-1.5">
              Free Fire Username *
            </label>
            <input
              type="text"
              value={ffUsername}
              onChange={(e) => setFfUsername(e.target.value)}
              placeholder="e.g. RB_Viper"
              maxLength={24}
              className="h-12 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/50 focus:border-[#4385FF] focus:outline-none"
            />
            {fieldErrors.ff_username && (
              <p className="mt-1 text-xs text-red-400">{fieldErrors.ff_username}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#98A3B8] mb-1.5">
              Free Fire UID *
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={ffUid}
              onChange={(e) => setFfUid(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 2145896321"
              maxLength={15}
              className="h-12 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/50 focus:border-[#4385FF] focus:outline-none"
            />
            {fieldErrors.ff_uid && <p className="mt-1 text-xs text-red-400">{fieldErrors.ff_uid}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#98A3B8] mb-1.5">
              Game Version *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {GAME_VERSIONS.map((ver) => (
                <button
                  key={ver}
                  type="button"
                  onClick={() => setGameVersion(ver)}
                  className={`h-11 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    gameVersion === ver
                      ? 'bg-[#4385FF]/20 border-[#4385FF] text-[#F5F7FF]'
                      : 'bg-[#080B12] border-white/10 text-[#98A3B8] hover:border-white/25'
                  }`}
                >
                  {ver}
                </button>
              ))}
            </div>
            {fieldErrors.game_version && (
              <p className="mt-1 text-xs text-red-400">{fieldErrors.game_version}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#98A3B8] mb-1.5">
              Contact Number <span className="text-[#98A3B8]/60">(Optional)</span>
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 9876543210"
              maxLength={18}
              className="h-12 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/50 focus:border-[#4385FF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4385FF] text-sm font-semibold text-white shadow-[0_4px_20px_rgba(67,133,255,0.35)] hover:bg-[#3475F0] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save & Continue'
            )}
          </button>
        </form>

        <div className="border-t border-white/10 pt-4 flex items-start gap-2 text-[11px] text-[#98A3B8]">
          <Shield className="h-4 w-4 text-[#35D9E8] shrink-0 mt-0.5" />
          <p>
            No SMS or password required. Never share your Free Fire account password with anyone.
          </p>
        </div>
      </div>
    </div>
  )
}
