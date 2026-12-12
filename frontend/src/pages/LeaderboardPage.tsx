import { Crown, Minus, Pencil, Plus, Search, Trash2, UserPlus, Users, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { errorMessage, type LeaderboardEntry } from '../api/client.ts'
import {
  useAddEntry,
  useDeleteLeaderboard,
  useEntries,
  useGame,
  useLeaderboard,
  usePlayers,
  useRemoveEntry,
  useSetScore,
  useUpdateLeaderboard,
  useWinRate,
} from '../api/queries.ts'
import { NameDialog } from '../components/NameDialog.tsx'
import { useToast } from '../components/Toasts.tsx'
import { motionPresets } from '../components/design.ts'
import { Avatar, ConfirmDialog, Dialog, EmptyState, ErrorBanner, Loading, PageHeader, TextField, TopBar } from '../components/ui.tsx'

type Ranked = LeaderboardEntry & { rank: number; name: string }
type DialogState = 'rename' | 'delete' | 'add' | { scoreFor: Ranked } | { removeFor: Ranked } | null

const placeLabels = ['1st', '2nd', '3rd']

/** Ranks entries by score; tied scores share a rank (1, 2, 2, 4). */
function rank(entries: LeaderboardEntry[], names: Map<string, string>): Ranked[] {
  const sorted = [...entries].sort((a, b) => b.score - a.score || a.player_id.localeCompare(b.player_id))
  let previousRank = 0
  return sorted.map((entry, i) => {
    const tied = i > 0 && sorted[i - 1].score === entry.score
    const entryRank = tied ? previousRank : i + 1
    previousRank = entryRank
    return { ...entry, rank: entryRank, name: names.get(entry.player_id) ?? 'Former Player' }
  })
}

function tap() {
  navigator.vibrate?.(8)
}

export function LeaderboardPage() {
  const { leaderboardId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const leaderboard = useLeaderboard(leaderboardId)
  const game = useGame(leaderboard.data?.game_id ?? '')
  const entries = useEntries(leaderboardId)
  const players = usePlayers()
  const setScore = useSetScore(leaderboardId)
  const addEntry = useAddEntry(leaderboardId)
  const removeEntry = useRemoveEntry(leaderboardId)
  const updateLeaderboard = useUpdateLeaderboard(leaderboardId)
  const deleteLeaderboard = useDeleteLeaderboard(leaderboardId, leaderboard.data?.game_id ?? '')

  const [dialog, setDialog] = useState<DialogState>(null)
  const close = () => setDialog(null)

  const names = useMemo(() => new Map((players.data ?? []).map((p) => [p.id, p.name])), [players.data])
  const ranked = useMemo(() => rank(entries.data ?? [], names), [entries.data, names])
  // Changes whenever any score does, so each player's win rate is refetched.
  const scoreSignature = ranked.map((e) => `${e.player_id}:${e.score}`).join(',')

  // The leader has points and is strictly ahead; nobody leads a tie or an
  // all-zero board. Announce when that changes (not on first load).
  const top = ranked[0]
  const leader = top && top.score > 0 && top.score > (ranked[1]?.score ?? -Infinity) ? top : undefined
  const previousLeader = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!entries.isSuccess) return
    if (previousLeader.current !== undefined && leader && leader.player_id !== previousLeader.current) {
      toast(`${leader.name} takes the lead`, <Crown size={16} className="crown" aria-hidden="true" />)
    }
    previousLeader.current = leader?.player_id ?? ''
  }, [leader, entries.isSuccess, toast])

  const name = leaderboard.data?.name ?? ''
  const gameName = game.data?.name ?? 'Game'
  const backTo = leaderboard.data ? `/games/${leaderboard.data.game_id}` : '/'

  if (leaderboard.error) {
    return (
      <>
        <TopBar crumbs={[{ label: 'Games', to: '/' }]} />
        <main className="page">
          <ErrorBanner message={errorMessage(leaderboard.error)} />
        </main>
      </>
    )
  }

  const changeScore = (entry: Ranked, score: number) => {
    tap()
    setScore.mutate({ playerId: entry.player_id, score }, { onError: (e) => toast(errorMessage(e)) })
  }

  const addButton = (primary: boolean) => (
    <button
      type="button"
      className={primary ? 'btn btn--primary' : 'btn btn--secondary'}
      onClick={() => (addEntry.reset(), setDialog('add'))}
    >
      <UserPlus size={16} aria-hidden="true" />
      Add players
    </button>
  )

  return (
    <>
      <TopBar crumbs={[{ label: 'Games', to: '/' }, { label: gameName, to: backTo }, { label: name || '…' }]} />

      <main className="page">
        {leaderboard.isPending ? (
          <Loading />
        ) : (
          <>
            <PageHeader
              title={name}
              subtitle={gameName}
              actions={
                <>
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => (updateLeaderboard.reset(), setDialog('rename'))}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    Rename
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--danger-text"
                    onClick={() => (deleteLeaderboard.reset(), setDialog('delete'))}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete
                  </button>
                  {ranked.length > 0 && addButton(true)}
                </>
              }
            />

            {entries.error && <ErrorBanner message={errorMessage(entries.error)} />}
            {entries.isPending && <Loading label="Loading scores" />}

            {entries.isSuccess && ranked.length === 0 && (
              <EmptyState
                icon={<Users size={22} />}
                title="No players yet"
                message="Add everyone who’s playing. Scores start at zero."
                action={addButton(true)}
              />
            )}

            {ranked.length > 0 && (
              <>
                {/* Wait for the first points: three tied zeros say nothing. */}
                {ranked[0].score > 0 && <TopThree top={ranked.slice(0, 3)} leaderId={leader?.player_id} />}

                <section className="card">
                  <div className="card__header">
                    <h2 className="card__title">Standings</h2>
                    <span className="muted small">
                      {ranked.length} {ranked.length === 1 ? 'player' : 'players'}
                    </span>
                  </div>
                  <ul className="standings">
                    <AnimatePresence initial={false}>
                      {ranked.map((entry) => (
                        <motion.li
                          key={entry.player_id}
                          layout="position"
                          className="standings__row"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={motionPresets.spring}
                        >
                          <span className="standings__rank numeric" data-place={entry.score > 0 ? entry.rank : undefined}>
                            {entry.rank}
                          </span>
                          <Avatar name={entry.name} size={32} />
                          <span className="standings__name">
                            <span className="standings__player">{entry.name}</span>
                            <WinRate leaderboardId={leaderboardId} playerId={entry.player_id} scores={scoreSignature} />
                          </span>
                          <div className="stepper" role="group" aria-label={`${entry.name}'s score`}>
                            <button
                              type="button"
                              aria-label={`Subtract a point from ${entry.name}`}
                              disabled={entry.score <= 0}
                              onClick={() => changeScore(entry, Math.max(0, entry.score - 1))}
                            >
                              <Minus size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="stepper__value numeric"
                              aria-label={`${entry.name} has ${entry.score} points. Set score`}
                              onClick={() => setDialog({ scoreFor: entry })}
                            >
                              <RollingNumber value={entry.score} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Add a point for ${entry.name}`}
                              onClick={() => changeScore(entry, entry.score + 1)}
                            >
                              <Plus size={15} aria-hidden="true" />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="icon-btn icon-btn--sm standings__remove"
                            aria-label={`Remove ${entry.name}`}
                            title="Remove from leaderboard"
                            onClick={() => (removeEntry.reset(), setDialog({ removeFor: entry }))}
                          >
                            <X size={16} aria-hidden="true" />
                          </button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </section>
              </>
            )}
          </>
        )}
      </main>

      <NameDialog
        open={dialog === 'rename'}
        onClose={close}
        title="Rename leaderboard"
        label="Name"
        initialValue={name}
        submitLabel="Save"
        pending={updateLeaderboard.isPending}
        error={updateLeaderboard.error ? errorMessage(updateLeaderboard.error) : undefined}
        onSubmit={(newName) => updateLeaderboard.mutate({ name: newName }, { onSuccess: close })}
      />

      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={close}
        title={`Delete ${name}?`}
        message="Everyone’s scores on this leaderboard will be deleted. This can’t be undone."
        confirmLabel="Delete leaderboard"
        pending={deleteLeaderboard.isPending}
        error={deleteLeaderboard.error ? errorMessage(deleteLeaderboard.error) : undefined}
        onConfirm={() =>
          deleteLeaderboard.mutate(undefined, {
            onSuccess: () => {
              toast(`Deleted ${name}`)
              navigate(backTo)
            },
          })
        }
      />

      <ConfirmDialog
        open={typeof dialog === 'object' && dialog !== null && 'removeFor' in dialog}
        onClose={close}
        title={dialog && typeof dialog === 'object' && 'removeFor' in dialog ? `Remove ${dialog.removeFor.name}?` : ''}
        message="Their score on this leaderboard will be deleted."
        confirmLabel="Remove"
        pending={removeEntry.isPending}
        error={removeEntry.error ? errorMessage(removeEntry.error) : undefined}
        onConfirm={() => {
          if (dialog && typeof dialog === 'object' && 'removeFor' in dialog) {
            removeEntry.mutate(dialog.removeFor.player_id, { onSuccess: close })
          }
        }}
      />

      <ScoreDialog
        entry={dialog && typeof dialog === 'object' && 'scoreFor' in dialog ? dialog.scoreFor : null}
        onClose={close}
        onSave={(entry, score) => {
          changeScore(entry, score)
          close()
        }}
      />

      <AddPlayersDialog
        open={dialog === 'add'}
        onClose={close}
        players={players.data ?? []}
        onBoard={new Set(ranked.map((e) => e.player_id))}
        pendingId={addEntry.isPending ? addEntry.variables : undefined}
        error={addEntry.error ? errorMessage(addEntry.error) : undefined}
        onAdd={(player) => addEntry.mutate(player.id)}
      />
    </>
  )
}

// ---- Win rate ---------------------------------------------------------------

function WinRate({ leaderboardId, playerId, scores }: { leaderboardId: string; playerId: string; scores: string }) {
  const winRate = useWinRate(leaderboardId, playerId, scores)
  if (winRate.data === undefined) return null
  return <span className="standings__rate">{Math.round(winRate.data)}% win rate</span>
}

// ---- Top three --------------------------------------------------------------

function TopThree({ top, leaderId }: { top: Ranked[]; leaderId?: string }) {
  return (
    <div className="top-three">
      {top.map((entry) => (
        <motion.div
          key={entry.player_id}
          layout
          className="card top-three__card"
          data-place={entry.rank}
          transition={motionPresets.spring}
        >
          <div className="top-three__head">
            <span className="top-three__place">{placeLabels[entry.rank - 1] ?? `${entry.rank}th`}</span>
            {entry.player_id === leaderId && <Crown size={16} className="crown" aria-label="Leader" />}
          </div>
          <div className="top-three__player">
            <Avatar name={entry.name} size={28} />
            <span className="top-three__name">{entry.name}</span>
          </div>
          <span className="top-three__score numeric">
            <RollingNumber value={entry.score} />
            <span className="muted small"> pts</span>
          </span>
        </motion.div>
      ))}
    </div>
  )
}

// ---- Rolling score ----------------------------------------------------------

/** A number that rolls up or down when it changes, like a scoreboard. */
function RollingNumber({ value }: { value: number }) {
  // Roll up for a higher score and down for a lower one.
  const [previous, setPrevious] = useState(value)
  const [direction, setDirection] = useState(1)
  if (value !== previous) {
    setPrevious(value)
    setDirection(value > previous ? 1 : -1)
  }
  return (
    <span style={{ display: 'inline-grid', overflow: 'hidden' }}>
      <AnimatePresence initial={false} mode="popLayout" custom={direction}>
        <motion.span
          key={value}
          custom={direction}
          variants={{
            enter: (d: number) => ({ y: `${d * 60}%`, opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: `${d * -60}%`, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={motionPresets.pop}
          style={{ gridArea: '1 / 1' }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

// ---- Dialogs ----------------------------------------------------------------

function ScoreDialog({
  entry,
  onClose,
  onSave,
}: {
  entry: Ranked | null
  onClose: () => void
  onSave: (entry: Ranked, score: number) => void
}) {
  const formId = useId()
  const [value, setValue] = useState('')
  // Start from the player's current score each time the dialog opens.
  const [shownFor, setShownFor] = useState<Ranked | null>(null)
  if (entry !== shownFor) {
    setShownFor(entry)
    if (entry) setValue(String(entry.score))
  }
  const parsed = Number(value)
  const valid = value.trim() !== '' && Number.isInteger(parsed) && parsed >= 0 && parsed <= 1_000_000_000

  function submit(e: FormEvent) {
    e.preventDefault()
    if (entry && valid) onSave(entry, parsed)
  }

  return (
    <Dialog
      open={entry !== null}
      onClose={onClose}
      title={entry ? `Set ${entry.name}’s score` : ''}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn btn--primary" disabled={!valid}>
            Save
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit}>
        <TextField
          label="Score"
          type="number"
          inputMode="numeric"
          step={1}
          min={0}
          hint="A whole number, 0 or more."
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
        />
      </form>
    </Dialog>
  )
}

function AddPlayersDialog({
  open,
  onClose,
  players,
  onBoard,
  pendingId,
  error,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  players: { id: string; name: string }[]
  onBoard: Set<string>
  pendingId?: string
  error?: string
  onAdd: (player: { id: string; name: string }) => void
}) {
  const [query, setQuery] = useState('')
  // Clear the search each time the dialog opens.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setQuery('')
  }

  const available = players
    .filter((p) => !onBoard.has(p.id))
    .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add players"
      description="Players appear here once they’ve created an account."
      footer={
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="stack">
        <div className="search">
          <Search size={16} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Search players"
            aria-label="Search players"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {error && <ErrorBanner message={error} />}
        {available.length === 0 ? (
          <p className="muted" style={{ textAlign: 'center', margin: '1rem 0' }}>
            {query ? 'No players match.' : 'Everyone’s already on this leaderboard.'}
          </p>
        ) : (
          <ul className="picker">
            <AnimatePresence initial={false}>
              {available.map((player) => (
                <motion.li
                  key={player.id}
                  layout="position"
                  exit={{ opacity: 0, height: 0 }}
                  transition={motionPresets.fade}
                >
                  <div className="picker__row">
                    <Avatar name={player.name} size={28} />
                    <span className="picker__name">{player.name}</span>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => onAdd(player)}
                      disabled={pendingId === player.id}
                      aria-label={`Add ${player.name}`}
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </Dialog>
  )
}
