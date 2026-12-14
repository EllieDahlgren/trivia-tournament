import { useEffect, useState } from 'react'
import { api } from './api'
import type { User } from './api'
import AuthForm from './AuthForm'
import Friends from './Friends'
import JoinForm from './JoinForm'
import Lobby from './Lobby'
import Profile from './Profile'
import Quizzes from './Quizzes'
import Invites from './Invites'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [code, setCode] = useState('')
  const [page, setPage] = useState<'play' | 'profile'>('play')

  useEffect(() => {
    api('/api/me/')
      .then(data => setUser(data.user))
      .catch(() => setMessage('Could not reach the server.'))
      .finally(() => setLoading(false))
  }, [])

  async function logOut() {
    try {
      await api('/api/logout/', {})
      setUser(null)
      setCode('')
      setPage('play')
      setMessage('')
    } catch {
      setMessage('Log out failed. Please try again.')
    }
  }

  return (
    <main>
      <h1>Trivia Tournament</h1>
      {message && <p role="alert">{message}</p>}
      {loading ? <p role="status">Loading...</p> : user ? (
        <>
          <p>Signed in as {user.username}</p>
          <button onClick={logOut}>Log out</button>
          {code ? <Lobby code={code} onLeave={() => setCode('')} /> : <>
            <nav>
              <button onClick={() => setPage('play')}
                aria-current={page === 'play' ? 'page' : undefined}>Play</button>{' '}
              <button onClick={() => setPage('profile')}
                aria-current={page === 'profile' ? 'page' : undefined}>Profile</button>
            </nav>
            <Invites onJoin={setCode} />
            {page === 'play' ? <>
              <JoinForm onJoin={setCode} />
              <Quizzes onHost={setCode} />
            </> : <>
              <Profile />
              <Friends />
            </>}
          </>}
        </>
      ) : <AuthForm onLogin={setUser} />}
    </main>
  )
}