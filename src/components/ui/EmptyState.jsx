import { Inbox } from 'lucide-react'

export function EmptyState({ icon: Icon = Inbox, title, description, action = null }) {
  return (
    <div className="surface-card rounded-2xl px-6 py-12 text-center flex flex-col items-center justify-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4385FF]/10 border border-[#4385FF]/25 text-[#4385FF]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#F5F7FF]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-[#98A3B8] leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
