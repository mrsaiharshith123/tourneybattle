import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Copy,
  Edit3,
  Gamepad2,
  KeyRound,
  Loader2,
  LogOut,
  Phone,
  Shield,
  Trophy,
} from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { Skeleton } from '../components/ui/Skeleton'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { formatDate, GAME_VERSIONS, validateFreeFireDetails } from '../lib/constants'
import { supabase } from '../lib/supabase'

export function AccountPage() {
  const {
    playerToken,
    playerProfile,
    isAdmin,
    loading: authLoading,
    savePlayerProfile,
    clearPlayerProfile,
  } = useAuth()
  const navigate = useNavigate()

  const [registrations, setRegistrations] = useState([])
  const [releasedMatches, setReleasedMatches] = useState({})
  const [loadingRegs, setLoadingRegs] = useState(true)

  const [editOpen, setEditOpen] = useState(false)
  const [ffUsername, setFfUsername] = useState('')
  const [ffUid, setFfUid] = useState('')
  const [gameVersion, setGameVersion] = useState('Free Fire MAX')
  const [phone, setPhone] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')

  useEffect(() => {
    if (!authLoading && !playerProfile?.ff_uid && !isAdmin) {
      navigate('/login?redirect=/account', { replace: true })
    }
  }, [authLoading, playerProfile, isAdmin, navigate])

  const loadMyTournaments = useCallback(async () => {
    if (!supabase || (!playerToken && !playerProfile?.ff_uid)) {
      setLoadingRegs(false)
      return
    }
    setLoadingRegs(true)

    const { data: regs } = await supabase.rpc('get_my_registrations', {
      p_player_token: playerToken || null,
      p_ff_uid: playerProfile?.ff_uid || null,
    })

    const regList = regs || []
    setRegistrations(regList)

    const confirmedTournamentIds = [
      ...new Set(regList.filter((r) => r.status === 'confirmed').map((r) => r.tournament_id)),
    ]

    if (confirmedTournamentIds.length > 0) {
      const matchResults = await Promise.all(
        confirmedTournamentIds.map((tId) =>
          supabase.rpc('get_released_matches_for_player', {
            p_tournament_id: tId,
            p_player_token: playerToken || null,
            p_ff_uid: playerProfile?.ff_uid || null,
          })
        )
      )

      const map = {}
      confirmedTournamentIds.forEach((tId, idx) => {
        const list = matchResults[idx]?.data || []
        if (list.length > 0) {
          map[tId] = list
        }
      })
      setReleasedMatches(map)
    } else {
      setReleasedMatches({})
    }

    setLoadingRegs(false)
  }, [playerToken, playerProfile?.ff_uid])

  useEffect(() => {
    loadMyTournaments()
  }, [loadMyTournaments])

  const openEditModal = () => {
    setFfUsername(playerProfile?.ff_username || '')
    setFfUid(playerProfile?.ff_uid || '')
    setGameVersion(playerProfile?.game_version || 'Free Fire MAX')
    setPhone(playerProfile?.phone || '')
    setFieldErrors({})
    setSaveError('')
    setEditOpen(true)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaveError('')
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
    setSaving(true)

    await savePlayerProfile({
      ...check.cleaned,
      phone: phone.trim(),
    })

    setSaving(false)
    setEditOpen(false)
  }

  const copyText = async (key, value) => {
    await navigator.clipboard?.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(''), 1600)
  }

  const handleClearProfile = async () => {
    await clearPlayerProfile()
    navigate('/', { replace: true })
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 pb-20 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#35D9E8]">
            Player Account
          </span>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-[#F5F7FF]">My Profile</h1>
        </div>
        <button
          type="button"
          onClick={handleClearProfile}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#151F30] border border-white/10 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/10 hover:border-red-500/30 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Switch Player
        </button>
      </div>

      {/* Player Identity Card */}
      <div className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4385FF]/15 border border-[#4385FF]/35 text-[#4385FF]">
              <Gamepad2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F5F7FF]">
                {playerProfile?.ff_username || 'Set Free Fire Username'}
              </h2>
              <p className="text-xs text-[#98A3B8] flex items-center gap-1.5 mt-0.5">
                <Phone className="h-3.5 w-3.5 text-[#35D9E8]" />
                {playerProfile?.phone || 'No contact number added'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4385FF]/15 border border-[#4385FF]/35 px-3 text-xs font-semibold text-[#F5F7FF] hover:bg-[#4385FF] transition-colors cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Profile
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl bg-[#080B12] border border-white/10 p-3">
            <span className="text-[11px] text-[#98A3B8] block">Free Fire UID</span>
            <span className="font-mono text-sm font-bold text-[#F5F7FF]">
              {playerProfile?.ff_uid || 'Not set'}
            </span>
          </div>
          <div className="rounded-xl bg-[#080B12] border border-white/10 p-3">
            <span className="text-[11px] text-[#98A3B8] block">Game Version</span>
            <span className="text-sm font-semibold text-[#F5F7FF]">
              {playerProfile?.game_version || 'Not set'}
            </span>
          </div>
          <div className="rounded-xl bg-[#080B12] border border-white/10 p-3 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-[#98A3B8] block">Tournaments Joined</span>
            <span className="font-display text-sm font-bold text-[#35D9E8]">
              {registrations.length}
            </span>
          </div>
        </div>

        {isAdmin && (
          <Link
            to="/admin"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#35D9E8]/15 border border-[#35D9E8]/35 text-xs font-semibold text-[#35D9E8] hover:bg-[#35D9E8]/25 transition-colors"
          >
            <Shield className="h-4 w-4" />
            Open Admin Panel
          </Link>
        )}
      </div>

      {/* My Tournaments & Registration History */}
      <section className="space-y-3" aria-labelledby="my-tournaments-heading">
        <h2
          id="my-tournaments-heading"
          className="font-display text-lg font-bold text-[#F5F7FF] flex items-center gap-2"
        >
          <Trophy className="h-5 w-5 text-[#4385FF]" />
          My Tournaments
        </h2>

        {loadingRegs ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        ) : registrations.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No tournament registrations yet"
            description="Explore open community tournaments and join with one tap."
            action={
              <Link
                to="/tournaments"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white"
              >
                Explore Tournaments
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => {
              const t = reg.tournament
              const matches = releasedMatches[reg.tournament_id] || []
              return (
                <div key={reg.id} className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#F5F7FF]">
                        {t?.title || 'Tournament'}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#98A3B8]">
                        <Calendar className="h-3.5 w-3.5 text-[#4385FF]" />
                        {t ? `${formatDate(t.tournament_date)} • ${t.start_time}` : 'Schedule TBA'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          reg.status === 'confirmed'
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-red-500/15 border-red-500/30 text-red-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {reg.status}
                      </span>
                      {t && <StatusBadge status={t.status} />}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#080B12] border border-white/10 px-3 py-2.5 text-xs">
                    <span className="text-[#98A3B8]">
                      Ref: <span className="font-mono text-[#35D9E8]">{reg.registration_ref}</span>
                    </span>
                    <span className="text-[#98A3B8]">
                      UID: <span className="font-mono text-[#F5F7FF]">{reg.ff_uid}</span>
                    </span>
                  </div>

                  {matches.length > 0 && (
                    <div className="space-y-2">
                      {matches.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl bg-[#35D9E8]/10 border border-[#35D9E8]/30 p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-[#35D9E8]">
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>{m.title} — Room Released</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => copyText(`id-${m.id}`, m.room_id)}
                              className="flex items-center justify-between rounded-lg bg-[#080B12] px-2.5 py-2 text-left cursor-pointer"
                            >
                              <span className="font-mono font-bold text-[#F5F7FF]">
                                ID: {m.room_id}
                              </span>
                              <Copy className="h-3.5 w-3.5 text-[#35D9E8]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => copyText(`pw-${m.id}`, m.room_password)}
                              className="flex items-center justify-between rounded-lg bg-[#080B12] px-2.5 py-2 text-left cursor-pointer"
                            >
                              <span className="font-mono font-bold text-[#F5F7FF]">
                                PW: {m.room_password}
                              </span>
                              <Copy className="h-3.5 w-3.5 text-[#35D9E8]" />
                            </button>
                          </div>
                          {(copiedKey === `id-${m.id}` || copiedKey === `pw-${m.id}`) && (
                            <span className="block text-[10px] text-emerald-300">Copied!</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {t && (
                    <div className="pt-1">
                      <Link
                        to={`/tournaments/${t.id}`}
                        className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#151F30] border border-white/10 text-xs font-semibold text-[#F5F7FF] hover:border-[#4385FF]/50 transition-colors"
                      >
                        View Tournament Details
                      </Link>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Free Fire Details"
        subtitle="Saved details pre-fill automatically when joining tournaments."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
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
              className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] focus:border-[#4385FF] focus:outline-none"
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
              className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] focus:border-[#4385FF] focus:outline-none"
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
                      : 'bg-[#080B12] border-white/10 text-[#98A3B8]'
                  }`}
                >
                  {ver}
                </button>
              ))}
            </div>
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
              className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] focus:border-[#4385FF] focus:outline-none"
            />
          </div>

          {saveError && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Details'
            )}
          </button>
        </form>
      </Modal>
    </div>
  )
}
