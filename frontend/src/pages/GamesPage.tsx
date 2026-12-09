import { Dices, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../api/client.ts'
import { useCreateGame, useGames } from '../api/queries.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { NameSheet } from '../components/NameSheet.tsx'
import { gradientFor, springs } from '../components/design.ts'
import { Avatar, EmptyState, ErrorBanner, NavBar, PageHeader } from '../components/ui.tsx'

export function GamesPage() {
  const { player } = useAuth()
  const navigate = useNavigate()
  const games = useGames()
  const createGame = useCreateGame()
  const [creating, setCreating] = useState(false)

  function openCreate() {
    createGame.reset()
    setCreating(true)
  }

  return (
    <>
      <NavBar
        title="Games"
        trailing={
          <>
            <button type="button" className="icon-btn icon-btn--glass" onClick={openCreate} aria-label="Add game">
              <Plus size={22} strokeWidth={2.4} />
            </button>
            <Link to="/profile" className="icon-btn" aria-label="Your profile">
              {player && <Avatar name={player.name} size={34} />}
            </Link>
          </>
        }
      />
      <main className="screen">
        <PageHeader title="Games" subtitle={player ? `Welcome back, ${player.name}.` : undefined} />

        {games.error && <ErrorBanner message={errorMessage(games.error)} />}

        {games.isPending && (
          <div className="game-grid" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: '9.5rem' }} />
            ))}
          </div>
        )}

        {games.data?.length === 0 && (
          <EmptyState
            icon={<Dices size={30} />}
            title="No Games Yet"
            message="Add the games your group plays, then start a leaderboard for each one."
            action={
              <button type="button" className="btn btn--filled" onClick={openCreate}>
                <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
                Add Game
              </button>
            }
          />
        )}

        {!!games.data?.length && (
          <ul className="game-grid" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {games.data.map((game, index) => (
              <motion.li
                key={game.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...springs.smooth, delay: Math.min(index, 8) * 0.04 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link to={`/games/${game.id}`} className="game-tile glass">
                  <span className="game-tile__icon" style={{ background: gradientFor(game.name) }} aria-hidden="true">
                    {game.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="game-tile__name">{game.name}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
      </main>

      <NameSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="New Game"
        label="Name"
        placeholder="Catan, Codenames, Uno…"
        submitLabel="Add"
        pending={createGame.isPending}
        error={createGame.error ? errorMessage(createGame.error) : undefined}
        onSubmit={(name) =>
          createGame.mutate(
            { name },
            {
              onSuccess: (game) => {
                setCreating(false)
                navigate(`/games/${game.id}`)
              },
            },
          )
        }
      />
    </>
  )
}
