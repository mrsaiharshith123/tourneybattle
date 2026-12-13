import { useEffect, useMemo, useState } from 'react'
import { Search, Trophy } from 'lucide-react'
import { TournamentCard } from '../components/tournaments/TournamentCard'
import { EmptyState } from '../components/ui/EmptyState'
import { TournamentCardSkeleton } from '../components/ui/Skeleton'
import { getEffectiveTournamentStatus } from '../lib/constants'
import { fetchTournamentsWithCounts } from '../lib/queries'

const FILTERS = [
  { id: 'all', label: 'All Tournaments' },
  { id: 'registration_open', label: 'Registration Open' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
]

export function TournamentsPage() {
  const [tournaments, setTournaments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      const { tournaments: data, error: err } = await fetchTournamentsWithCounts()
      if (!active) return
      if (err) {
        setError(err.message || 'Failed to load tournaments.')
      } else {
        setTournaments(data)
      }
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tournaments.filter((t) => {
      const effective = getEffectiveTournamentStatus(t, t.registered_count)
      const matchesFilter =
        activeFilter === 'all'
          ? true
          : activeFilter === 'upcoming'
            ? effective === 'upcoming' || effective === 'registration_open' || effective === 'slots_full'
            : effective === activeFilter

      if (!matchesFilter) return false
      if (!q) return true
      return (
        t.title?.toLowerCase().includes(q) ||
        t.map?.toLowerCase().includes(q) ||
        t.game_mode?.toLowerCase().includes(q)
      )
    })
  }, [tournaments, activeFilter, search])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-16">
      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#35D9E8]">
          Community Arena
        </span>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
          Tournaments
        </h1>
        <p className="mt-1 text-sm text-[#98A3B8]">
          Browse free-entry Free Fire &amp; Free Fire MAX community tournaments.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="mb-6 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#98A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tournament title, map, or mode..."
            className="h-11 w-full rounded-xl bg-[#101725] border border-white/15 pl-10 pr-4 text-sm text-[#F5F7FF] placeholder:text-[#98A3B8]/60 focus:border-[#4385FF] focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`h-10 shrink-0 rounded-xl px-4 text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#4385FF] border-[#4385FF] text-white shadow-[0_4px_16px_rgba(67,133,255,0.3)]'
                    : 'bg-[#101725] border-white/10 text-[#98A3B8] hover:text-[#F5F7FF] hover:border-white/25'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TournamentCardSkeleton />
          <TournamentCardSkeleton />
          <TournamentCardSkeleton />
          <TournamentCardSkeleton />
          <TournamentCardSkeleton />
          <TournamentCardSkeleton />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No matching tournaments"
          description="Try switching your filter or clearing your search query."
          action={
            activeFilter !== 'all' || search ? (
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('all')
                  setSearch('')
                }}
                className="h-10 rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white cursor-pointer"
              >
                Reset Filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t, idx) => (
            <TournamentCard key={t.id} tournament={t} index={idx} />
          ))}
        </div>
      )}
    </div>
  )
}
