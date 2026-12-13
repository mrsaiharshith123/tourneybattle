import { useState } from 'react'
import { Edit3, Pin, Plus, Trash2 } from 'lucide-react'
import { formatDate } from '../../lib/constants'
import { supabase } from '../../lib/supabase'
import { Modal } from '../ui/Modal'

const EMPTY_ANN = {
  title: '',
  content: '',
  category: 'general',
  is_pinned: false,
}

export function AdminAnnouncementsTab({ announcements, onRefresh }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_ANN)
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_ANN)
    setModalOpen(true)
  }

  const openEdit = (a) => {
    setEditingId(a.id)
    setForm({
      title: a.title,
      content: a.content,
      category: a.category,
      is_pinned: Boolean(a.is_pinned),
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      is_pinned: form.is_pinned,
    }
    if (editingId) {
      await supabase.from('announcements').update(payload).eq('id', editingId)
    } else {
      await supabase.from('announcements').insert(payload)
    }
    setSaving(false)
    setModalOpen(false)
    onRefresh()
  }

  const deleteAnnouncement = async (id) => {
    if (!window.confirm('Delete this announcement?')) return
    await supabase.from('announcements').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#F5F7FF]">
          Announcements ({announcements.length})
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4385FF] px-4 text-xs font-semibold text-white hover:bg-[#3475F0] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Announcement
        </button>
      </div>

      <div className="space-y-3">
        {announcements.map((a) => (
          <div key={a.id} className="surface-card rounded-2xl p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#4385FF]/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#7AA8FF]">
                    {a.category}
                  </span>
                  {a.is_pinned && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#35D9E8]">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  )}
                  <span className="text-[11px] text-[#98A3B8]">{formatDate(a.created_at)}</span>
                </div>
                <h3 className="mt-1 font-display text-sm font-bold text-[#F5F7FF]">{a.title}</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(a)}
                  className="p-2 rounded-lg bg-[#080B12] text-[#4385FF] cursor-pointer"
                  aria-label="Edit announcement"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAnnouncement(a.id)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-300 cursor-pointer"
                  aria-label="Delete announcement"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[#98A3B8] whitespace-pre-line">{a.content}</p>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Announcement' : 'Create Announcement'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block text-[#98A3B8] mb-1">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            />
          </div>
          <div>
            <label className="block text-[#98A3B8] mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="h-10 w-full rounded-xl bg-[#080B12] border border-white/15 px-3 text-sm text-[#F5F7FF]"
            >
              <option value="general">General</option>
              <option value="tournament">Tournament</option>
              <option value="rules">Rules</option>
              <option value="results">Results</option>
            </select>
          </div>
          <div>
            <label className="block text-[#98A3B8] mb-1">Content *</label>
            <textarea
              required
              rows={4}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full rounded-xl bg-[#080B12] border border-white/15 p-3 text-sm text-[#F5F7FF]"
            />
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
              className="h-4 w-4 accent-[#35D9E8]"
            />
            <span className="text-[#F5F7FF]">Pin to top of Community Highlights</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-xl bg-[#4385FF] text-sm font-semibold text-white hover:bg-[#3475F0] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : editingId ? 'Update Announcement' : 'Publish Announcement'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
