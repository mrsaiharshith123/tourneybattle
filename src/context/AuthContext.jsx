import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const AuthContext = createContext(null)

const PLAYER_TOKEN_KEY = 'rb_player_token'
const PLAYER_PROFILE_KEY = 'rb_player_profile'

function getOrCreatePlayerToken() {
  try {
    let token = localStorage.getItem(PLAYER_TOKEN_KEY)
    if (!token) {
      token =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `rb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(PLAYER_TOKEN_KEY, token)
    }
    return token
  } catch {
    return null
  }
}

function readStoredPlayerProfile() {
  try {
    const raw = localStorage.getItem(PLAYER_PROFILE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [playerToken] = useState(() => getOrCreatePlayerToken())
  const [playerProfile, setPlayerProfile] = useState(() => readStoredPlayerProfile())
  const [isAdmin, setIsAdmin] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const refreshNotifications = useCallback(async () => {
    if (!supabase || !playerToken) return
    const { data, error } = await supabase.rpc('get_player_notifications', {
      p_player_token: playerToken,
    })
    if (!error && Array.isArray(data)) {
      setNotifications(data)
    }
  }, [playerToken])

  const loadUserData = useCallback(
    async (activeUser) => {
      if (!supabase) return

      if (activeUser) {
        const [profileRes, adminRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', activeUser.id).maybeSingle(),
          supabase.from('admin_roles').select('id, role').eq('user_id', activeUser.id).maybeSingle(),
        ])

        if (!profileRes.error && profileRes.data) {
          setPlayerProfile((prev) => {
            const merged = {
              ff_username: profileRes.data.ff_username || prev?.ff_username || '',
              ff_uid: profileRes.data.ff_uid || prev?.ff_uid || '',
              game_version: profileRes.data.game_version || prev?.game_version || 'Free Fire MAX',
              phone: profileRes.data.phone || prev?.phone || '',
            }
            try {
              localStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(merged))
            } catch {
              // ignore storage errors
            }
            return merged
          })
        }
        setIsAdmin(Boolean(!adminRes.error && adminRes.data))
      } else {
        setIsAdmin(false)
      }

      await refreshNotifications()
    },
    [refreshNotifications]
  )

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const currentSession = data?.session ?? null
      setSession(currentSession)
      setUser(currentSession?.user ?? null)
      await loadUserData(currentSession?.user ?? null)
      if (mounted) setLoading(false)
    })

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return
      setSession(newSession)
      setUser(newSession?.user ?? null)
      await loadUserData(newSession?.user ?? null)
      if (mounted) setLoading(false)
    })

    return () => {
      mounted = false
      authListener?.subscription?.unsubscribe()
    }
  }, [loadUserData])

  const savePlayerProfile = useCallback(
    async (details) => {
      const cleaned = {
        ff_username: details.ff_username?.trim() || '',
        ff_uid: details.ff_uid?.trim() || '',
        game_version: details.game_version || 'Free Fire MAX',
        phone: details.phone?.trim() || '',
      }
      setPlayerProfile(cleaned)
      try {
        localStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(cleaned))
      } catch {
        // ignore storage errors
      }

      if (supabase && user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          ff_username: cleaned.ff_username || null,
          ff_uid: cleaned.ff_uid || null,
          game_version: cleaned.game_version || null,
          phone: cleaned.phone || null,
        })
      }
      return cleaned
    },
    [user]
  )

  const clearPlayerProfile = useCallback(async () => {
    setPlayerProfile(null)
    try {
      localStorage.removeItem(PLAYER_PROFILE_KEY)
    } catch {
      // ignore storage errors
    }
    if (supabase && user) {
      await supabase.auth.signOut()
      setSession(null)
      setUser(null)
      setIsAdmin(false)
    }
  }, [user])

  const refreshProfile = useCallback(async () => {
    return readStoredPlayerProfile()
  }, [])

  const markNotificationRead = useCallback(
    async (notificationId) => {
      if (!supabase) return
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      )
      await supabase.rpc('mark_player_notifications_read', {
        p_player_token: playerToken,
        p_notification_id: notificationId,
      })
    },
    [playerToken]
  )

  const markAllNotificationsRead = useCallback(async () => {
    if (!supabase) return
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    await supabase.rpc('mark_player_notifications_read', {
      p_player_token: playerToken,
      p_notification_id: null,
    })
  }, [playerToken])

  const signOut = useCallback(async () => {
    await clearPlayerProfile()
  }, [clearPlayerProfile])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        playerToken,
        profile: playerProfile,
        playerProfile,
        isAdmin,
        notifications,
        unreadCount,
        loading,
        savePlayerProfile,
        clearPlayerProfile,
        refreshProfile,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        signOut,
        reloadUserData: () => loadUserData(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
