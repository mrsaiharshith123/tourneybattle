import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Calendar,
  ChevronRight,
  Crosshair,
  Gamepad2,
  Megaphone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { TournamentCard } from '../components/tournaments/TournamentCard'
import { EmptyState } from '../components/ui/EmptyState'
import { TournamentCardSkeleton } from '../components/ui/Skeleton'
import { StatusBadge } from '../components/ui/StatusBadge'
import { TournamentBanner } from '../components/ui/TournamentBanner'
import { formatDate, getEffectiveTournamentStatus } from '../lib/constants'
import { fetchTournamentsWithCounts } from '../lib/queries'
import { supabase } from '../lib/supabase'

const GUIDE_STEPS = [
  {
    step: '01',
    icon: Smartphone,
    title: 'Pick a Tournament',
    desc: 'Browse open Free Fire & Free Fire MAX Solo, Duo, or Squad community matches.',
  },
  {
    step: '02',
    icon: Gamepad2,
    title: 'Save Free Fire ID',
    desc: 'Add your Free Fire username, UID, and game version once for instant future entries.',
  },
  {
    step: '03',
    icon: Crosshair,
    title: 'Join Free Tournament',
    desc: 'Pick a Solo, Duo, or Squad match and reserve your slot in one tap.',
  },
  {
    step: '04',
    icon: ShieldCheck,
    title: 'Get Room Details',
    desc: 'View Room ID & password inside Match Info once released by the organiser.',
  },
]

