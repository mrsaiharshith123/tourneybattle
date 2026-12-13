import { useState } from 'react'
import { Edit3, KeyRound, Plus, Send, Trash2 } from 'lucide-react'
import { FREE_FIRE_MAPS, formatDate } from '../../lib/constants'
import { supabase } from '../../lib/supabase'
import { Modal } from '../ui/Modal'
import { StatusBadge } from '../ui/StatusBadge'

const EMPTY_MATCH = {
  tournament_id: '',
  title: 'Match 1 — Lobby A',
  map: 'Bermuda',
  match_date: '',
  match_time: '19:30 IST',
  status: 'scheduled',
  instructions: 'Join custom room 10 minutes before match start. Keep your mic muted in lobby.',
  room_id: '',
  room_password: '',
  is_room_released: false,
}

export function AdminMatchesTab({ matches, tournaments, onRefresh }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_MATCH)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const openCreate = () => {
    setEditingId(null)
    setForm({
      ...EMPTY_MATCH,
      tournament_id: tournaments[0]?.id || '',
      match_date: tournaments[0]?.tournament_date || '',
    })
    setError('')
    setModalOpen(true)
  }

  const openEdit = (m) => {
    setEditingId(m.id)
    setForm({
      tournament_id: m.tournament_id,
      title: m.title,
      map: m.map,
      match_date: m.match_date,
      match_time: m.match_time,
      status: m.status,
      instructions: m.instructions || '',
      room_id: m.room_id || '',
      room_password: m.room_password || '',
      is_room_released: Boolean(m.is_room_released),
    })
    setError('')
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.tournament_id) {
      setError('Select a tournament.')
      return
    }
    setSaving(true)

    const payload = {
      tournament_id: form.tournament_id,
      title: form.title.trim(),
      map: form.map,
      match_date: form.match_date,
      match_time: form.match_time.trim(),
      status: form.status,
      instructions: form.instructions.trim() || null,
      room_id: form.room_id.trim() || null,
      room_password: form.room_password.trim() || null,
      is_room_released: form.is_room_released,
    }

    const res = editingId
      ? await supabase.from('matches').update(payload).eq('id', editingId)
      : await supabase.from('matches').insert(payload)

    setSaving(false)
    if (res.error) {
      setError(res.error.message)
      return
    }

    setModalOpen(false)
    onRefresh()
  }

  const releaseRoom = async (m) => {
    if (!m.room_id || !m.room_password) {
      alert('Please edit this match and add Room ID and Password before releasing.')
      return
    }
    await supabase
      .from('matches')
      .update({ is_room_released: true, status: 'room_released' })
      .eq('id', m.id)
    onRefresh()
  }

  const deleteMatch = async (id) => {
    if (!window.confirm('Delete this match?')) return
    await supabase.from('matches').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#F5F7FF]">Matches ({matches.length})</h2>
        <button
          type="button"
          onClick={openCreate}
          disabled={tournaments.length === 0}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white hover:bg-[#3475F0] disabled:opacity-50 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Match
        </button>
      </div>

      <div className="space-y-3">
        {matches.map((m) => (
          <div key={m.id} className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#F5F7FF]">{m.title}</h3>
                <p className="text-xs text-[#98A3B8] mt-0.5">
                  {m.tournaments?.title || 'Tournament'} • {m.map} • {formatDate(m.match_date)}{' '}
                  ({m.match_time})
                </p>
              </div>
              <StatusBadge status={m.status} type="match" />
            </div>

            <div className="rounded-xl bg-[#080B12] border border-white/10 p-3 text-xs flex flex-wrap gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#98A3B8]">
                <KeyRound className="h-3.5 w-3.5 text-[#35D9E8]" />
                Room ID: <strong className="font-mono text-[#F5F7FF]">{m.room_id || 'Not set'}</strong>
              </span>
              <span className="text-[#98A3B8]">
                Password:{' '}
                <strong className="font-mono text-[#F5F7FF]">{m.room_password || 'Not set'}</strong>
              </span>
              <span className={m.is_room_released ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                {m.is_room_released ? 'Released to participants' : 'Hidden from participants'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openEdit(m)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#080B12] border border-white/10 px-3 text-xs font-medium text-[#F5F7FF] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#4385FF]" />
                Edit / Set Room
              </button>

              {!m.is_room_released && (
                <button
                  type="button"
                  onClick={() => releaseRoom(m)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#35D9E8]/15 border border-[#35D9E8]/35 px-3 text-xs font-semibold text-[#35D9E8] hover:bg-[#35D9E8]/25 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Release Room Details
                </button>
              )}

              <button
                type="button"
                onClick={() => deleteMatch(m.id)}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-red-500/10 border border-red-500/25 px-3 text-xs font-medium text-red-300 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Match' : 'Create Match'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block text-[#98A3B8] mb-1">Tournament *</label>
            <select
              required
              value={form.tournament_id}
              onChange={(e) => setForm({ ...form, tournament_id: e.target.value })}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[#98A3B8] mb-1">Match Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#98A3B8] mb-1">Map *</label>
              <select
                value={form.map}
                onChange={(e) => setForm({ ...form, map: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              >
                {FREE_FIRE_MAPS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#98A3B8] mb-1">Status *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              >
                <option value="scheduled">Scheduled</option>
                <option value="room_released">Room Released</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-[#98A3B8] mb-1">Match Date *</label>
              <input
                type="date"
                required
                value={form.match_date}
                onChange={(e) => setForm({ ...form, match_date: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>
            <div>
              <label className="block text-[#98A3B8] mb-1">Match Time *</label>
              <input
                required
                value={form.match_time}
                onChange={(e) => setForm({ ...form, match_time: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>
            <div>
              <label className="block text-[#98A3B8] mb-1">Room ID</label>
              <input
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 font-mono text-sm text-[#F5F7FF]"
              />
            </div>
            <div>
              <label className="block text-[#98A3B8] mb-1">Room Password</label>
              <input
                value={form.room_password}
                onChange={(e) => setForm({ ...form, room_password: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 font-mono text-sm text-[#F5F7FF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#98A3B8] mb-1">Instructions</label>
            <textarea
              rows={2}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              className="w-full rounded-xl bg-[#080B12] border border-white/15 p-3 text-sm text-[#F5F7FF]"
            />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_room_released}
              onChange={(e) => setForm({ ...form, is_room_released: e.target.checked })}
              className="h-4 w-4 accent-[#35D9E8]"
            />
            <span className="text-[#F5F7FF]">Release Room ID &amp; Password to participants</span>
          </label>

          {error && <p className="text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : editingId ? 'Update Match' : 'Create Match'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
