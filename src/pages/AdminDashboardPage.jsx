import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Award,
  BarChart3,
  ExternalLink,
  KeyRound,
  LogOut,
  Megaphone,
  Shield,
  Trophy,
  Users,
} from 'lucide-react'
import { AdminAnnouncementsTab } from '../components/admin/AdminAnnouncementsTab'
import { AdminMatchesTab } from '../components/admin/AdminMatchesTab'
import { AdminParticipantsTab } from '../components/admin/AdminParticipantsTab'
import { AdminResultsTab } from '../components/admin/AdminResultsTab'
import { AdminTournamentsTab } from '../components/admin/AdminTournamentsTab'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../context/AuthContext'
import { formatDateTime } from '../lib/constants'
import { fetchTournamentsWithCounts } from '../lib/queries'
import { supabase } from '../lib/supabase'

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'matches', label: 'Matches', icon: KeyRound },
  { id: 'results', label: 'Results', icon: Award },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
]

export function AdminDashboardPage() {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('overview')
  const [tournaments, setTournaments] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [matches, setMatches] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate('/admin/login', { replace: true })
    }
  }, [authLoading, user, isAdmin, navigate])

  const loadAll = useCallback(async () => {
    if (!supabase || !user || !isAdmin) return
    setLoading(true)

    const [tRes, rRes, mRes, aRes] = await Promise.all([
      fetchTournamentsWithCounts(),
      supabase
        .from('tournament_registrations')
        .select('*, tournaments(title)')
        .order('created_at', { ascending: false }),
      supabase
        .from('matches')
        .select('*, tournaments(title)')
        .order('match_date', { ascending: false }),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
    ])

    setTournaments(tRes.tournaments || [])
    setRegistrations(rRes.data || [])
    setMatches(mRes.data || [])
    setAnnouncements(aRes.data || [])
    setLoading(false)
  }, [user, isAdmin])

  useEffect(() => {
    if (user && isAdmin) {
      loadAll()
    }
  }, [user, isAdmin, loadAll])

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="min-h-dvh bg-[#080B12] p-6 max-w-6xl mx-auto space-y-4">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    )
  }

  const upcomingCount = tournaments.filter((t) =>
    ['upcoming', 'registration_open', 'slots_full', 'live'].includes(t.status)
  ).length
  const completedCount = tournaments.filter((t) => t.status === 'completed').length

  return (
    <div className="min-h-dvh bg-[#080B12] text-[#F5F7FF] pb-16">
      {/* Admin Topbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#101725]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#35D9E8]/15 border border-[#35D9E8]/35 text-[#35D9E8]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-sm sm:text-base font-bold text-[#F5F7FF] block leading-none">
                ROYALE BATTLE ADMIN
              </span>
              <span className="text-[10px] text-[#98A3B8]">Tournament Operations</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#151F30] border border-white/10 px-3 text-xs font-medium text-[#98A3B8] hover:text-[#F5F7FF]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Public Site</span>
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut()
                navigate('/admin/login', { replace: true })
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-500/10 border border-red-500/25 px-3 text-xs font-medium text-red-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Tab Strip */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4385FF] border-[#4385FF] text-white'
                    : 'bg-[#101725] border-white/10 text-[#98A3B8] hover:text-[#F5F7FF]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="surface-card rounded-2xl p-4 sm:p-5">
                    <span className="text-xs text-[#98A3B8]">Total Tournaments</span>
                    <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F5F7FF]">
                      {tournaments.length}
                    </p>
                  </div>
                  <div className="surface-card rounded-2xl p-4 sm:p-5">
                    <span className="text-xs text-[#98A3B8]">Upcoming / Active</span>
                    <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#4385FF]">
                      {upcomingCount}
                    </p>
                  </div>
                  <div className="surface-card rounded-2xl p-4 sm:p-5">
                    <span className="text-xs text-[#98A3B8]">Completed</span>
                    <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#35D9E8]">
                      {completedCount}
                    </p>
                  </div>
                  <div className="surface-card rounded-2xl p-4 sm:p-5">
                    <span className="text-xs text-[#98A3B8]">Total Registrations</span>
                    <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-emerald-400">
                      {registrations.length}
                    </p>
                  </div>
                </div>

                <div className="surface-card rounded-2xl p-5 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#F5F7FF]">
                    Recent Registrations
                  </h2>
                  {registrations.length === 0 ? (
                    <p className="text-xs text-[#98A3B8]">No registrations recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {registrations.slice(0, 8).map((r) => (
                        <div
                          key={r.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#F5F7FF]">{r.ff_username}</span>{' '}
                            <span className="font-mono text-[#35D9E8]">({r.ff_uid})</span>
                            <span className="block text-[#98A3B8]">
                              {r.tournaments?.title || 'Tournament'} • {r.registration_ref}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#98A3B8]">
                            {formatDateTime(r.created_at)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'tournaments' && (
              <AdminTournamentsTab tournaments={tournaments} onRefresh={loadAll} />
            )}

            {activeTab === 'participants' && (
              <AdminParticipantsTab
                registrations={registrations}
                tournaments={tournaments}
                onRefresh={loadAll}
              />
            )}

            {activeTab === 'matches' && (
              <AdminMatchesTab matches={matches} tournaments={tournaments} onRefresh={loadAll} />
            )}

            {activeTab === 'results' && (
              <AdminResultsTab tournaments={tournaments} registrations={registrations} />
            )}

            {activeTab === 'announcements' && (
              <AdminAnnouncementsTab announcements={announcements} onRefresh={loadAll} />
            )}
          </>
        )}
      </div>
    </div>
  )
}
