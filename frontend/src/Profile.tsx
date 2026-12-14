import { useEffect, useState } from 'react'
import { request } from './api'

type Game = { id: number; title: string; date: string; score: number; rank: number }

export default function Profile() {
  const [bio, setBio] = useState('')
  const [games, setGames] = useState<Game[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    Promise.all([
      request<{ bio: string }>('/api/profile/'),
      request<{ games: Game[] }>('/api/history/'),
    ]).then(([p, h]) => { setBio(p.bio); setGames(h.games) })
      .catch(() => setMessage('Could not load your profile.'))
  }, [])

  async function save() {
    try {
      await request('/api/profile/', 'PUT', { bio })
      setMessage('Bio saved.')
    } catch {
      setMessage('Could not save your bio.')
    }
  }

  return (
    <section>
      <h2>Profile</h2>
      <textarea aria-label="Bio" value={bio} maxLength={200} onChange={e => setBio(e.target.value)} />
      <button onClick={save}>Save bio</button>
      {message && <p role="status">{message}</p>}
      <h2>Game history</h2>
      {games.length === 0 ? <p>No finished games yet.</p> : <ul>
        {games.map(g => (
          <li key={g.id}>
            {g.title}, {new Date(g.date).toLocaleDateString()}: {g.score} points, rank {g.rank}
          </li>
        ))}
      </ul>}
    </section>
  )
}