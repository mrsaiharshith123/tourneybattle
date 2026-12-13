import { supabase } from './supabase'

export async function fetchTournamentsWithCounts() {
  if (!supabase) return { tournaments: [], error: null }

  const [tournamentsRes, countsRes] = await Promise.all([
    supabase
      .from('tournaments')
      .select('*')
      .order('tournament_date', { ascending: true }),
    supabase.rpc('get_tournament_slot_counts'),
  ])

  if (tournamentsRes.error) {
    return { tournaments: [], error: tournamentsRes.error }
  }

  const countMap = new Map()
  if (!countsRes.error && Array.isArray(countsRes.data)) {
    for (const row of countsRes.data) {
      countMap.set(row.tournament_id, Number(row.registered_count) || 0)
    }
  }

  const enriched = (tournamentsRes.data || []).map((t) => ({
    ...t,
    registered_count: countMap.get(t.id) ?? 0,
  }))

  return { tournaments: enriched, error: null }
}

export async function fetchSingleTournamentWithCount(tournamentId) {
  if (!supabase || !tournamentId) return { tournament: null, error: null }

  const [tournamentRes, countsRes] = await Promise.all([
    supabase.from('tournaments').select('*').eq('id', tournamentId).maybeSingle(),
    supabase.rpc('get_tournament_slot_counts'),
  ])

  if (tournamentRes.error) {
    return { tournament: null, error: tournamentRes.error }
  }

  if (!tournamentRes.data) {
    return { tournament: null, error: null }
  }

  let registeredCount = 0
  if (!countsRes.error && Array.isArray(countsRes.data)) {
    const match = countsRes.data.find((c) => c.tournament_id === tournamentId)
    registeredCount = match ? Number(match.registered_count) || 0 : 0
  }

  return {
    tournament: {
      ...tournamentRes.data,
      registered_count: registeredCount,
    },
    error: null,
  }
}
