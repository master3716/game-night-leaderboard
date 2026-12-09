import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setUnauthorizedHandler, tokenStore, type Player } from '../api/client.ts'

const PLAYER_KEY = 'gamenight.player'

type AuthState = {
  player: Player | null
  signIn: (token: string, player: Player) => void
  signOut: () => void
  updatePlayer: (player: Player) => void
}

const AuthContext = createContext<AuthState | null>(null)

function readStoredPlayer(): Player | null {
  if (!tokenStore.get()) return null
  try {
    const raw = localStorage.getItem(PLAYER_KEY)
    return raw ? (JSON.parse(raw) as Player) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [player, setPlayer] = useState<Player | null>(readStoredPlayer)

  const signOut = useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(PLAYER_KEY)
    queryClient.clear()
    setPlayer(null)
  }, [queryClient])

  const signIn = useCallback((token: string, signedIn: Player) => {
    tokenStore.set(token)
    localStorage.setItem(PLAYER_KEY, JSON.stringify(signedIn))
    setPlayer(signedIn)
  }, [])

  const updatePlayer = useCallback((updated: Player) => {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(updated))
    setPlayer(updated)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(signOut)
  }, [signOut])

  const value = useMemo(() => ({ player, signIn, signOut, updatePlayer }), [player, signIn, signOut, updatePlayer])
  return <AuthContext value={value}>{children}</AuthContext>
}

// eslint-disable-next-line react/only-export-components
export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}
