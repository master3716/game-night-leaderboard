import { KeyRound, LogOut, Pencil, Trash2 } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client.ts'
import { useDeletePlayer, useUpdatePlayer } from '../api/queries.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { NameDialog } from '../components/NameDialog.tsx'
import { useToast } from '../components/Toasts.tsx'
import { Avatar, ConfirmDialog, Dialog, ErrorBanner, TextField, TopBar } from '../components/ui.tsx'

type DialogName = 'name' | 'password' | 'delete' | null

export function ProfilePage() {
  const { player, signOut, updatePlayer } = useAuth()
  const toast = useToast()
  const update = useUpdatePlayer(player?.id ?? '')
  const remove = useDeletePlayer(player?.id ?? '')
  const [dialog, setDialog] = useState<DialogName>(null)
  const close = () => setDialog(null)

  if (!player) return null

  function open(next: DialogName) {
    update.reset()
    remove.reset()
    setDialog(next)
  }

  return (
    <>
      <TopBar crumbs={[{ label: 'Profile' }]} />
      <main className="page page--narrow">
        <div className="profile-head">
          <Avatar name={player.name} size={56} />
          <div>
            <h1 className="page-title">{player.name}</h1>
            <p className="muted">
              Playing since {new Date(player.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>

        <section className="card settings">
          <h2 className="settings__heading">Account</h2>
          <div className="settings__row">
            <div>
              <div className="settings__label">Name</div>
              <div className="muted small">{player.name}</div>
            </div>
            <button type="button" className="btn btn--secondary" onClick={() => open('name')}>
              <Pencil size={15} aria-hidden="true" />
              Change
            </button>
          </div>
          <div className="settings__row">
            <div>
              <div className="settings__label">Password</div>
              <div className="muted small">Use at least 8 characters.</div>
            </div>
            <button type="button" className="btn btn--secondary" onClick={() => open('password')}>
              <KeyRound size={15} aria-hidden="true" />
              Change
            </button>
          </div>
          <div className="settings__row">
            <div>
              <div className="settings__label">Sign out</div>
              <div className="muted small">Sign out of Game Night on this device.</div>
            </div>
            <button type="button" className="btn btn--secondary" onClick={signOut}>
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </section>

        <section className="card settings settings--danger">
          <h2 className="settings__heading">Danger zone</h2>
          <div className="settings__row">
            <div>
              <div className="settings__label">Delete account</div>
              <div className="muted small">You won’t be able to sign in again. Past scores stay on their leaderboards.</div>
            </div>
            <button type="button" className="btn btn--danger" onClick={() => open('delete')}>
              <Trash2 size={15} aria-hidden="true" />
              Delete
            </button>
          </div>
        </section>
      </main>

      <NameDialog
        open={dialog === 'name'}
        onClose={close}
        title="Change name"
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

      <PasswordDialog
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

      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={close}
        title="Delete your account?"
        message="You’ll be signed out and won’t be able to sign in again. Your past scores stay on their leaderboards."
        confirmLabel="Delete account"
        pending={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : undefined}
        onConfirm={() => remove.mutate(undefined, { onSuccess: signOut })}
      />
    </>
  )
}

function PasswordDialog({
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
  const formId = useId()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const mismatch = confirm.length > 0 && confirm !== password
  const valid = password.length >= 8 && password === confirm

  function submit(e: FormEvent) {
    e.preventDefault()
    if (valid) onSave(password)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Change password"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn btn--primary" disabled={!valid || pending}>
            {pending ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <form id={formId} className="stack" onSubmit={submit}>
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 8 characters."
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={mismatch ? 'Passwords don’t match.' : undefined}
        />
        {error && <ErrorBanner message={error} />}
      </form>
    </Dialog>
  )
}
