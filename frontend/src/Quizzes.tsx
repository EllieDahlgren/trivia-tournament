import { useEffect, useState } from 'react'
import { request } from './api'
import QuizEditor from './QuizEditor'
import { blankQuestion } from './quiz'
import type { Quiz } from './quiz'

type Summary = { id: number; title: string; is_public?: boolean; author?: string }
type Lists = { quizzes: Summary[]; public: Summary[] }

export default function Quizzes({ onHost }: { onHost: (code: string) => void }) {
  const [lists, setLists] = useState<Lists | null>(null)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Quiz | null>(null)
  const [message, setMessage] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let stale = false
    request<Lists>(`/api/quizzes/?q=${encodeURIComponent(search)}`)
      .then(data => { if (!stale) setLists(data) })
      .catch(() => { if (!stale) setMessage('Could not load quizzes.') })
    return () => { stale = true }
  }, [search, version])

  async function edit(id: number) {
    try {
      setEditing(await request<Quiz>(`/api/quizzes/${id}/`))
      setMessage('')
    } catch {
      setMessage('Could not open that quiz.')
    }
  }

  async function host(id: number) {
    try {
      const data = await request<{ code: string }>(`/api/quizzes/${id}/host/`, 'POST')
      onHost(data.code)
    } catch {
      setMessage('Could not create a lobby.')
    }
  }

  async function remove(quiz: Summary) {
    if (!window.confirm(`Delete "${quiz.title}"?`)) return
    try {
      await request(`/api/quizzes/${quiz.id}/`, 'DELETE')
      setVersion(v => v + 1)
      setMessage('')
    } catch {
      setMessage('Delete failed.')
    }
  }

  if (editing) {
    return <QuizEditor initial={editing}
      onDone={() => { setEditing(null); setVersion(v => v + 1) }} />
  }

  return (
    <section>
      <h2>My quizzes</h2>
      <button onClick={() => setEditing({ title: '', questions: [blankQuestion()] })}>New quiz</button>{' '}
      <input type="search" aria-label="Search quizzes" placeholder="Search"
        value={search} onChange={e => setSearch(e.target.value)} />
      {message && <p role="alert">{message}</p>}
      {lists === null ? <p role="status">Loading...</p> : <>
        {lists.quizzes.length === 0 ? <p>No quizzes found.</p> : <ul>
          {lists.quizzes.map(q => (
            <li key={q.id}>
              {q.title} ({q.is_public ? 'public' : 'private'}){' '}
              <button onClick={() => host(q.id)}>Host</button>{' '}
              <button onClick={() => edit(q.id)}>Edit</button>{' '}
              <button onClick={() => remove(q)}>Delete</button>
            </li>
          ))}
        </ul>}
        <h2>Public quizzes</h2>
        {lists.public.length === 0 ? <p>No public quizzes found.</p> : <ul>
          {lists.public.map(q => (
            <li key={q.id}>
              {q.title} by {q.author}{' '}
              <button onClick={() => host(q.id)}>Host</button>
            </li>
          ))}
        </ul>}
      </>}
    </section>
  )
}