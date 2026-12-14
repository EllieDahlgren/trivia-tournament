import { useEffect, useState } from 'react'

type LobbyState = { type: 'LOBBY_STATE'; title: string; isHost: boolean; players: string[] }

export default function Lobby({ code, onLeave }: { code: string; onLeave: () => void }) {
  const [lobby, setLobby] = useState<LobbyState | null>(null)
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(`${protocol}://${location.host}/ws/game/${code}/`)
    ws.onmessage = e => {
      const message: LobbyState = JSON.parse(e.data)
      if (message.type === 'LOBBY_STATE') setLobby(message)
    }
    ws.onclose = () => setClosed(true)
    return () => {
      ws.onmessage = null
      ws.onclose = null
      ws.close()
    }
  }, [code])

  return (
    <section>
      <h2>{lobby?.title ?? 'Lobby'}</h2>
      <p>Join code: <strong>{code}</strong></p>
      {closed ? <p role="alert">Not connected. Check the code and try again.</p>
        : !lobby ? <p role="status">Connecting...</p>
        : <>
          <p>{lobby.isHost ? 'You are the host.' : 'Waiting for the host to start.'}</p>
          <h3>Players ({lobby.players.length})</h3>
          <ul aria-live="polite">{lobby.players.map(name => <li key={name}>{name}</li>)}</ul>
        </>}
      <button onClick={onLeave}>Leave lobby</button>
    </section>
  )
}