import { AlertTriangle } from 'lucide-react'
import { isSupabaseConfigured } from '../../lib/supabase'
import { BottomNav } from './BottomNav'
import { Footer } from './Footer'
import { Header } from './Header'

export function Layout({ children, hideFooter = false }) {
  return (
    <div className="relative min-h-dvh flex flex-col bg-[#080B12] text-[#F5F7FF]">
      {/* Subtle ambient background lighting */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-[680px] rounded-full bg-[#4385FF]/10 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 h-80 w-80 rounded-full bg-[#35D9E8]/6 blur-[120px]" />
      </div>

      <Header />

      {!isSupabaseConfigured && (
        <div className="relative z-20 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Supabase environment variables (<code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_ANON_KEY</code>) are not configured. See{' '}
              <code>SUPABASE_SETUP.md</code> to connect your project.
            </span>
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1">{children}</main>

      {!hideFooter && <Footer />}
      <BottomNav />
    </div>
  )
}
