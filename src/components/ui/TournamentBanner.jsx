import { useState } from 'react'
import { Crosshair, MapPin } from 'lucide-react'

const MAP_ACCENTS = {
  Bermuda: 'from-[#172844] via-[#101B30] to-[#0C1322]',
  Purgatory: 'from-[#162C3D] via-[#101E2E] to-[#0B121F]',
  Kalahari: 'from-[#2A2232] via-[#181B2C] to-[#0D111C]',
  Alpine: 'from-[#13293D] via-[#111C2F] to-[#0B111E]',
  NeXTerra: 'from-[#1B2242] via-[#111930] to-[#0A101C]',
}

export function TournamentBanner({ bannerUrl, title, map, gameMode, className = 'h-40' }) {
  const [imgError, setImgError] = useState(false)
  const gradient = MAP_ACCENTS[map] || MAP_ACCENTS.Bermuda

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${gradient} ${className}`}
    >
      {bannerUrl && !imgError ? (
        <img
          src={bannerUrl}
          alt={title || 'Tournament banner'}
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover opacity-80"
        />
      ) : (
        <div className="absolute inset-0 bg-tactical-grid opacity-80" aria-hidden="true">
          <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-[#4385FF]/15 blur-2xl" />
          <div className="absolute -left-6 bottom-0 h-28 w-28 rounded-full bg-[#35D9E8]/12 blur-2xl" />
          <svg
            viewBox="0 0 400 180"
            className="absolute inset-0 h-full w-full opacity-25"
            preserveAspectRatio="none"
          >
            <path
              d="M0 140 L85 95 L160 120 L255 55 L340 90 L400 40"
              stroke="#35D9E8"
              strokeWidth="1.5"
              fill="none"
            />
            <circle cx="255" cy="55" r="4" fill="#4385FF" />
            <circle cx="160" cy="120" r="3" fill="#35D9E8" />
          </svg>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#080B12]/90 via-[#080B12]/25 to-transparent" />

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#080B12]/80 backdrop-blur-md border border-white/10 px-2.5 py-1 font-medium text-[#F5F7FF]">
          <Crosshair className="h-3.5 w-3.5 text-[#35D9E8]" />
          {gameMode || 'Squad'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#080B12]/80 backdrop-blur-md border border-white/10 px-2.5 py-1 font-medium text-[#98A3B8]">
          <MapPin className="h-3.5 w-3.5 text-[#4385FF]" />
          {map || 'Bermuda'}
        </span>
      </div>
    </div>
  )
}
