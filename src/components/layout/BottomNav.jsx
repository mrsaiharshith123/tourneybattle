import { NavLink } from 'react-router-dom'
import { Award, Home, Trophy, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export function BottomNav() {
  const { playerProfile } = useAuth()

  const itemClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
      isActive ? 'text-[#35D9E8]' : 'text-[#98A3B8] hover:text-[#F5F7FF]'
    }`

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#080B12]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center justify-around px-2 h-16">
        <NavLink to="/" end className={itemClass}>
          {({ isActive }) => (
            <>
              <Home className={`h-5 w-5 ${isActive ? 'text-[#35D9E8]' : ''}`} />
              <span>Home</span>
            </>
          )}
        </NavLink>
        <NavLink to="/tournaments" className={itemClass}>
          {({ isActive }) => (
            <>
              <Trophy className={`h-5 w-5 ${isActive ? 'text-[#35D9E8]' : ''}`} />
              <span>Tournaments</span>
            </>
          )}
        </NavLink>
        <NavLink to="/results" className={itemClass}>
          {({ isActive }) => (
            <>
              <Award className={`h-5 w-5 ${isActive ? 'text-[#35D9E8]' : ''}`} />
              <span>Results</span>
            </>
          )}
        </NavLink>
        <NavLink to={playerProfile?.ff_uid ? '/account' : '/login'} className={itemClass}>
          {({ isActive }) => (
            <>
              <User className={`h-5 w-5 ${isActive ? 'text-[#35D9E8]' : ''}`} />
              <span>{playerProfile?.ff_uid ? 'Account' : 'Player ID'}</span>
            </>
          )}
        </NavLink>
      </div>
    </nav>
  )
}
