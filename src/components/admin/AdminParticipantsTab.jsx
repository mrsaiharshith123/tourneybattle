import { useMemo, useState } from 'react'
import { Download, Search, Trash2 } from 'lucide-react'
import { formatDateTime } from '../../lib/constants'
import { supabase } from '../../lib/supabase'

export function AdminParticipantsTab({ registrations, tournaments, onRefresh }) {
  const [search, setSearch] = useState('')
  const [tournamentFilter, setTournamentFilter] = useState('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return registrations.filter((r) => {
      if (tournamentFilter !== 'all' && r.tournament_id !== tournamentFilter) return false
      if (!q) return true
      return (
        r.ff_username?.toLowerCase().includes(q) ||
        r.ff_uid?.toLowerCase().includes(q) ||
        r.phone?.toLowerCase().includes(q) ||
        r.registration_ref?.toLowerCase().includes(q)
      )
    })
  }, [registrations, search, tournamentFilter])

  const exportCsv = () => {
    const headers = [
      'Registration Ref',
      'Tournament',
      'Username',
      'FF UID',
      'Game Version',
      'Phone',
      'Status',
      'Registered At',
    ]
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const rows = filtered.map((r) =>
      [
        r.registration_ref,
        r.tournaments?.title || r.tournament_id,
        r.ff_username,
        r.ff_uid,
        r.game_version,
        r.phone || '',
        r.status,
        r.created_at,
      ]
        .map(escapeCell)
        .join(',')
    )

    const csv = [headers.map(escapeCell).join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `royale-battle-participants-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const removeRegistration = async (id) => {
    if (!window.confirm('Remove this participant registration?')) return
    await supabase.from('tournament_registrations').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#F5F7FF]">
          Participants ({filtered.length})
        </h2>
        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#35D9E8]/15 border border-[#35D9E8]/35 px-4 text-xs font-semibold text-[#35D9E8] hover:bg-[#35D9E8]/25 disabled:opacity-50 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#98A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, UID, phone, or ref..."
            className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 pl-9 pr-3 text-xs text-[#F5F7FF] focus:border-[#4385FF] focus:outline-none"
          />
        </div>

        <select
          value={tournamentFilter}
          onChange={(e) => setTournamentFilter(e.target.value)}
          className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-xs text-[#F5F7FF]"
        >
          <option value="all">All Tournaments</option>
          {tournaments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="surface-card rounded-2xl p-6 text-center text-xs text-[#98A3B8]">
            No participants match the current filters.
          </div>
        ) : (
          filtered.map((r) => (
            <div
              key={r.id}
              className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-[#F5F7FF]">
                    {r.ff_username}
                  </span>
                  <span className="font-mono text-xs text-[#35D9E8]">UID: {r.ff_uid}</span>
                  <span className="rounded-full bg-[#080B12] border border-white/10 px-2 py-0.5 text-[10px] text-[#98A3B8]">
                    {r.game_version}
                  </span>
                </div>
                <p className="text-xs text-[#98A3B8]">
                  {r.tournaments?.title || 'Tournament'} • Ref:{' '}
                  <span className="font-mono text-[#F5F7FF]">{r.registration_ref}</span> • Phone:{' '}
                  {r.phone || 'N/A'}
                </p>
                <p className="text-[11px] text-[#98A3B8]/75">{formatDateTime(r.created_at)}</p>
              </div>

              <button
                type="button"
                onClick={() => removeRegistration(r.id)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-red-500/10 border border-red-500/25 px-3 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer self-start sm:self-center"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
