export function BrandLogo({ compact = false, showTagline = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#151F30] border border-[#4385FF]/40 shadow-[0_0_18px_rgba(67,133,255,0.22)]">
        <svg
          viewBox="0 0 36 36"
          className="h-5 w-5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M18 3L31 9.5V20.5C31 27.6 25.1 32 18 33.8C10.9 32 5 27.6 5 20.5V9.5L18 3Z"
            fill="#101725"
            stroke="#4385FF"
            strokeWidth="2.2"
          />
          <path d="M18 9L24.5 16.5L18 27L11.5 16.5L18 9Z" fill="#35D9E8" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-display text-base sm:text-lg font-bold tracking-wider text-[#F5F7FF]">
          ROYALE <span className="text-[#4385FF]">BATTLE</span>
        </span>
        {showTagline && !compact && (
          <span className="mt-0.5 text-[10px] font-medium tracking-[0.16em] text-[#98A3B8] uppercase">
            Enter The Arena
          </span>
        )}
      </div>
    </div>
  )
}