export function HomePage() {
  const prefersReduced = useReducedMotion()
  const [tournaments, setTournaments] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function loadHomeData() {
      setLoading(true)
      const [tRes, aRes] = await Promise.all([
        fetchTournamentsWithCounts(),
        supabase
          ? supabase
              .from('announcements')
              .select('*')
              .order('is_pinned', { ascending: false })
              .order('created_at', { ascending: false })
              .limit(4)
          : Promise.resolve({ data: [] }),
      ])

      if (!active) return
      setTournaments(tRes.tournaments || [])
      if (aRes?.data) setAnnouncements(aRes.data)
      setLoading(false)
    }
    loadHomeData()
    return () => {
      active = false
    }
  }, [])

  const featuredTournament =
    tournaments.find(
      (t) =>
        t.is_featured &&
        !['completed', 'cancelled'].includes(getEffectiveTournamentStatus(t, t.registered_count))
    ) ||
    tournaments.find(
      (t) => getEffectiveTournamentStatus(t, t.registered_count) === 'registration_open'
    ) ||
    null

  const upcomingTournaments = tournaments
    .filter((t) => {
      const st = getEffectiveTournamentStatus(t, t.registered_count)
      return ['registration_open', 'upcoming', 'slots_full', 'live'].includes(st)
    })
    .slice(0, 3)

  const completedTournaments = tournaments
    .filter((t) => getEffectiveTournamentStatus(t, t.registered_count) === 'completed')
    .slice(0, 3)

  return (
    <div className="pb-14">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10 bg-tactical-grid">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#4385FF]/10 via-transparent to-[#080B12]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.45 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#151F30]/90 border border-[#4385FF]/35 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#35D9E8] mb-5">
              <Sparkles className="h-3.5 w-3.5" />
              Free-Entry Community Tournaments
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#F5F7FF] leading-[1.06]">
              ENTER THE{' '}
              <span className="bg-gradient-to-r from-[#4385FF] to-[#35D9E8] bg-clip-text text-transparent">
                ARENA.
              </span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#98A3B8] leading-relaxed max-w-xl">
              Find your squad. Discover tournaments. Show what you&apos;re capable of.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Link
                to="/tournaments"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#4385FF] px-6 text-sm font-semibold text-white shadow-[0_6px_28px_rgba(67,133,255,0.4)] hover:bg-[#3475F0] transition-colors"
              >
                <span>Explore Tournaments</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#151F30] border border-white/15 px-6 text-sm font-semibold text-[#F5F7FF] hover:border-[#35D9E8]/50 transition-colors"
              >
                How It Works
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14 pt-10">
        {/* Featured Tournament */}
        {featuredTournament && (
          <section aria-labelledby="featured-heading">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="featured-heading"
                className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FF] flex items-center gap-2"
              >
                <Trophy className="h-5 w-5 text-[#35D9E8]" />
                Featured Tournament
              </h2>
            </div>

            <div className="surface-card rounded-2xl overflow-hidden grid md:grid-cols-5">
              <div className="md:col-span-2">
                <TournamentBanner
                  bannerUrl={featuredTournament.banner_url}
                  title={featuredTournament.title}
                  map={featuredTournament.map}
                  gameMode={featuredTournament.game_mode}
                  className="h-48 md:h-full min-h-[200px]"
                />
              </div>
              <div className="md:col-span-3 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <StatusBadge
                      status={getEffectiveTournamentStatus(
                        featuredTournament,
                        featuredTournament.registered_count
                      )}
                    />
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                      Free Entry
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FF]">
                    {featuredTournament.title}
                  </h3>
                  {featuredTournament.description && (
                    <p className="mt-2 text-sm text-[#98A3B8] line-clamp-2">
                      {featuredTournament.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#4385FF]" />
                    {formatDate(featuredTournament.tournament_date)} •{' '}
                    {featuredTournament.start_time}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-[#35D9E8]" />
                    {Math.max(
                      0,
                      featuredTournament.max_slots - (featuredTournament.registered_count || 0)
                    )}{' '}
                    / {featuredTournament.max_slots} slots available
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Link
                    to={`/tournaments/${featuredTournament.id}`}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#4385FF] px-5 text-sm font-semibold text-white hover:bg-[#3475F0] transition-colors"
                  >
                    View &amp; Join
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Upcoming Tournaments */}
        <section aria-labelledby="upcoming-heading">
          <div className="flex items-center justify-between mb-5">
            <h2
              id="upcoming-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FF]"
            >
              Upcoming Tournaments
            </h2>
            <Link
              to="/tournaments"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#4385FF] hover:text-[#35D9E8] transition-colors"
            >
              View All
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TournamentCardSkeleton />
              <TournamentCardSkeleton />
              <TournamentCardSkeleton />
            </div>
          ) : upcomingTournaments.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No upcoming tournaments right now"
              description="New community Free Fire tournaments are announced regularly. Check back soon or browse completed results."
              action={
                <Link
                  to="/results"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#151F30] border border-white/15 px-4 text-xs font-semibold text-[#F5F7FF] hover:border-[#4385FF]/50"
                >
                  View Past Results
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingTournaments.map((t, idx) => (
                <TournamentCard key={t.id} tournament={t} index={idx} />
              ))}
            </div>
          )}
        </section>

        {/* Recently Completed */}
        {completedTournaments.length > 0 && (
          <section aria-labelledby="completed-heading">
            <div className="flex items-center justify-between mb-5">
              <h2
                id="completed-heading"
                className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FF] flex items-center gap-2"
              >
                <Award className="h-5 w-5 text-[#4385FF]" />
                Recently Completed
              </h2>
              <Link
                to="/results"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#4385FF] hover:text-[#35D9E8] transition-colors"
              >
                All Results
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {completedTournaments.map((t, idx) => (
                <TournamentCard key={t.id} tournament={t} index={idx} />
              ))}
            </div>
          </section>
        )}

        {/* Participation Guide */}
        <section id="how-it-works" aria-labelledby="guide-heading" className="scroll-mt-20">
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#35D9E8]">
              Participation Guide
            </span>
            <h2
              id="guide-heading"
              className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#F5F7FF]"
            >
              How Royale Battle Works
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GUIDE_STEPS.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.step} className="surface-card rounded-2xl p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4385FF]/15 border border-[#4385FF]/30 text-[#4385FF]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-xs font-bold text-[#98A3B8]/60">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#F5F7FF]">{item.title}</h3>
                  <p className="text-xs text-[#98A3B8] leading-relaxed">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Community Highlights / Announcements */}
        <section aria-labelledby="highlights-heading">
          <div className="flex items-center justify-between mb-5">
            <h2
              id="highlights-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FF] flex items-center gap-2"
            >
              <Megaphone className="h-5 w-5 text-[#35D9E8]" />
              Community Highlights
            </h2>
          </div>

          {announcements.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-sm text-[#98A3B8]">
              Official community announcements, rule updates, and match highlights will appear here.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {announcements.map((a) => (
                <article key={a.id} className="surface-card rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#4385FF]/15 border border-[#4385FF]/30 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#7AA8FF]">
                      {a.category}
                    </span>
                    <span className="text-[11px] text-[#98A3B8]">{formatDate(a.created_at)}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#F5F7FF]">{a.title}</h3>
                  <p className="text-xs sm:text-sm text-[#98A3B8] leading-relaxed whitespace-pre-line">
                    {a.content}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
