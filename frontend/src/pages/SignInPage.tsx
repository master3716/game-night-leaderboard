import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client.ts'
import { useLogin, useRegister } from '../api/queries.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import { ErrorBanner, Tabs, TextField } from '../components/ui.tsx'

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
      <div className="auth__brand">
        <img src="/favicon.svg" alt="" width={40} height={40} />
        <h1 className="page-title">Game Night</h1>
        <p className="muted">Keep score. Settle arguments.</p>
      </div>

      <div className="card auth__card">
        <Tabs
          label="Account"
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'sign-in', label: 'Sign in' },
            { value: 'register', label: 'Create account' },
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
              label="Invite code"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              hint="Ask whoever runs your game night for the code."
            />
          )}

          {error && <ErrorBanner message={errorMessage(error)} />}

          <button type="submit" className="btn btn--primary btn--block" disabled={pending}>
            {pending ? 'One moment…' : mode === 'register' ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}
