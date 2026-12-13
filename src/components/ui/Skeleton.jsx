export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#151F30]/80 border border-white/5 ${className}`}
      aria-hidden="true"
    />
  )
}

export function TournamentCardSkeleton() {
  return (
    <div className="surface-card rounded-2xl overflow-hidden p-4 space-y-4">
      <Skeleton className="h-36 w-full rounded-xl" />
      <div className="space-y-2.5">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <Skeleton className="h-9 rounded-lg" />
        <Skeleton className="h-9 rounded-lg" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-11 w-full rounded-xl" />
    </div>
  )
}
