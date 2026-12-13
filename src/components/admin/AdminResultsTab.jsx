import { useEffect, useState } from 'react'
import { CheckCircle2, Plus, Send, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export function AdminResultsTab({ tournaments, registrations }) {
  const [selectedTournamentId, setSelectedTournamentId] = useState(tournaments[0]?.id || '')
  const [results, setResults] = useState([])
  const [rank, setRank] = useState(1)
  const [playerName, setPlayerName] = useState('')
  const [ffUid, setFfUid] = useState('')
  const [killPoints, setKillPoints] = useState(0)
  const [placementPoints, setPlacementPoints] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!selectedTournamentId && tournaments.length > 0) {
      setSelectedTournamentId(tournaments[0].id)
    }
  }, [tournaments, selectedTournamentId])

  const loadResults = async (tId) => {
    if (!supabase || !tId) return
    const { data } = await supabase
      .from('match_results')
      .select('*')
      .eq('tournament_id', tId)
      .order('rank', { ascending: true })
    setResults(data || [])
    setRank((data?.length || 0) + 1)
  }

  useEffect(() => {
    if (selectedTournamentId) {
      loadResults(selectedTournamentId)
    }
  }, [selectedTournamentId])

  const addResult = async (e) => {
    e.preventDefault()
    if (!selectedTournamentId || !playerName.trim()) return
    setSaving(true)

    await supabase.from('match_results').insert({
      tournament_id: selectedTournamentId,
      rank: Number(rank),
      player_or_team_name: playerName.trim(),
      ff_uid: ffUid.trim() || null,
      kill_points: Number(killPoints) || 0,
      placement_points: Number(placementPoints) || 0,
      is_published: results.some((r) => r.is_published),
    })

    setPlayerName('')
    setFfUid('')
    setKillPoints(0)
    setPlacementPoints(0)
    setSaving(false)
    await loadResults(selectedTournamentId)
  }

  const publishResults = async () => {
    if (!selectedTournamentId || results.length === 0) return
    await supabase
      .from('match_results')
      .update({ is_published: true })
      .eq('tournament_id', selectedTournamentId)

    // Notify confirmed participants of this tournament
    const tournament = tournaments.find((t) => t.id === selectedTournamentId)
    const confirmedRegs = registrations.filter(
      (r) =>
        r.tournament_id === selectedTournamentId &&
        r.status === 'confirmed' &&
        (r.user_id || r.player_token)
    )
    if (confirmedRegs.length > 0) {
      await supabase.from('notifications').insert(
        confirmedRegs.map((r) => ({
          user_id: r.user_id || null,
          player_token: r.player_token || null,
          tournament_id: selectedTournamentId,
          type: 'results_published',
          title: 'Results Published',
          message: `Final standings for "${tournament?.title || 'Tournament'}" are now live on the Results page.`,
        }))
      )
    }

    await loadResults(selectedTournamentId)
  }

  const deleteResult = async (id) => {
    await supabase.from('match_results').delete().eq('id', id)
    await loadResults(selectedTournamentId)
  }

  const totalPreview = (Number(killPoints) || 0) + (Number(placementPoints) || 0)
  const isAllPublished = results.length > 0 && results.every((r) => r.is_published)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#F5F7FF]">Results Management</h2>
        {results.length > 0 && (
          <button
            type="button"
            onClick={publishResults}
            disabled={isAllPublished}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/35 px-4 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-60 cursor-pointer"
          >
            {isAllPublished ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Published
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Publish Results
              </>
            )}
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs text-[#98A3B8] mb-1.5">Select Tournament</label>
        <select
          value={selectedTournamentId}
          onChange={(e) => setSelectedTournamentId(e.target.value)}
          className="h-11 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
        >
          {tournaments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title} ({t.status})
            </option>
          ))}
        </select>
      </div>

      {/* Add Ranking Row */}
      <form onSubmit={addResult} className="surface-card rounded-2xl p-4 space-y-3 text-xs">
        <h3 className="font-display text-sm font-bold text-[#F5F7FF]">Add Ranking Entry</h3>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-[#98A3B8] mb-1">Rank *</label>
            <input
              type="number"
              min={1}
              required
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-[#98A3B8] mb-1">Player / Team Name *</label>
            <input
              required
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="e.g. Squad Alpha"
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>
          <div>
            <label className="block text-[#98A3B8] mb-1">FF UID</label>
            <input
              value={ffUid}
              onChange={(e) => setFfUid(e.target.value)}
              placeholder="Optional"
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>
          <div>
            <label className="block text-[#98A3B8] mb-1">Kill Pts</label>
            <input
              type="number"
              min={0}
              value={killPoints}
              onChange={(e) => setKillPoints(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>
          <div>
            <label className="block text-[#98A3B8] mb-1">Place Pts</label>
            <input
              type="number"
              min={0}
              value={placementPoints}
              onChange={(e) => setPlacementPoints(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-[#98A3B8]">
            Calculated Total:{' '}
            <strong className="font-display text-sm text-[#35D9E8]">{totalPreview} pts</strong>
          </span>
          <button
            type="submit"
            disabled={saving || !selectedTournamentId}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white hover:bg-[#3475F0] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </form>

      {/* Current Entries */}
      <div className="space-y-2">
        {results.map((r) => (
          <div
            key={r.id}
            className="surface-card rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-3">
              <span className="font-display text-sm font-bold text-[#35D9E8]">#{r.rank}</span>
              <div>
                <span className="font-semibold text-[#F5F7FF]">{r.player_or_team_name}</span>
                <span className="block text-[11px] text-[#98A3B8]">
                  Kills: {r.kill_points} • Placement: {r.placement_points} • Total:{' '}
                  <strong className="text-[#F5F7FF]">{r.total_points}</strong>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  r.is_published
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {r.is_published ? 'Published' : 'Draft'}
              </span>
              <button
                type="button"
                onClick={() => deleteResult(r.id)}
                className="p-1.5 text-red-300 hover:bg-red-500/15 rounded-lg cursor-pointer"
                aria-label="Delete result row"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
