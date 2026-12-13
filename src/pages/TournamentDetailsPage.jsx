import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Crosshair,
  HelpCircle,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react'
import { JoinTournamentModal } from '../components/tournaments/JoinTournamentModal'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { StatusBadge } from '../components/ui/StatusBadge'
import { TournamentBanner } from '../components/ui/TournamentBanner'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatDateTime, getEffectiveTournamentStatus } from '../lib/constants'
import { fetchSingleTournamentWithCount } from '../lib/queries'
import { supabase } from '../lib/supabase'

export function TournamentDetailsPage() {
  const { id } = useParams()
  const { playerToken, playerProfile } = useAuth()

  const [tournament, setTournament] = useState(null)
  const [matches, setMatches] = useState([])
  const [roomSecrets, setRoomSecrets] = useState({})
  const [myRegistration, setMyRegistration] = useState(null)
  const [loading, setLoading] = useState(true)
  const [joinOpen, setJoinOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState(null)
  const [copiedKey, setCopiedKey] = useState('')

  const loadDetails = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const { tournament: tData } = await fetchSingleTournamentWithCount(id)
    setTournament(tData)

    if (supabase && tData) {
      const [publicMatchesRes, regsRes] = await Promise.all([
        supabase
          .from('public_matches')
          .select('*')
          .eq('tournament_id', id)
          .order('match_date', { ascending: true }),
        playerToken || playerProfile?.ff_uid
          ? supabase.rpc('get_my_registrations', {
              p_player_token: playerToken || null,
              p_ff_uid: playerProfile?.ff_uid || null,
            })
          : Promise.resolve({ data: [] }),
      ])

      const matchList = publicMatchesRes.data || []
      setMatches(matchList)

      const registration =
        (regsRes?.data || []).find((r) => r.tournament_id === id) || null
      setMyRegistration(registration)

      if (registration?.status === 'confirmed') {
        const { data: fullMatches } = await supabase.rpc('get_released_matches_for_player', {
          p_tournament_id: id,
          p_player_token: playerToken || null,
          p_ff_uid: playerProfile?.ff_uid || null,
        })

        if (fullMatches) {
          const map = {}
          for (const m of fullMatches) {
            map[m.id] = m
          }
          setRoomSecrets(map)
        }
      } else {
        setRoomSecrets({})
      }
    }
    setLoading(false)
  }, [id, playerToken, playerProfile?.ff_uid])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleJoinClick = () => {
    setJoinOpen(true)
  }

  const copyValue = async (key, text) => {
    if (!text) return
    await navigator.clipboard?.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(''), 1800)
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    )
  }

  if (!tournament) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <EmptyState
          title="Tournament not found"
          description="This tournament may have been removed or the link is incorrect."
          action={
            <Link
              to="/tournaments"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white"
            >
              Browse Tournaments
            </Link>
          }
        />
      </div>
    )
  }

  const registeredCount = tournament.registered_count ?? 0
  const availableSlots = Math.max(0, tournament.max_slots - registeredCount)
  const effectiveStatus = getEffectiveTournamentStatus(tournament, registeredCount)
  const canJoin = effectiveStatus === 'registration_open' && !myRegistration
  const faqs = Array.isArray(tournament.faqs) ? tournament.faqs : []

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 pb-28 md:pb-16">
      <Link
        to="/tournaments"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#98A3B8] hover:text-[#F5F7FF] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tournaments
      </Link>

      {/* Hero Banner Card */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="relative">
          <TournamentBanner
            bannerUrl={tournament.banner_url}
            title={tournament.title}
            map={tournament.map}
            gameMode={tournament.game_mode}
            className="h-48 sm:h-64"
          />
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <StatusBadge status={effectiveStatus} />
            <span className="rounded-full bg-emerald-500/20 border border-emerald-500/35 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
              Free Entry
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
              {tournament.title}
            </h1>
            {tournament.description && (
              <p className="mt-2 text-sm text-[#98A3B8] leading-relaxed">
                {tournament.description}
              </p>
            )}
          </div>

          {/* Key Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#080B12] border border-white/10 p-3">
              <span className="flex items-center gap-1.5 text-[11px] text-[#98A3B8]">
                <Crosshair className="h-3.5 w-3.5 text-[#35D9E8]" />
                Mode
              </span>
              <p className="mt-1 font-display text-sm font-bold text-[#F5F7FF]">
                {tournament.game_mode}
              </p>
            </div>
            <div className="rounded-xl bg-[#080B12] border border-white/10 p-3">
              <span className="flex items-center gap-1.5 text-[11px] text-[#98A3B8]">
                <MapPin className="h-3.5 w-3.5 text-[#4385FF]" />
                Map
              </span>
              <p className="mt-1 font-display text-sm font-bold text-[#F5F7FF]">
                {tournament.map}
              </p>
            </div>
            <div className="rounded-xl bg-[#080B12] border border-white/10 p-3">
              <span className="flex items-center gap-1.5 text-[11px] text-[#98A3B8]">
                <Calendar className="h-3.5 w-3.5 text-[#4385FF]" />
                Date &amp; Time
              </span>
              <p className="mt-1 font-display text-sm font-bold text-[#F5F7FF]">
                {formatDate(tournament.tournament_date)}
              </p>
              <p className="text-[11px] text-[#98A3B8]">{tournament.start_time}</p>
            </div>
            <div className="rounded-xl bg-[#080B12] border border-white/10 p-3">
              <span className="flex items-center gap-1.5 text-[11px] text-[#98A3B8]">
                <Users className="h-3.5 w-3.5 text-[#35D9E8]" />
                Available Slots
              </span>
              <p className="mt-1 font-display text-sm font-bold text-[#F5F7FF]">
                {availableSlots} / {tournament.max_slots}
              </p>
            </div>
          </div>

          {/* Registration Status or CTA (Desktop) */}
          {myRegistration ? (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-sm font-bold text-[#F5F7FF]">
                    You are registered ({myRegistration.status})
                  </p>
                  <p className="text-xs text-[#98A3B8] mt-0.5">
                    Ref: <span className="font-mono text-[#35D9E8]">{myRegistration.registration_ref}</span>{' '}
                    • {myRegistration.ff_username} (UID: {myRegistration.ff_uid})
                  </p>
                </div>
              </div>
              <Link
                to="/account"
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#151F30] border border-white/15 px-4 text-xs font-semibold text-[#F5F7FF] hover:border-[#4385FF]/50"
              >
                My Tournaments
              </Link>
            </div>
          ) : (
            <div className="hidden md:block">
              <button
                type="button"
                disabled={!canJoin}
                onClick={handleJoinClick}
                className="h-12 w-full rounded-xl bg-[#4385FF] text-sm font-bold tracking-wide text-white shadow-[0_6px_24px_rgba(67,133,255,0.35)] hover:bg-[#3475F0] disabled:bg-[#151F30] disabled:text-[#98A3B8] disabled:shadow-none transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {canJoin
                  ? 'JOIN TOURNAMENT (FREE)'
                  : effectiveStatus === 'slots_full'
                    ? 'SLOTS FULL'
                    : effectiveStatus === 'completed'
                      ? 'TOURNAMENT COMPLETED'
                      : effectiveStatus === 'cancelled'
                        ? 'TOURNAMENT CANCELLED'
                        : 'REGISTRATION CLOSED'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Format, Deadline & Organiser */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="surface-card rounded-2xl p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#98A3B8]">
            Match Format
          </span>
          <p className="mt-1.5 text-sm font-semibold text-[#F5F7FF]">
            {tournament.match_format || 'Battle Royale'}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#98A3B8]">
            Registration Deadline
          </span>
          <p className="mt-1.5 text-sm font-semibold text-[#F5F7FF]">
            {tournament.registration_deadline
              ? formatDateTime(tournament.registration_deadline)
              : 'Until slots are full'}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#98A3B8]">
            Organiser
          </span>
          <p className="mt-1.5 text-sm font-semibold text-[#F5F7FF] flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-[#35D9E8]" />
            {tournament.organiser_name || 'Royale Battle Community'}
          </p>
          {tournament.organiser_contact && (
            <p className="mt-0.5 text-xs text-[#98A3B8]">{tournament.organiser_contact}</p>
          )}
        </div>
      </div>

      {/* Match Information Section */}
      <section className="mt-6 space-y-3" aria-labelledby="match-info-heading">
        <h2
          id="match-info-heading"
          className="font-display text-lg sm:text-xl font-bold text-[#F5F7FF] flex items-center gap-2"
        >
          <KeyRound className="h-5 w-5 text-[#35D9E8]" />
          Match Information
        </h2>

        {matches.length === 0 ? (
          <div className="surface-card rounded-2xl p-5 text-sm text-[#98A3B8]">
            Match schedule and room instructions will be posted here by the organiser.
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((m) => {
              const secret = roomSecrets[m.id]
              return (
                <div key={m.id} className="surface-card rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#F5F7FF]">
                        {m.title}
                      </h3>
                      <p className="text-xs text-[#98A3B8] mt-0.5">
                        {tournament.title} • {m.map}
                      </p>
                    </div>
                    <StatusBadge status={m.status} type="match" />
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-[#98A3B8]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#4385FF]" />
                      {formatDate(m.match_date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#35D9E8]" />
                      {m.match_time}
                    </span>
                  </div>

                  {m.instructions && (
                    <div className="rounded-xl bg-[#080B12] border border-white/10 p-3 text-xs text-[#98A3B8] leading-relaxed whitespace-pre-line">
                      {m.instructions}
                    </div>
                  )}

                  {/* Restricted Room ID & Password */}
                  {myRegistration?.status === 'confirmed' && secret?.is_room_released ? (
                    <div className="rounded-xl bg-[#35D9E8]/10 border border-[#35D9E8]/30 p-4 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#35D9E8]">
                        Room Credentials Released
                      </p>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="flex items-center justify-between rounded-xl bg-[#080B12] border border-white/10 px-3 py-2.5">
                          <div>
                            <span className="block text-[10px] text-[#98A3B8]">ROOM ID</span>
                            <span className="font-mono text-sm font-bold text-[#F5F7FF]">
                              {secret.room_id}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyValue(`id-${m.id}`, secret.room_id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#151F30] px-2.5 py-1.5 text-[11px] font-medium text-[#35D9E8] cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedKey === `id-${m.id}` ? 'Copied' : 'Copy'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-[#080B12] border border-white/10 px-3 py-2.5">
                          <div>
                            <span className="block text-[10px] text-[#98A3B8]">PASSWORD</span>
                            <span className="font-mono text-sm font-bold text-[#F5F7FF]">
                              {secret.room_password}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyValue(`pw-${m.id}`, secret.room_password)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#151F30] px-2.5 py-1.5 text-[11px] font-medium text-[#35D9E8] cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedKey === `pw-${m.id}` ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 rounded-xl bg-[#080B12]/80 border border-white/10 p-3 text-xs text-[#98A3B8]">
                      <Lock className="h-4 w-4 text-[#4385FF] shrink-0" />
                      <span>
                        {myRegistration?.status === 'confirmed'
                          ? 'Room ID and password will appear here once released by the administrator.'
                          : 'Room ID and password are visible only to registered participants after release.'}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Rules */}
      <section className="mt-6 surface-card rounded-2xl p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-[#F5F7FF] flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#4385FF]" />
          Tournament Rules
        </h2>
        <div className="text-xs sm:text-sm text-[#98A3B8] leading-relaxed whitespace-pre-line">
          {tournament.rules ||
            '1. Fair play is mandatory. Any form of hacking, teaming, or emulator abuse results in immediate disqualification.\n2. Players must join the custom room 10 minutes before the scheduled start time.\n3. Only registered Free Fire UIDs are allowed inside the match room.'}
        </div>
      </section>

      {/* FAQs */}
      {faqs.length > 0 && (
        <section className="mt-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#F5F7FF] flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#35D9E8]" />
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={idx} className="surface-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#F5F7FF] cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#98A3B8] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/10 px-5 py-3.5 text-xs sm:text-sm text-[#98A3B8] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Sticky Mobile Join Bar */}
      {!myRegistration && (
        <div className="md:hidden fixed bottom-16 left-0 right-0 z-30 border-t border-white/10 bg-[#080B12]/95 backdrop-blur-xl px-4 py-3">
          <button
            type="button"
            disabled={!canJoin}
            onClick={handleJoinClick}
            className="h-12 w-full rounded-xl bg-[#4385FF] text-sm font-bold tracking-wide text-white shadow-[0_6px_24px_rgba(67,133,255,0.4)] hover:bg-[#3475F0] disabled:bg-[#151F30] disabled:text-[#98A3B8] disabled:shadow-none cursor-pointer disabled:cursor-not-allowed"
          >
            {canJoin
              ? 'JOIN TOURNAMENT (FREE)'
              : effectiveStatus === 'slots_full'
                ? 'SLOTS FULL'
                : effectiveStatus === 'completed'
                  ? 'COMPLETED'
                  : effectiveStatus === 'cancelled'
                    ? 'CANCELLED'
                    : 'REGISTRATION CLOSED'}
          </button>
        </div>
      )}

      <JoinTournamentModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        tournament={tournament}
        onSuccess={() => {
          loadDetails()
        }}
      />
    </div>
  )
}
