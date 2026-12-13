import { useEffect, useState } from 'react'
import { Award, Calendar, Crosshair, Medal, Trophy } from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { formatDate } from '../lib/constants'
import { supabase } from '../lib/supabase'

export function ResultsPage() {
  const [tournaments, setTournaments] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [results, setResults] = useState([])
  const [loadingTournaments, setLoadingTournaments] = useState(true)
  const [loadingResults, setLoadingResults] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) {
        setLoadingTournaments(false)
        return
      }
      setLoadingTournaments(true)
      const { data: publishedRows } = await supabase
        .from('match_results')
        .select('tournament_id')
        .eq('is_published', true)

      const tournamentIdsWithResults = [...new Set((publishedRows || []).map((r) => r.tournament_id))]

      const { data: tData } = await supabase
        .from('tournaments')
        .select('*')
        .or(
          tournamentIdsWithResults.length > 0
            ? `status.eq.completed,id.in.(${tournamentIdsWithResults.join(',')})`
            : 'status.eq.completed'
        )
        .order('tournament_date', { ascending: false })

      if (!active) return
      const list = tData || []
      setTournaments(list)
      if (list.length > 0) {
        setSelectedId(list[0].id)
      }
      setLoadingTournaments(false)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadResults() {
      if (!supabase || !selectedId) {
        setResults([])
        return
      }
      setLoadingResults(true)
      const { data } = await supabase
        .from('match_results')
        .select('*')
        .eq('tournament_id', selectedId)
        .eq('is_published', true)
        .order('rank', { ascending: true })

      if (!active) return
      setResults(data || [])
      setLoadingResults(false)
    }
    loadResults()
    return () => {
      active = false
    }
  }, [selectedId])

  const selectedTournament = tournaments.find((t) => t.id === selectedId)

  const getRankStyle = (rank) => {
    if (rank === 1) return 'bg-amber-400/15 text-amber-300 border-amber-400/40'
    if (rank === 2) return 'bg-slate-300/15 text-slate-200 border-slate-300/40'
    if (rank === 3) return 'bg-orange-400/15 text-orange-300 border-orange-400/40'
    return 'bg-[#080B12] text-[#98A3B8] border-white/10'
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 pb-20 space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#35D9E8]">
          Official Standings
        </span>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
          Tournament Results
        </h1>
        <p className="mt-1 text-sm text-[#98A3B8]">
          Verified final rankings, kill points, and placement points published by organisers.
        </p>
      </div>

      {loadingTournaments ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : tournaments.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No published results yet"
          description="Once community tournaments finish and organisers publish standings, results will appear here."
        />
      ) : (
        <>
          {/* Tournament Selector */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {tournaments.map((t) => {
              const active = t.id === selectedId
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`shrink-0 rounded-xl border px-4 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4385FF]/15 border-[#4385FF] text-[#F5F7FF]'
                      : 'bg-[#101725] border-white/10 text-[#98A3B8] hover:border-white/25'
                  }`}
                >
                  <span className="block text-xs font-semibold">{t.title}</span>
                  <span className="block text-[10px] text-[#98A3B8] mt-0.5">
                    {formatDate(t.tournament_date)} • {t.game_mode}
                  </span>
                </button>
              )
            })}
          </div>

          {selectedTournament && (
            <div className="surface-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5F7FF] flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-[#35D9E8]" />
                  {selectedTournament.title}
                </h2>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-[#98A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#4385FF]" />
                    {formatDate(selectedTournament.tournament_date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Crosshair className="h-3.5 w-3.5 text-[#35D9E8]" />
                    {selectedTournament.game_mode} • {selectedTournament.map}
                  </span>
                </div>
              </div>
            </div>
          )}

          {loadingResults ? (
            <div className="space-y-2.5">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={Medal}
              title="Results pending"
              description="Standings for this tournament have not been published yet."
            />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-2.5 sm:hidden">
                {results.map((r) => (
                  <div key={r.id} className="surface-card rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border font-display text-sm font-bold ${getRankStyle(
                            r.rank
                          )}`}
                        >
                          #{r.rank}
                        </span>
                        <div>
                          <p className="font-display text-sm font-bold text-[#F5F7FF]">
                            {r.player_or_team_name}
                          </p>
                          {r.ff_uid && (
                            <p className="text-[11px] font-mono text-[#98A3B8]">UID: {r.ff_uid}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] uppercase text-[#98A3B8]">Total</span>
                        <span className="font-display text-lg font-bold text-[#35D9E8]">
                          {r.total_points}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-[#080B12] px-3 py-1.5 flex justify-between">
                        <span className="text-[#98A3B8]">Kills</span>
                        <span className="font-semibold text-[#F5F7FF]">{r.kill_points}</span>
                      </div>
                      <div className="rounded-lg bg-[#080B12] px-3 py-1.5 flex justify-between">
                        <span className="text-[#98A3B8]">Placement</span>
                        <span className="font-semibold text-[#F5F7FF]">{r.placement_points}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block surface-card rounded-2xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 bg-[#080B12]/60 text-xs uppercase tracking-wider text-[#98A3B8]">
                    <tr>
                      <th className="px-5 py-3.5">Rank</th>
                      <th className="px-5 py-3.5">Player / Team</th>
                      <th className="px-5 py-3.5 text-right">Kill Pts</th>
                      <th className="px-5 py-3.5 text-right">Placement Pts</th>
                      <th className="px-5 py-3.5 text-right">Total Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {results.map((r) => (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-display text-xs font-bold ${getRankStyle(
                              r.rank
                            )}`}
                          >
                            #{r.rank}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#F5F7FF]">
                            {r.player_or_team_name}
                          </div>
                          {r.ff_uid && (
                            <div className="text-xs font-mono text-[#98A3B8]">UID: {r.ff_uid}</div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right font-medium text-[#F5F7FF]">
                          {r.kill_points}
                        </td>
                        <td className="px-5 py-3.5 text-right font-medium text-[#F5F7FF]">
                          {r.placement_points}
                        </td>
                        <td className="px-5 py-3.5 text-right font-display text-base font-bold text-[#35D9E8]">
                          {r.total_points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
