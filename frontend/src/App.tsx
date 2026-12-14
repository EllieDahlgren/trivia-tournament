import { useEffect, useState } from 'react'
import { api } from './api'
import type { User } from './api'
import AuthForm from './AuthForm'
import Quizzes from './Quizzes'
import JoinForm from './JoinForm'
import Lobby from './Lobby'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [code, setCode] = useState('')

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
            <JoinForm onJoin={setCode} />
            <Quizzes onHost={setCode} />
          </>}
        </>
      ) : <AuthForm onLogin={setUser} />}
    </main>
  )
}