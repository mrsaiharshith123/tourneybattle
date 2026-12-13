import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Edit3, Gamepad2, Loader2, ShieldAlert, Ticket } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { formatDate, GAME_VERSIONS, validateFreeFireDetails } from '../../lib/constants'
import { supabase } from '../../lib/supabase'
import { Modal } from '../ui/Modal'

export function JoinTournamentModal({ open, onClose, tournament, onSuccess }) {
  const { playerToken, playerProfile, savePlayerProfile, refreshNotifications } = useAuth()

  const hasSavedDetails = Boolean(
    playerProfile?.ff_username && playerProfile?.ff_uid && playerProfile?.game_version
  )

  const [step, setStep] = useState('details') // 'details' | 'confirm' | 'success'
  const [ffUsername, setFfUsername] = useState('')
  const [ffUid, setFfUid] = useState('')
  const [gameVersion, setGameVersion] = useState('Free Fire MAX')
  const [phone, setPhone] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [registrationResult, setRegistrationResult] = useState(null)

  useEffect(() => {
    if (!open) return
    setSubmitError('')
    setFieldErrors({})
    setRegistrationResult(null)
    setFfUsername(playerProfile?.ff_username || '')
    setFfUid(playerProfile?.ff_uid || '')
    setGameVersion(playerProfile?.game_version || 'Free Fire MAX')
    setPhone(playerProfile?.phone || '')
    setStep(hasSavedDetails ? 'confirm' : 'details')
  }, [open, playerProfile, hasSavedDetails])

  const handleContinueToConfirm = (e) => {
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
    setFfUsername(check.cleaned.ff_username)
    setFfUid(check.cleaned.ff_uid)
    setStep('confirm')
  }

  const handleConfirmJoin = async () => {
    if (!supabase || !tournament) return
    setSubmitting(true)
    setSubmitError('')

    const { data, error } = await supabase.rpc('register_for_tournament', {
      p_tournament_id: tournament.id,
      p_ff_username: ffUsername.trim(),
      p_ff_uid: ffUid.trim(),
      p_game_version: gameVersion,
      p_phone: phone.trim() || null,
      p_player_token: playerToken || null,
    })

    setSubmitting(false)

    if (error) {
      setSubmitError(error.message || 'Unable to complete registration. Please try again.')
      return
    }

    await savePlayerProfile({
      ff_username: ffUsername.trim(),
      ff_uid: ffUid.trim(),
      game_version: gameVersion,
      phone: phone.trim(),
    })

    setRegistrationResult(data)
    setStep('success')
    await refreshNotifications()
    onSuccess?.(data)
  }

  if (!tournament) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        step === 'details'
          ? 'Player Identity'
          : step === 'confirm'
            ? 'Confirm Registration'
            : 'Registration Confirmed'
      }
      subtitle={tournament.title}
    >
      {step === 'details' && (
        <form onSubmit={handleContinueToConfirm} className="space-y-4">
          <div className="rounded-xl bg-[#4385FF]/10 border border-[#4385FF]/25 p-3 text-xs text-[#98A3B8] flex gap-2.5">
            <ShieldAlert className="h-4 w-4 text-[#35D9E8] shrink-0 mt-0.5" />
            <p>
              Enter your exact in-game Free Fire details. We never ask for your game password.
            </p>
          </div>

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
              className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/50 focus:border-[#4385FF] focus:outline-none"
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
              className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/50 focus:border-[#4385FF] focus:outline-none"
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
              className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3.5 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/50 focus:border-[#4385FF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="h-12 w-full rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] transition-colors cursor-pointer"
          >
            Continue to Confirmation
          </button>
        </form>
      )}

      {step === 'confirm' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#151F30] border border-white/10 p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#35D9E8]">
                Tournament Summary
              </span>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Free Entry
              </span>
            </div>
            <p className="font-display font-bold text-[#F5F7FF]">{tournament.title}</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#98A3B8]">
              <div>
                Mode: <span className="text-[#F5F7FF]">{tournament.game_mode}</span>
              </div>
              <div>
                Map: <span className="text-[#F5F7FF]">{tournament.map}</span>
              </div>
              <div>
                Date: <span className="text-[#F5F7FF]">{formatDate(tournament.tournament_date)}</span>
              </div>
              <div>
                Time: <span className="text-[#F5F7FF]">{tournament.start_time}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#080B12] border border-white/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#98A3B8]">
                <Gamepad2 className="h-3.5 w-3.5 text-[#4385FF]" />
                Player Details
              </span>
              <button
                type="button"
                onClick={() => setStep('details')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4385FF] hover:underline cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div>
                <span className="text-[#98A3B8] block">Username</span>
                <span className="font-semibold text-[#F5F7FF]">{ffUsername}</span>
              </div>
              <div>
                <span className="text-[#98A3B8] block">Free Fire UID</span>
                <span className="font-semibold text-[#F5F7FF]">{ffUid}</span>
              </div>
              <div>
                <span className="text-[#98A3B8] block">Version</span>
                <span className="font-semibold text-[#F5F7FF]">{gameVersion}</span>
              </div>
              <div>
                <span className="text-[#98A3B8] block">Contact</span>
                <span className="font-semibold text-[#F5F7FF]">{phone || 'Not provided'}</span>
              </div>
            </div>
          </div>

          {submitError && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmJoin}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirming Slot...
              </>
            ) : (
              'Confirm & Join Tournament'
            )}
          </button>
        </div>
      )}

      {step === 'success' && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-[#F5F7FF]">You&apos;re In!</h3>
            <p className="mt-1 text-xs text-[#98A3B8]">
              Your slot is reserved. Room ID &amp; password will appear here and in My Tournaments
              once released by the organiser.
            </p>
          </div>

          <div className="rounded-2xl bg-[#080B12] border border-white/10 p-4 text-left space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="inline-flex items-center gap-1.5 text-[#98A3B8]">
                <Ticket className="h-3.5 w-3.5 text-[#35D9E8]" />
                Reference
              </span>
              <span className="font-mono font-bold text-[#35D9E8]">
                {registrationResult?.registration_ref}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#98A3B8]">Tournament</span>
              <span className="font-medium text-[#F5F7FF] text-right">{tournament.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#98A3B8]">Player Username</span>
              <span className="font-medium text-[#F5F7FF]">{registrationResult?.ff_username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#98A3B8]">Player UID</span>
              <span className="font-medium text-[#F5F7FF]">{registrationResult?.ff_uid}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#98A3B8]">Schedule</span>
              <span className="font-medium text-[#F5F7FF]">
                {formatDate(tournament.tournament_date)} • {tournament.start_time}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#98A3B8]">Status</span>
              <span className="font-semibold text-emerald-400 uppercase">
                {registrationResult?.status || 'Confirmed'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl bg-[#151F30] border border-white/10 text-xs font-semibold text-[#F5F7FF] hover:bg-white/10 transition-colors cursor-pointer"
            >
              Done
            </button>
            <Link
              to="/account"
              onClick={onClose}
              className="flex h-11 items-center justify-center rounded-xl bg-[#4385FF] text-xs font-semibold text-white hover:bg-[#3475F0] transition-colors"
            >
              My Tournaments
            </Link>
          </div>
        </div>
      )}
    </Modal>
  )
}
