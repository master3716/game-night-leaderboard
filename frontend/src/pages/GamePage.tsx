import { ChevronRight, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { errorMessage } from '../api/client.ts'
import { useCreateLeaderboard, useDeleteGame, useGame, useLeaderboards, useUpdateGame } from '../api/queries.ts'
import { NameDialog } from '../components/NameDialog.tsx'
import { ConfirmDialog, EmptyState, ErrorBanner, Loading, PageHeader, TopBar } from '../components/ui.tsx'
import { useToast } from '../components/Toasts.tsx'

type Dialog = 'rename' | 'delete' | 'new-leaderboard' | null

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
        <TopBar crumbs={[{ label: 'Games', to: '/' }]} />
        <main className="page">
          <ErrorBanner message={errorMessage(game.error)} />
        </main>
      </>
    )
  }

  const newButton = (
    <button type="button" className="btn btn--primary" onClick={() => (createLeaderboard.reset(), setDialog('new-leaderboard'))}>
      <Plus size={16} aria-hidden="true" />
      New leaderboard
    </button>
  )

  return (
    <>
      <TopBar crumbs={[{ label: 'Games', to: '/' }, { label: name || '…' }]} />
      <main className="page">
        {game.isPending ? (
          <Loading />
        ) : (
          <>
            <PageHeader
              title={name}
              subtitle="Leaderboards"
              actions={
                <>
                  <button type="button" className="btn btn--secondary" onClick={() => (updateGame.reset(), setDialog('rename'))}>
                    <Pencil size={15} aria-hidden="true" />
                    Rename
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--danger-text"
                    onClick={() => (deleteGame.reset(), setDialog('delete'))}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete
                  </button>
                  {!!leaderboards.data?.length && newButton}
                </>
              }
            />

            {leaderboards.error && <ErrorBanner message={errorMessage(leaderboards.error)} />}
            {leaderboards.isPending && <Loading />}

            {leaderboards.data?.length === 0 && (
              <EmptyState
                icon={<Trophy size={22} />}
                title="No leaderboards"
                message={`Start one for tonight, a season, or a rivalry. You can have as many as you like for ${name}.`}
                action={newButton}
              />
            )}

            {!!leaderboards.data?.length && (
              <ul className="card list">
                {leaderboards.data.map((board) => (
                  <li key={board.id}>
                    <Link to={`/leaderboards/${board.id}`} className="list__row">
                      <span className="list__icon" aria-hidden="true">
                        <Trophy size={16} />
                      </span>
                      <span className="list__main">
                        <span className="list__title">{board.name}</span>
                        <span className="muted small">Started {formatDate(board.created_at)}</span>
                      </span>
                      <ChevronRight className="list__chevron" size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      <NameDialog
        open={dialog === 'rename'}
        onClose={close}
        title="Rename game"
        label="Name"
        initialValue={name}
        submitLabel="Save"
        pending={updateGame.isPending}
        error={updateGame.error ? errorMessage(updateGame.error) : undefined}
        onSubmit={(newName) => updateGame.mutate({ name: newName }, { onSuccess: close })}
      />

      <NameDialog
        open={dialog === 'new-leaderboard'}
        onClose={close}
        title="New leaderboard"
        label="Name"
        placeholder="Season 1, Friday night…"
        submitLabel="Create leaderboard"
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

      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={close}
        title={`Delete ${name}?`}
        message="This also deletes all of its leaderboards and scores. This can’t be undone."
        confirmLabel="Delete game"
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
