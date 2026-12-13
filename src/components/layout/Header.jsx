import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Bell, CheckCheck, Shield, User } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useAuth } from '../../context/AuthContext'
import { formatDateTime } from '../../lib/constants'
import { BrandLogo } from '../ui/BrandLogo'

export function Header() {
  const {
    playerProfile,
    isAdmin,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth()
  const [notifOpen, setNotifOpen] = useState(false)
  const location = useLocation()
  const prefersReduced = useReducedMotion()

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#4385FF]/15 text-[#F5F7FF] border border-[#4385FF]/35'
        : 'text-[#98A3B8] hover:text-[#F5F7FF] hover:bg-white/5 border border-transparent'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080B12]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="focus:outline-none">
          <BrandLogo compact />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/tournaments" className={navLinkClass}>
            Tournaments
          </NavLink>
          <NavLink to="/results" className={navLinkClass}>
            Results
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5 text-[#35D9E8]">
                <Shield className="h-3.5 w-3.5" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {(playerProfile?.ff_uid || notifications.length > 0) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#151F30] border border-white/10 text-[#98A3B8] hover:text-[#F5F7FF] hover:border-[#4385FF]/40 transition-colors cursor-pointer"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4385FF] px-1 text-[10px] font-bold text-white shadow">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotifOpen(false)}
                      aria-hidden="true"
                    />
                    <motion.div
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
                      transition={{ duration: prefersReduced ? 0 : 0.16 }}
                      className="fixed left-4 right-4 top-18 sm:absolute sm:left-auto sm:right-0 sm:top-12 z-50 sm:w-88 rounded-2xl bg-[#101725] border border-white/15 shadow-2xl overflow-hidden"
                    >
                      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                        <span className="font-display text-sm font-semibold text-[#F5F7FF]">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#35D9E8] hover:underline cursor-pointer"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-[#98A3B8]">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => markNotificationRead(n.id)}
                              className={`w-full text-left px-4 py-3 transition-colors hover:bg-white/5 cursor-pointer ${
                                n.is_read ? 'opacity-65' : 'bg-[#4385FF]/5'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#F5F7FF]">
                                  {n.title}
                                </span>
                                {!n.is_read && (
                                  <span className="h-2 w-2 rounded-full bg-[#35D9E8] shrink-0" />
                                )}
                              </div>
                              <p className="mt-1 text-xs text-[#98A3B8] leading-relaxed">
                                {n.message}
                              </p>
                              <span className="mt-1.5 block text-[10px] text-[#98A3B8]/70">
                                {formatDateTime(n.created_at)}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}

          {playerProfile?.ff_uid ? (
            <Link
              to="/account"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#151F30] border border-white/10 px-3 text-sm font-medium text-[#F5F7FF] hover:border-[#4385FF]/50 transition-colors"
            >
              <User className="h-4 w-4 text-[#35D9E8]" />
              <span className="max-w-[100px] truncate hidden sm:inline">
                {playerProfile.ff_username || 'Profile'}
              </span>
            </Link>
          ) : (
            <Link
              to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4385FF] px-4 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(67,133,255,0.35)] hover:bg-[#3475F0] transition-colors"
            >
              Player ID
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
