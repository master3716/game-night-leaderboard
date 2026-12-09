import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client.ts'
import { useLogin, useRegister } from '../api/queries.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { springs } from '../components/design.ts'
import { ErrorBanner, Segmented, TextField } from '../components/ui.tsx'

type Mode = 'sign-in' | 'register'

export function SignInPage() {
  const { signIn } = useAuth()
  const login = useLogin()
  const register = useRegister()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')

  const pending = login.isPending || register.isPending
  const error = register.error ?? login.error

  async function submit(e: FormEvent) {
    e.preventDefault()
    const credentials = { name: name.trim(), password }
    try {
      if (mode === 'register') await register.mutateAsync({ ...credentials, invite_code: inviteCode.trim() || undefined })
      const { token, player } = await login.mutateAsync(credentials)
      signIn(token, player)
    } catch {
      // Shown below from the mutation's error state.
    }
  }

  function switchMode(next: Mode) {
    setMode(next)
    login.reset()
    register.reset()
  }

  return (
    <main className="auth">
      <motion.div
        className="auth__card glass"
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={springs.smooth}
      >
        <div className="auth__brand">
          <img className="app-icon" src="/favicon.svg" alt="" />
          <div>
            <h1 className="large-title">Game Night</h1>
            <p className="subhead" style={{ margin: '0.25rem 0 0' }}>
              Keep score. Settle arguments.
            </p>
          </div>
        </div>

        <Segmented
          label="Account"
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'sign-in', label: 'Sign In' },
            { value: 'register', label: 'Create Account' },
          ]}
        />

        <form className="stack" onSubmit={submit}>
          <TextField
            label="Name"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
            hint={mode === 'register' ? 'This is how you’ll appear on leaderboards.' : undefined}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            required
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint={mode === 'register' ? 'At least 8 characters.' : undefined}
          />
          {mode === 'register' && (
            <TextField
              label="Invite Code"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              hint="Ask whoever runs your game night for the code."
            />
          )}

          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={springs.smooth}
              >
                <ErrorBanner message={errorMessage(error)} />
              </motion.div>
            )}
          </AnimatePresence>

          <button type="submit" className="btn btn--filled btn--block" disabled={pending}>
            {pending ? 'One moment…' : mode === 'register' ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </motion.div>
    </main>
  )
}
