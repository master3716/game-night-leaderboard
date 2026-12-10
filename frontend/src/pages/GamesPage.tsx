import { ChevronRight, Dices, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../api/client.ts'
import { useCreateGame, useGames } from '../api/queries.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { NameDialog } from '../components/NameDialog.tsx'
import { colorFor } from '../components/design.ts'
import { EmptyState, ErrorBanner, PageHeader, TopBar } from '../components/ui.tsx'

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

  const addButton = (
    <button type="button" className="btn btn--primary" onClick={openCreate}>
      <Plus size={16} aria-hidden="true" />
      New game
    </button>
  )

  return (
    <>
      <TopBar />
      <main className="page">
        <PageHeader
          title="Games"
          subtitle={player ? `Welcome back, ${player.name}.` : undefined}
          actions={games.data?.length ? addButton : undefined}
        />

        {games.error && <ErrorBanner message={errorMessage(games.error)} />}

        {games.isPending && (
          <div className="grid" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: '5.5rem' }} />
            ))}
          </div>
        )}

        {games.data?.length === 0 && (
          <EmptyState
            icon={<Dices size={22} />}
            title="No games yet"
            message="Add the games your group plays, then start a leaderboard for each one."
            action={addButton}
          />
        )}

        {!!games.data?.length && (
          <ul className="grid">
            {games.data.map((game) => (
              <li key={game.id}>
                <Link to={`/games/${game.id}`} className="card card--link game-card">
                  <span className="game-card__icon" style={{ background: colorFor(game.name) }} aria-hidden="true">
                    {game.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="game-card__name">{game.name}</span>
                  <ChevronRight className="game-card__chevron" size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      <NameDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="New game"
        label="Name"
        placeholder="Catan, Codenames, Uno…"
        submitLabel="Create game"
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
