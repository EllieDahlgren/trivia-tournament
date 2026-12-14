import { useCallback, useEffect, useState } from 'react'
import { request } from './api'

type Person = { id: number; name: string; bio?: string }
type Data = { friends: Person[]; incoming: Person[]; outgoing: Person[] }

export default function Friends() {
  const [data, setData] = useState<Data>({ friends: [], incoming: [], outgoing: [] })
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(() => request<Data>('/api/friends/').then(setData)
    .catch(() => setMessage('Could not load friends.')), [])

  useEffect(() => { load() }, [load])

  async function change(path: string, method: string, body?: object) {
    setMessage('')
    try {
      await request(path, method, body)
      setName('')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Something went wrong.')
    }
    await load()
  }

  const remove = (p: Person, label: string) => (
    <button onClick={() => change(`/api/friends/${p.id}/`, 'DELETE')}>{label}</button>
  )

  return (
    <section>
      <h2>Friends</h2>
      <form onSubmit={e => { e.preventDefault(); change('/api/friends/', 'POST', { username: name }) }}>
        <input aria-label="Friend's username" placeholder="Username" value={name} required
          onChange={e => setName(e.target.value)} />{' '}
        <button>Send request</button>
      </form>
      {message && <p role="alert">{message}</p>}
      <ul>
        {data.incoming.map(p => (
          <li key={p.id}>{p.name} wants to be friends{' '}
            <button onClick={() => change(`/api/friends/${p.id}/`, 'PUT')}>Accept</button>{' '}
            {remove(p, 'Decline')}
          </li>
        ))}
        {data.outgoing.map(p => <li key={p.id}>Waiting for {p.name} {remove(p, 'Cancel')}</li>)}
        {data.friends.map(p => <li key={p.id}>{p.name}: {p.bio || 'No bio yet'} {remove(p, 'Remove')}</li>)}
      </ul>
    </section>
  )
}