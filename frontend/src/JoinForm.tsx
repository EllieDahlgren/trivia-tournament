import { useState } from 'react'

export default function JoinForm({ onJoin }: { onJoin: (code: string) => void }) {
  const [code, setCode] = useState('')

  return (
    <form onSubmit={e => { e.preventDefault(); onJoin(code.toUpperCase()) }}>
      <label>Join code{' '}
        <input value={code} onChange={e => setCode(e.target.value.trim())}
          pattern="[A-Za-z0-9]{6}" maxLength={6} required />
      </label>{' '}
      <button>Join game</button>
    </form>
  )
}