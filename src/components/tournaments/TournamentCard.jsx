import { Link } from 'react-router-dom'
import { Calendar, ChevronRight, Clock, Users } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { formatDate, getEffectiveTournamentStatus } from '../../lib/constants'
import { StatusBadge } from '../ui/StatusBadge'
import { TournamentBanner } from '../ui/TournamentBanner'

export function TournamentCard({ tournament, index = 0 }) {
  const prefersReduced = useReducedMotion()
  const registeredCount = tournament.registered_count ?? 0
  const maxSlots = tournament.max_slots ?? 0
  const availableSlots = Math.max(0, maxSlots - registeredCount)
  const fillPercent = maxSlots > 0 ? Math.min(100, Math.round((registeredCount / maxSlots) * 100)) : 0
  const effectiveStatus = getEffectiveTournamentStatus(tournament, registeredCount)

  const regStatusLabel =
    effectiveStatus === 'registration_open'
      ? 'Free Entry Open'
      : effectiveStatus === 'slots_full'
        ? 'Slots Full'
        : effectiveStatus === 'cancelled'
          ? 'Cancelled'
          : effectiveStatus === 'completed'
            ? 'Ended'
            : 'Closed'

  return (
    <motion.article
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: prefersReduced ? 0 : 0.35, delay: prefersReduced ? 0 : Math.min(index * 0.05, 0.25) }}
      className="surface-card surface-card-hover group flex flex-col rounded-2xl overflow-hidden"
    >
      <div className="relative">
        <TournamentBanner
          bannerUrl={tournament.banner_url}
          title={tournament.title}
          map={tournament.map}
          gameMode={tournament.game_mode}
          className="h-38 sm:h-42"
        />
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <StatusBadge status={effectiveStatus} />
          <span className="rounded-full bg-[#080B12]/80 backdrop-blur-md border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#35D9E8]">
            {regStatusLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display text-base sm:text-lg font-bold text-[#F5F7FF] line-clamp-2 group-hover:text-[#4385FF] transition-colors">
          {tournament.title}
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#98A3B8]">
          <div className="flex items-center gap-1.5 rounded-xl bg-[#080B12]/60 border border-white/5 px-2.5 py-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4385FF]" />
            <span className="truncate">{formatDate(tournament.tournament_date)}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-[#080B12]/60 border border-white/5 px-2.5 py-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#35D9E8]" />
            <span className="truncate">{tournament.start_time}</span>
          </div>
        </div>

        {/* Slots Progress */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#98A3B8]">
              <Users className="h-3.5 w-3.5 text-[#4385FF]" />
              <span>
                <strong className="text-[#F5F7FF]">{availableSlots}</strong> slots left
              </span>
            </span>
            <span className="text-[11px] text-[#98A3B8]">
              {registeredCount} / {maxSlots} max
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#080B12]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                fillPercent >= 90
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-[#4385FF] to-[#35D9E8]'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10">
          <Link
            to={`/tournaments/${tournament.id}`}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#4385FF]/15 border border-[#4385FF]/35 text-sm font-semibold text-[#F5F7FF] hover:bg-[#4385FF] hover:border-[#4385FF] transition-colors"
          >
            <span>{effectiveStatus === 'registration_open' ? 'View & Join' : 'View Details'}</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </motion.article>
  )
}
