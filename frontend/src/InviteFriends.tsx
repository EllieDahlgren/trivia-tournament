import { useEffect, useState } from 'react'
import { request } from './api'

type Friend = { id: number; name: string }

export default function InviteFriends({ code }: { code: string }) {
  const [friends, setFriends] = useState<Friend[]>([])
  const [sent, setSent] = useState<number[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    request<{ friends: Friend[] }>('/api/friends/')
      .then(data => setFriends(data.friends))
      .catch(() => setMessage('Could not load friends.'))
  }, [])

  async function invite(id: number) {
    try {
      await request(`/api/games/${code}/invite/`, 'POST', { friend: id })
      setSent(old => [...old, id])
      setMessage('')
    } catch {
      setMessage('Could not send the invite.')
    }
  }

  return (
    <div>
      <h3>Invite friends</h3>
      {message && <p role="alert">{message}</p>}
      {friends.map(f => (
        <button key={f.id} disabled={sent.includes(f.id)} onClick={() => invite(f.id)}>
          {sent.includes(f.id) ? `Invited ${f.name}` : `Invite ${f.name}`}
        </button>
      ))}
    </div>
  )
}