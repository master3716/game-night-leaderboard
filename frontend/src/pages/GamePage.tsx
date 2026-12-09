import { ChevronRight, Ellipsis, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { errorMessage } from '../api/client.ts'
import { useCreateLeaderboard, useDeleteGame, useGame, useLeaderboards, useUpdateGame } from '../api/queries.ts'
import { NameSheet } from '../components/NameSheet.tsx'
import { springs } from '../components/design.ts'
import { ConfirmSheet, EmptyState, ErrorBanner, Loading, NavBar, PageHeader, Sheet } from '../components/ui.tsx'
import { useToast } from '../components/Toasts.tsx'

type Dialog = 'menu' | 'rename' | 'delete' | 'new-leaderboard' | null

export function GamePage() {
  const { gameId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const game = useGame(gameId)
  const leaderboards = useLeaderboards(gameId)
  const createLeaderboard = useCreateLeaderboard(gameId)
  const updateGame = useUpdateGame(gameId)
  const deleteGame = useDeleteGame(gameId)
  const [dialog, setDialog] = useState<Dialog>(null)

  const close = () => setDialog(null)
  const name = game.data?.name ?? ''

  if (game.error) {
    return (
      <>
        <NavBar back={{ label: 'Games', to: '/' }} />
        <main className="screen">
          <ErrorBanner message={errorMessage(game.error)} />
        </main>
      </>
    )
  }

  return (
    <>
      <NavBar
        title={name}
        back={{ label: 'Games', to: '/' }}
        trailing={
          <button type="button" className="icon-btn" onClick={() => setDialog('menu')} aria-label="Game options">
            <Ellipsis size={24} />
          </button>
        }
      />
      <main className="screen">
        {game.isPending ? (
          <Loading />
        ) : (
          <>
            <PageHeader title={name} subtitle="Leaderboards" />

            {leaderboards.error && <ErrorBanner message={errorMessage(leaderboards.error)} />}
            {leaderboards.isPending && <Loading />}

            {leaderboards.data?.length === 0 && (
              <EmptyState
                icon={<Trophy size={30} />}
                title="No Leaderboards"
                message={`Start one for tonight, a season, or a rivalry. You can have as many as you like for ${name}.`}
                action={
                  <button type="button" className="btn btn--filled" onClick={() => setDialog('new-leaderboard')}>
                    <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
                    New Leaderboard
                  </button>
                }
              />
            )}

            {!!leaderboards.data?.length && (
              <div className="stack">
                <motion.ul
                  className="list glass"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springs.smooth}
                >
                  {leaderboards.data.map((board) => (
                    <li key={board.id}>
                      <Link to={`/leaderboards/${board.id}`} className="row">
                        <span className="empty__icon" style={{ width: 36, height: 36, margin: 0, borderRadius: 10 }}>
                          <Trophy size={18} aria-hidden="true" />
                        </span>
                        <span className="row__main">
                          <span className="row__title headline" style={{ display: 'block' }}>
                            {board.name}
                          </span>
                          <span className="footnote">Started {formatDate(board.created_at)}</span>
                        </span>
                        <ChevronRight className="row__chevron" size={20} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </motion.ul>
                <button type="button" className="btn btn--tinted btn--block" onClick={() => setDialog('new-leaderboard')}>
                  <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
                  New Leaderboard
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Sheet open={dialog === 'menu'} onClose={close} title={name}>
        <ul className="list glass">
          <li>
            <button type="button" className="row row--accent" onClick={() => (updateGame.reset(), setDialog('rename'))} data-autofocus>
              <Pencil size={20} aria-hidden="true" /> Rename Game
            </button>
          </li>
          <li>
            <button type="button" className="row row--danger" onClick={() => (deleteGame.reset(), setDialog('delete'))}>
              <Trash2 size={20} aria-hidden="true" /> Delete Game
            </button>
          </li>
        </ul>
      </Sheet>

      <NameSheet
        open={dialog === 'rename'}
        onClose={close}
        title="Rename Game"
        label="Name"
        initialValue={name}
        submitLabel="Save"
        pending={updateGame.isPending}
        error={updateGame.error ? errorMessage(updateGame.error) : undefined}
        onSubmit={(newName) => updateGame.mutate({ name: newName }, { onSuccess: close })}
      />

      <NameSheet
        open={dialog === 'new-leaderboard'}
        onClose={close}
        title="New Leaderboard"
        label="Name"
        placeholder="Season 1, Friday night…"
        submitLabel="Create"
        pending={createLeaderboard.isPending}
        error={createLeaderboard.error ? errorMessage(createLeaderboard.error) : undefined}
        onSubmit={(boardName) =>
          createLeaderboard.mutate(boardName, {
            onSuccess: (board) => {
              close()
              navigate(`/leaderboards/${board.id}`)
            },
          })
        }
      />

      <ConfirmSheet
        open={dialog === 'delete'}
        onClose={close}
        title={`Delete ${name}?`}
        message="This also deletes all of its leaderboards and scores. This can’t be undone."
        confirmLabel="Delete Game"
        pending={deleteGame.isPending}
        error={deleteGame.error ? errorMessage(deleteGame.error) : undefined}
        onConfirm={() =>
          deleteGame.mutate(undefined, {
            onSuccess: () => {
              toast(`Deleted ${name}`)
              navigate('/')
            },
          })
        }
      />
    </>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
