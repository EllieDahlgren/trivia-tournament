import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { api } from './api'
import type { User } from './api'

export default function AuthForm({ onLogin }: { onLogin: (user: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const { user } = await api(`/api/${mode}/`, { username, password })
      if (user) onLogin(user)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>{mode === 'login' ? 'Log in' : 'Register'}</h2>
      <p>
        <label>Username{' '}
          <input value={username} onChange={e => setUsername(e.target.value)}
            autoComplete="username" required />
        </label>
      </p>
      <p>
        <label>Password{' '}
          <input type="password" value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required />
        </label>
      </p>
      {message && <p role="alert">{message}</p>}
      <button disabled={busy}>{busy ? 'Please wait...' : 'Submit'}</button>{' '}
      <button type="button" disabled={busy}
        onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage('') }}>
        {mode === 'login' ? 'Need an account?' : 'Have an account?'}
      </button>
    </form>
  )
}