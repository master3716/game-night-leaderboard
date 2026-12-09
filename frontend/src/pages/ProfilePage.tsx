import { ChevronRight, KeyRound, LogOut, Pencil, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client.ts'
import { useDeletePlayer, useUpdatePlayer } from '../api/queries.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { NameSheet } from '../components/NameSheet.tsx'
import { useToast } from '../components/Toasts.tsx'
import { springs } from '../components/design.ts'
import { Avatar, ConfirmSheet, ErrorBanner, NavBar, Sheet, TextField } from '../components/ui.tsx'

type Dialog = 'name' | 'password' | 'delete' | null

export function ProfilePage() {
  const { player, signOut, updatePlayer } = useAuth()
  const toast = useToast()
  const update = useUpdatePlayer(player?.id ?? '')
  const remove = useDeletePlayer(player?.id ?? '')
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)

  if (!player) return null

  function open(next: Dialog) {
    update.reset()
    remove.reset()
    setDialog(next)
  }

  return (
    <>
      <NavBar title="Profile" back={{ label: 'Games', to: '/' }} />
      <main className="screen">
        <motion.div
          className="auth__brand"
          style={{ padding: '1rem 0 0.5rem' }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springs.smooth}
        >
          <Avatar name={player.name} size={96} />
          <div>
            <h1 className="title-2">{player.name}</h1>
            <p className="footnote" style={{ margin: '0.25rem 0 0' }}>
              Playing since {new Date(player.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
          </div>
        </motion.div>

        <h2 className="section-header">Account</h2>
        <ul className="list glass">
          <li>
            <button type="button" className="row" onClick={() => open('name')}>
              <Pencil size={20} className="row--accent" aria-hidden="true" />
              <span className="row__main">Change Name</span>
              <ChevronRight className="row__chevron" size={20} aria-hidden="true" />
            </button>
          </li>
          <li>
            <button type="button" className="row" onClick={() => open('password')}>
              <KeyRound size={20} className="row--accent" aria-hidden="true" />
              <span className="row__main">Change Password</span>
              <ChevronRight className="row__chevron" size={20} aria-hidden="true" />
            </button>
          </li>
        </ul>

        <div style={{ height: '1.75rem' }} />
        <ul className="list glass">
          <li>
            <button type="button" className="row row--accent" onClick={signOut}>
              <LogOut size={20} aria-hidden="true" />
              <span className="row__main">Sign Out</span>
            </button>
          </li>
          <li>
            <button type="button" className="row row--danger" onClick={() => open('delete')}>
              <Trash2 size={20} aria-hidden="true" />
              <span className="row__main">Delete Account</span>
            </button>
          </li>
        </ul>
      </main>

      <NameSheet
        open={dialog === 'name'}
        onClose={close}
        title="Change Name"
        label="Name"
        initialValue={player.name}
        maxLength={32}
        submitLabel="Save"
        pending={update.isPending}
        error={update.error ? errorMessage(update.error) : undefined}
        onSubmit={(name) =>
          update.mutate(
            { name },
            {
              onSuccess: (updated) => {
                updatePlayer(updated)
                close()
                toast('Name updated')
              },
            },
          )
        }
      />

      <PasswordSheet
        open={dialog === 'password'}
        onClose={close}
        pending={update.isPending}
        error={update.error ? errorMessage(update.error) : undefined}
        onSave={(password) =>
          update.mutate(
            { password },
            {
              onSuccess: () => {
                close()
                toast('Password changed')
              },
            },
          )
        }
      />

      <ConfirmSheet
        open={dialog === 'delete'}
        onClose={close}
        title="Delete Your Account?"
        message="You’ll be signed out and won’t be able to sign in again. Your past scores stay on their leaderboards."
        confirmLabel="Delete Account"
        pending={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : undefined}
        onConfirm={() => remove.mutate(undefined, { onSuccess: signOut })}
      />
    </>
  )
}

function PasswordSheet({
  open,
  onClose,
  pending,
  error,
  onSave,
}: {
  open: boolean
  onClose: () => void
  pending: boolean
  error?: string
  onSave: (password: string) => void
}) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const mismatch = confirm.length > 0 && confirm !== password
  const valid = password.length >= 8 && password === confirm

  function submit(e: FormEvent) {
    e.preventDefault()
    if (valid) onSave(password)
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Change Password"
      leading={
        <button type="button" className="btn btn--plain" onClick={onClose}>
          Cancel
        </button>
      }
      trailing={
        <button type="submit" form="password-form" className="btn btn--plain" disabled={!valid || pending}>
          {pending ? 'Saving…' : 'Save'}
        </button>
      }
    >
      <form id="password-form" className="stack" onSubmit={submit}>
        <TextField
          label="New Password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 8 characters."
        />
        <TextField
          label="Confirm Password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          hint={mismatch ? 'Passwords don’t match.' : undefined}
        />
        {error && <ErrorBanner message={error} />}
      </form>
    </Sheet>
  )
}
