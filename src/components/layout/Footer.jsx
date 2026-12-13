import { Link } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { BrandLogo } from '../ui/BrandLogo'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#080B12] pt-10 pb-24 md:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <BrandLogo showTagline />
            <p className="text-xs leading-relaxed text-[#98A3B8]">
              Community-driven, free-entry Free Fire &amp; Free Fire MAX tournaments. Built for fair
              competition, clean squad coordination, and verified tournament updates.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:flex sm:gap-12 text-sm">
            <div className="space-y-2.5">
              <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-[#F5F7FF]">
                Platform
              </h4>
              <ul className="space-y-2 text-xs text-[#98A3B8]">
                <li>
                  <Link to="/" className="hover:text-[#F5F7FF] transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/tournaments" className="hover:text-[#F5F7FF] transition-colors">
                    Tournaments
                  </Link>
                </li>
                <li>
                  <Link to="/results" className="hover:text-[#F5F7FF] transition-colors">
                    Results
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-[#F5F7FF]">
                Access
              </h4>
              <ul className="space-y-2 text-xs text-[#98A3B8]">
                <li>
                  <Link to="/login" className="hover:text-[#F5F7FF] transition-colors">
                    Player Profile
                  </Link>
                </li>
                <li>
                  <Link to="/account" className="hover:text-[#F5F7FF] transition-colors">
                    My Account
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin/login"
                    className="inline-flex items-center gap-1.5 text-[#35D9E8]/85 hover:text-[#35D9E8] transition-colors"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10 pt-6 text-[11px] text-[#98A3B8]">
          <p>&copy; {CURRENT_YEAR} ROYALE BATTLE. Free-entry community tournaments.</p>
          <p>Never share your Free Fire account password with anyone.</p>
        </div>
      </div>
    </footer>
  )
}
