import { useState } from 'react'
import { Edit3, Lock, Plus, Trash2, Unlock } from 'lucide-react'
import { FREE_FIRE_MAPS, formatDate, GAME_MODES } from '../../lib/constants'
import { supabase } from '../../lib/supabase'
import { Modal } from '../ui/Modal'
import { StatusBadge } from '../ui/StatusBadge'

const EMPTY_FORM = {
  title: '',
  description: '',
  banner_url: '',
  game_mode: 'Squad',
  map: 'Bermuda',
  match_format: 'Battle Royale - 3 Matches',
  tournament_date: '',
  start_time: '19:30 IST',
  registration_deadline: '',
  max_slots: 48,
  registration_open: true,
  status: 'registration_open',
  is_featured: false,
  rules: '',
  organiser_name: 'Royale Battle Community',
  organiser_contact: '',
  faqsText: '[]',
}

export function AdminTournamentsTab({ tournaments, onRefresh }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (t) => {
    setEditingId(t.id)
    setForm({
      title: t.title || '',
      description: t.description || '',
      banner_url: t.banner_url || '',
      game_mode: t.game_mode || 'Squad',
      map: t.map || 'Bermuda',
      match_format: t.match_format || 'Battle Royale',
      tournament_date: t.tournament_date || '',
      start_time: t.start_time || '',
      registration_deadline: t.registration_deadline
        ? t.registration_deadline.slice(0, 16)
        : '',
      max_slots: t.max_slots || 48,
      registration_open: Boolean(t.registration_open),
      status: t.status || 'registration_open',
      is_featured: Boolean(t.is_featured),
      rules: t.rules || '',
      organiser_name: t.organiser_name || 'Royale Battle Community',
      organiser_contact: t.organiser_contact || '',
      faqsText: JSON.stringify(t.faqs || [], null, 2),
    })
    setError('')
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')

    let parsedFaqs = []
    if (form.faqsText.trim()) {
      try {
        parsedFaqs = JSON.parse(form.faqsText)
      } catch {
        setError('FAQs must be valid JSON array of { "question": "...", "answer": "..." }.')
        return
      }
    }

    setSaving(true)
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      banner_url: form.banner_url.trim() || null,
      game_mode: form.game_mode,
      map: form.map,
      match_format: form.match_format.trim() || 'Battle Royale',
      tournament_date: form.tournament_date,
      start_time: form.start_time.trim(),
      registration_deadline: form.registration_deadline
        ? new Date(form.registration_deadline).toISOString()
        : null,
      max_slots: Number(form.max_slots),
      registration_open: form.registration_open,
      status: form.status,
      is_featured: form.is_featured,
      rules: form.rules.trim() || null,
      organiser_name: form.organiser_name.trim() || 'Royale Battle Community',
      organiser_contact: form.organiser_contact.trim() || null,
      faqs: parsedFaqs,
    }

    const res = editingId
      ? await supabase.from('tournaments').update(payload).eq('id', editingId)
      : await supabase.from('tournaments').insert(payload)

    setSaving(false)
    if (res.error) {
      setError(res.error.message)
      return
    }

    setModalOpen(false)
    onRefresh()
  }

  const toggleRegistration = async (t) => {
    const nextOpen = !t.registration_open
    const nextStatus = nextOpen ? 'registration_open' : 'upcoming'
    await supabase
      .from('tournaments')
      .update({ registration_open: nextOpen, status: nextStatus })
      .eq('id', t.id)
    onRefresh()
  }

  const updateStatus = async (t, status) => {
    const updates = {
      status,
      registration_open: status === 'registration_open',
    }
    await supabase.from('tournaments').update(updates).eq('id', t.id)
    onRefresh()
  }

  const deleteTournament = async (id) => {
    if (!window.confirm('Delete this tournament and all its registrations?')) return
    await supabase.from('tournaments').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#F5F7FF]">
          Tournaments ({tournaments.length})
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white hover:bg-[#3475F0] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Tournament
        </button>
      </div>

      <div className="space-y-3">
        {tournaments.map((t) => (
          <div key={t.id} className="surface-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#F5F7FF]">{t.title}</h3>
                <p className="text-xs text-[#98A3B8] mt-0.5">
                  {t.game_mode} • {t.map} • {formatDate(t.tournament_date)} ({t.start_time}) •{' '}
                  {t.registered_count ?? 0}/{t.max_slots} slots
                </p>
              </div>
              <StatusBadge status={t.status} />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => openEdit(t)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#080B12] border border-white/10 px-3 text-xs font-medium text-[#F5F7FF] hover:border-[#4385FF]/50 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#4385FF]" />
                Edit
              </button>

              <button
                type="button"
                onClick={() => toggleRegistration(t)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#080B12] border border-white/10 px-3 text-xs font-medium text-[#F5F7FF] hover:border-[#35D9E8]/50 cursor-pointer"
              >
                {t.registration_open ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-amber-400" />
                    Close Reg
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                    Open Reg
                  </>
                )}
              </button>

              {t.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => updateStatus(t, 'completed')}
                  className="inline-flex h-9 items-center rounded-xl bg-[#080B12] border border-white/10 px-3 text-xs font-medium text-emerald-300 hover:border-emerald-500/40 cursor-pointer"
                >
                  Mark Completed
                </button>
              )}

              {t.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() => updateStatus(t, 'cancelled')}
                  className="inline-flex h-9 items-center rounded-xl bg-[#080B12] border border-white/10 px-3 text-xs font-medium text-amber-300 hover:border-amber-500/40 cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                onClick={() => deleteTournament(t.id)}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-red-500/10 border border-red-500/25 px-3 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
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
        title={editingId ? 'Edit Tournament' : 'Create Tournament'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[#98A3B8] mb-1">Tournament Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Game Mode *</label>
              <select
                value={form.game_mode}
                onChange={(e) => setForm({ ...form, game_mode: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              >
                {GAME_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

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
              <label className="block text-[#98A3B8] mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.tournament_date}
                onChange={(e) => setForm({ ...form, tournament_date: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Start Time *</label>
              <input
                required
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                placeholder="19:30 IST"
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Max Slots *</label>
              <input
                type="number"
                min={2}
                required
                value={form.max_slots}
                onChange={(e) => setForm({ ...form, max_slots: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Status *</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              >
                <option value="registration_open">Registration Open</option>
                <option value="upcoming">Upcoming</option>
                <option value="slots_full">Slots Full</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Match Format</label>
              <input
                value={form.match_format}
                onChange={(e) => setForm({ ...form, match_format: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Registration Deadline</label>
              <input
                type="datetime-local"
                value={form.registration_deadline}
                onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Organiser Name</label>
              <input
                value={form.organiser_name}
                onChange={(e) => setForm({ ...form, organiser_name: e.target.value })}
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div>
              <label className="block text-[#98A3B8] mb-1">Organiser Contact</label>
              <input
                value={form.organiser_contact}
                onChange={(e) => setForm({ ...form, organiser_contact: e.target.value })}
                placeholder="Discord / Telegram"
                className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[#98A3B8] mb-1">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl bg-[#080B12] border border-white/15 p-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[#98A3B8] mb-1">Rules</label>
              <textarea
                rows={3}
                value={form.rules}
                onChange={(e) => setForm({ ...form, rules: e.target.value })}
                className="w-full rounded-xl bg-[#080B12] border border-white/15 p-3 text-sm text-[#F5F7FF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[#98A3B8] mb-1">
                FAQs (JSON array of {`{question, answer}`})
              </label>
              <textarea
                rows={3}
                value={form.faqsText}
                onChange={(e) => setForm({ ...form, faqsText: e.target.value })}
                className="w-full rounded-xl bg-[#080B12] border border-white/15 p-3 font-mono text-xs text-[#F5F7FF]"
              />
            </div>

            <div className="flex items-center gap-4 sm:col-span-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.registration_open}
                  onChange={(e) => setForm({ ...form, registration_open: e.target.checked })}
                  className="h-4 w-4 accent-[#4385FF]"
                />
                <span className="text-[#F5F7FF]">Registration Open</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="h-4 w-4 accent-[#35D9E8]"
                />
                <span className="text-[#F5F7FF]">Featured on Home</span>
              </label>
            </div>
          </div>

          {error && <p className="text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : editingId ? 'Update Tournament' : 'Create Tournament'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
