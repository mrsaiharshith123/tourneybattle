export const TOURNAMENT_STATUS_CONFIG = {
  registration_open: {
    label: 'Registration Open',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
  },
  slots_full: {
    label: 'Slots Full',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  upcoming: {
    label: 'Upcoming',
    badgeClass: 'bg-[#4385FF]/15 text-[#7AA8FF] border-[#4385FF]/35',
    dotClass: 'bg-[#4385FF]',
  },
  live: {
    label: 'Live',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    dotClass: 'bg-rose-400 animate-pulse',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-slate-500/15 text-[#98A3B8] border-slate-500/30',
    dotClass: 'bg-[#98A3B8]',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
    dotClass: 'bg-red-400',
  },
}

export const MATCH_STATUS_CONFIG = {
  scheduled: {
    label: 'Scheduled',
    badgeClass: 'bg-[#4385FF]/15 text-[#7AA8FF] border-[#4385FF]/35',
  },
  room_released: {
    label: 'Room Released',
    badgeClass: 'bg-[#35D9E8]/15 text-[#35D9E8] border-[#35D9E8]/35',
  },
  live: {
    label: 'Live Now',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-slate-500/15 text-[#98A3B8] border-slate-500/30',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
  },
}

export const GAME_MODES = ['Solo', 'Duo', 'Squad', 'Clash Squad 4v4']

export const FREE_FIRE_MAPS = [
  'Bermuda',
  'Purgatory',
  'Kalahari',
  'Alpine',
  'NeXTerra',
  'Bermuda Remastered',
]

export const GAME_VERSIONS = ['Free Fire', 'Free Fire MAX']

export function formatDate(dateStr) {
  if (!dateStr) return 'TBA'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateTimeStr) {
  if (!dateTimeStr) return 'TBA'
  const date = new Date(dateTimeStr)
  if (Number.isNaN(date.getTime())) return dateTimeStr
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function validateFreeFireDetails({ ff_username, ff_uid, game_version }) {
  const errors = {}
  const cleanName = (ff_username || '').trim()
  const cleanUid = (ff_uid || '').trim()

  if (cleanName.length < 2 || cleanName.length > 24) {
    errors.ff_username = 'Free Fire username must be 2 to 24 characters.'
  }
  if (!/^[0-9]{6,15}$/.test(cleanUid)) {
    errors.ff_uid = 'Free Fire UID must be 6 to 15 numeric digits.'
  }
  if (!GAME_VERSIONS.includes(game_version)) {
    errors.game_version = 'Select Free Fire or Free Fire MAX.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    cleaned: {
      ff_username: cleanName,
      ff_uid: cleanUid,
      game_version,
    },
  }
}

export function getEffectiveTournamentStatus(tournament, registeredCount = 0) {
  if (!tournament) return 'upcoming'
  if (tournament.status === 'cancelled') return 'cancelled'
  if (tournament.status === 'completed') return 'completed'
  if (tournament.status === 'live') return 'live'
  if (registeredCount >= tournament.max_slots || tournament.status === 'slots_full') {
    return 'slots_full'
  }
  if (tournament.registration_open && tournament.status === 'registration_open') {
    return 'registration_open'
  }
  return tournament.status || 'upcoming'
}
