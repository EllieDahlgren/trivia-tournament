import { useEffect, useState } from 'react'
import { request } from './api'

type Invite = { id: number; from: string; code: string; title: string }

export default function Invites({ onJoin }: { onJoin: (code: string) => void }) {
  const [invites, setInvites] = useState<Invite[]>([])

  useEffect(() => {
    const load = () => request<{ invites: Invite[] }>('/api/invites/')
      .then(data => setInvites(data.invites))
      .catch(() => {})
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [])

  async function dismiss(id: number) {
    try {
      await request(`/api/invites/${id}/`, 'DELETE')
      setInvites(old => old.filter(i => i.id !== id))
    } catch {
      // it stays in the list so you can try again
    }
  }

  return (
    <div aria-live="polite">
      {invites.map(i => (
        <p key={i.id}>
          {i.from} invited you to {i.title}{' '}
          <button onClick={() => onJoin(i.code)}>Join</button>{' '}
          <button onClick={() => dismiss(i.id)}>Dismiss</button>
        </p>
      ))}
    </div>
  )
}