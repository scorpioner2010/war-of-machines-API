import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getCurrentPlayer, websiteLogin, websiteLogout, websiteRegister, type PlayerProfile } from './api'

type AuthContextValue = {
  player: PlayerProfile | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  reload: () => Promise<PlayerProfile | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<PlayerProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const loadVersion = useRef(0)

  const reload = useCallback(async () => {
    const requestVersion = ++loadVersion.current
    setLoading(true)
    try {
      const profile = await getCurrentPlayer()
      if (requestVersion === loadVersion.current) {
        setPlayer(profile)
      }
      return profile
    } catch {
      if (requestVersion === loadVersion.current) {
        setPlayer(null)
      }
      return null
    } finally {
      if (requestVersion === loadVersion.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const login = useCallback(async (username: string, password: string) => {
    await websiteLogin(username, password)
    await reload()
  }, [reload])

  const register = useCallback(async (username: string, password: string) => {
    await websiteRegister(username, password)
    await reload()
  }, [reload])

  const logout = useCallback(async () => {
    await websiteLogout()
    setPlayer(null)
  }, [])

  const value = useMemo(() => ({ player, loading, login, register, logout, reload }), [player, loading, login, register, logout, reload])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
