import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext.tsx'
import { Backdrop } from './components/ui.tsx'
import { GamePage } from './pages/GamePage.tsx'
import { GamesPage } from './pages/GamesPage.tsx'
import { LeaderboardPage } from './pages/LeaderboardPage.tsx'
import { ProfilePage } from './pages/ProfilePage.tsx'
import { SignInPage } from './pages/SignInPage.tsx'

export default function App() {
  const { player } = useAuth()
  return (
    // Respect the device's "reduce motion" setting for every animation.
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <BrowserRouter>
        {player ? (
          <Routes>
            <Route path="/" element={<GamesPage />} />
            <Route path="/games/:gameId" element={<GamePage />} />
            <Route path="/leaderboards/:leaderboardId" element={<LeaderboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <SignInPage />
        )}
      </BrowserRouter>
    </MotionConfig>
  )
}
