import { Crown, Ellipsis, Minus, Pencil, Plus, Search, Trash2, UserPlus, Users } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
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
} from '../api/queries.ts'
import { NameSheet } from '../components/NameSheet.tsx'
import { useToast } from '../components/Toasts.tsx'
import { springs } from '../components/design.ts'
import { Avatar, ConfirmSheet, EmptyState, ErrorBanner, Loading, NavBar, PageHeader, Sheet, TextField } from '../components/ui.tsx'

type Ranked = LeaderboardEntry & { rank: number; name: string }
type Dialog = 'menu' | 'rename' | 'delete' | 'add' | { scoreFor: Ranked } | { removeFor: Ranked } | null

const medalColors = ['var(--gold)', 'var(--silver)', 'var(--bronze)']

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

  const [dialog, setDialog] = useState<Dialog>(null)
  const [editing, setEditing] = useState(false)
  const close = () => setDialog(null)

  const names = useMemo(() => new Map((players.data ?? []).map((p) => [p.id, p.name])), [players.data])
  const ranked = useMemo(() => rank(entries.data ?? [], names), [entries.data, names])

  // The leader has points and is strictly ahead; nobody leads a tie or an
  // all-zero board. Celebrate when that changes (not on first load).
  const top = ranked[0]
  const leader = top && top.score > 0 && top.score > (ranked[1]?.score ?? -Infinity) ? top : undefined
  const previousLeader = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!entries.isSuccess) return
    if (previousLeader.current !== undefined && leader && leader.player_id !== previousLeader.current) {
      toast(`${leader.name} takes the lead!`, <Crown size={18} className="crown" aria-hidden="true" />)
    }
    previousLeader.current = leader?.player_id ?? ''
  }, [leader, entries.isSuccess, toast])

  const name = leaderboard.data?.name ?? ''
  const gameName = game.data?.name ?? 'Game'
  const backTo = leaderboard.data ? `/games/${leaderboard.data.game_id}` : '/'

  if (leaderboard.error) {
    return (
      <>
        <NavBar back={{ label: 'Back', to: '/' }} />
        <main className="screen">
          <ErrorBanner message={errorMessage(leaderboard.error)} />
        </main>
      </>
    )
  }

  const changeScore = (entry: Ranked, score: number) => {
    tap()
    setScore.mutate({ playerId: entry.player_id, score }, { onError: (e) => toast(errorMessage(e)) })
  }

  return (
    <>
      <NavBar
        title={name}
        back={{ label: gameName, to: backTo }}
        trailing={
          <>
            {ranked.length > 0 && (
              <button type="button" className="btn btn--plain" onClick={() => setEditing((e) => !e)}>
                {editing ? 'Done' : 'Edit'}
              </button>
            )}
            <button type="button" className="icon-btn" onClick={() => setDialog('menu')} aria-label="Leaderboard options">
              <Ellipsis size={24} />
            </button>
          </>
        }
      />

      <main className="screen">
        {leaderboard.isPending ? (
          <Loading />
        ) : (
          <>
            <PageHeader title={name} subtitle={gameName} />

            {entries.error && <ErrorBanner message={errorMessage(entries.error)} />}
            {entries.isPending && <Loading label="Loading scores" />}

            {entries.isSuccess && ranked.length === 0 && (
              <EmptyState
                icon={<Users size={30} />}
                title="No Players Yet"
                message="Add everyone who’s playing. Scores start at zero."
                action={
                  <button type="button" className="btn btn--filled" onClick={() => (addEntry.reset(), setDialog('add'))}>
                    <UserPlus size={20} aria-hidden="true" />
                    Add Players
                  </button>
                }
              />
            )}

            {ranked.length > 0 && (
              <LayoutGroup>
                {/* Wait for the first points: a podium of three tied zeros says nothing. */}
                {ranked[0].score > 0 && <Podium top={ranked.slice(0, 3)} leaderId={leader?.player_id} />}

                <h2 className="section-header">Standings</h2>
                <ul className="list glass">
                  <AnimatePresence initial={false}>
                    {ranked.map((entry) => (
                      <motion.li
                        key={entry.player_id}
                        layout="position"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={springs.snappy}
                      >
                        <div className="rank-row">
                          <AnimatePresence initial={false}>
                            {editing && (
                              <motion.button
                                type="button"
                                className="remove-btn"
                                aria-label={`Remove ${entry.name}`}
                                onClick={() => (removeEntry.reset(), setDialog({ removeFor: entry }))}
                                initial={{ scale: 0, width: 0, marginRight: -12 }}
                                animate={{ scale: 1, width: 28, marginRight: 0 }}
                                exit={{ scale: 0, width: 0, marginRight: -12 }}
                                transition={springs.snappy}
                              >
                                <Minus size={18} strokeWidth={3} aria-hidden="true" />
                              </motion.button>
                            )}
                          </AnimatePresence>
                          <span className="rank-row__rank numeric">{entry.rank}</span>
                          <Avatar name={entry.name} size={38} />
                          <span className="row__main row__title headline">{entry.name}</span>
                          <div className="stepper" role="group" aria-label={`${entry.name}'s score`}>
                            <button
                              type="button"
                              aria-label={`Subtract a point from ${entry.name}`}
                              onClick={() => changeScore(entry, entry.score - 1)}
                            >
                              <Minus size={18} strokeWidth={2.6} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="score numeric"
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
                              <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>

                <button
                  type="button"
                  className="btn btn--tinted btn--block"
                  style={{ marginTop: '0.875rem' }}
                  onClick={() => (addEntry.reset(), setDialog('add'))}
                >
                  <UserPlus size={20} aria-hidden="true" />
                  Add Players
                </button>
              </LayoutGroup>
            )}
          </>
        )}
      </main>

      <Sheet open={dialog === 'menu'} onClose={close} title={name}>
        <ul className="list glass">
          <li>
            <button
              type="button"
              className="row row--accent"
              onClick={() => (updateLeaderboard.reset(), setDialog('rename'))}
              data-autofocus
            >
              <Pencil size={20} aria-hidden="true" /> Rename Leaderboard
            </button>
          </li>
          <li>
            <button type="button" className="row row--danger" onClick={() => (deleteLeaderboard.reset(), setDialog('delete'))}>
              <Trash2 size={20} aria-hidden="true" /> Delete Leaderboard
            </button>
          </li>
        </ul>
      </Sheet>

      <NameSheet
        open={dialog === 'rename'}
        onClose={close}
        title="Rename Leaderboard"
        label="Name"
        initialValue={name}
        submitLabel="Save"
        pending={updateLeaderboard.isPending}
        error={updateLeaderboard.error ? errorMessage(updateLeaderboard.error) : undefined}
        onSubmit={(newName) => updateLeaderboard.mutate({ name: newName }, { onSuccess: close })}
      />

      <ConfirmSheet
        open={dialog === 'delete'}
        onClose={close}
        title={`Delete ${name}?`}
        message="Everyone’s scores on this leaderboard will be deleted. This can’t be undone."
        confirmLabel="Delete Leaderboard"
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

      <ConfirmSheet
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

      <ScoreSheet
        entry={dialog && typeof dialog === 'object' && 'scoreFor' in dialog ? dialog.scoreFor : null}
        onClose={close}
        onSave={(entry, score) => {
          changeScore(entry, score)
          close()
        }}
      />

      <AddPlayersSheet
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

// ---- Podium -----------------------------------------------------------------

function Podium({ top, leaderId }: { top: Ranked[]; leaderId?: string }) {
  // Second place on the left, first in the middle, third on the right.
  const order = [top[1], top[0], top[2]]
  return (
    <div className="podium">
      {order.map((entry, column) => {
        if (!entry) return <div key={`empty-${column}`} />
        const isFirst = column === 1
        return (
          <motion.div
            key={entry.player_id}
            layoutId={`podium-${entry.player_id}`}
            className={`podium__spot glass ${isFirst ? 'podium__spot--1' : ''}`}
            transition={springs.bouncy}
          >
            <div style={{ height: 26 }}>
              {entry.player_id === leaderId && (
                <motion.div
                  key={leaderId}
                  initial={{ scale: 0, rotate: -30, y: 8 }}
                  animate={{ scale: 1, rotate: 0, y: 0 }}
                  transition={springs.bouncy}
                >
                  <Crown size={26} className="crown" aria-label="Leader" />
                </motion.div>
              )}
            </div>
            <Avatar name={entry.name} size={isFirst ? 64 : 52} />
            <span className="podium__name">{entry.name}</span>
            <span className="podium__score numeric">
              <RollingNumber value={entry.score} />
            </span>
            <span className="podium__medal numeric" style={{ background: medalColors[entry.rank - 1] ?? 'var(--fill-strong)' }}>
              {entry.rank}
            </span>
          </motion.div>
        )
      })}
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
            enter: (d: number) => ({ y: `${d * 70}%`, opacity: 0, scale: 0.8 }),
            center: { y: 0, opacity: 1, scale: 1 },
            exit: (d: number) => ({ y: `${d * -70}%`, opacity: 0, scale: 0.8 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={springs.snappy}
          style={{ gridArea: '1 / 1' }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

// ---- Sheets -----------------------------------------------------------------

function ScoreSheet({
  entry,
  onClose,
  onSave,
}: {
  entry: Ranked | null
  onClose: () => void
  onSave: (entry: Ranked, score: number) => void
}) {
  const [value, setValue] = useState('')
  // Start from the player's current score each time the sheet opens.
  const [shownFor, setShownFor] = useState<Ranked | null>(null)
  if (entry !== shownFor) {
    setShownFor(entry)
    if (entry) setValue(String(entry.score))
  }
  const parsed = Number(value)
  const valid = value.trim() !== '' && Number.isInteger(parsed) && Math.abs(parsed) <= 1_000_000_000

  function submit(e: FormEvent) {
    e.preventDefault()
    if (entry && valid) onSave(entry, parsed)
  }

  return (
    <Sheet
      open={entry !== null}
      onClose={onClose}
      title={entry ? `${entry.name}’s Score` : ''}
      leading={
        <button type="button" className="btn btn--plain" onClick={onClose}>
          Cancel
        </button>
      }
      trailing={
        <button type="submit" form="score-form" className="btn btn--plain" disabled={!valid}>
          Save
        </button>
      }
    >
      <form id="score-form" onSubmit={submit}>
        <TextField
          label="Score"
          type="number"
          inputMode="numeric"
          step={1}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
        />
      </form>
    </Sheet>
  )
}

function AddPlayersSheet({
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
  // Clear the search each time the sheet opens.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setQuery('')
  }

  const available = players
    .filter((p) => !onBoard.has(p.id))
    .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add Players"
      trailing={
        <button type="button" className="btn btn--plain" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="stack">
        <div className="search">
          <Search size={17} aria-hidden="true" />
          <input
            className="field__input"
            type="search"
            placeholder="Search"
            aria-label="Search players"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {error && <ErrorBanner message={error} />}
        {available.length === 0 ? (
          <p className="subhead" style={{ textAlign: 'center', margin: '1.5rem 0' }}>
            {query ? 'No players match.' : 'Everyone’s already on this leaderboard.'}
          </p>
        ) : (
          <ul className="list glass">
            <AnimatePresence initial={false}>
              {available.map((player) => (
                <motion.li
                  key={player.id}
                  layout="position"
                  exit={{ opacity: 0, height: 0 }}
                  transition={springs.smooth}
                >
                  <button
                    type="button"
                    className="row"
                    onClick={() => onAdd(player)}
                    disabled={pendingId === player.id}
                  >
                    <Avatar name={player.name} size={34} />
                    <span className="row__main row__title">{player.name}</span>
                    <span className="badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                      <Plus size={16} strokeWidth={3} aria-label="Add" />
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        <p className="footnote" style={{ textAlign: 'center', margin: 0 }}>
          Players appear here once they’ve created an account.
        </p>
      </div>
    </Sheet>
  )
}
