import { MATCH_STATUS_CONFIG, TOURNAMENT_STATUS_CONFIG } from '../../lib/constants'

export function StatusBadge({ status, type = 'tournament', className = '' }) {
  const configMap = type === 'match' ? MATCH_STATUS_CONFIG : TOURNAMENT_STATUS_CONFIG
  const cfg = configMap[status] || {
    label: status || 'Unknown',
    badgeClass: 'bg-slate-500/15 text-[#98A3B8] border-slate-500/30',
    dotClass: 'bg-[#98A3B8]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${cfg.badgeClass} ${className}`}
    >
      {cfg.dotClass && <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />}
      {cfg.label}
    </span>
  )
}
