import { useCallback, useEffect, useRef, useState } from 'react'
import Countdown from './Countdown'
import InviteFriends from './InviteFriends'

type Score = { name: string; score: number }
type GameState = { title: string; isHost: boolean; isPlayer: boolean } & (
  | { type: 'LOBBY_STATE' | 'GAME_OVER'; scores: Score[] }
  | { type: 'SCORE_SYNC'; scores: Score[]; answer: string; last: boolean }
  | { type: 'QUESTION'; number: number; total: number; text: string
      choices: string[]; secondsLeft: number; answered: boolean }
)

export default function Lobby({ code, onLeave }: { code: string; onLeave: () => void }) {
  const [game, setGame] = useState<GameState | null>(null)
  const [closed, setClosed] = useState(false)
  const socket = useRef<WebSocket | null>(null)

  useEffect(() => {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(`${protocol}://${location.host}/ws/game/${code}/`)
    socket.current = ws
    ws.onmessage = e => setGame(JSON.parse(e.data))
    ws.onclose = () => setClosed(true)
    return () => {
      ws.onmessage = null
      ws.onclose = null
      ws.close()
    }
  }, [code])

  const send = useCallback((message: object) => socket.current?.send(JSON.stringify(message)), [])
  const sync = useCallback(() => send({ type: 'SYNC' }), [send])
  const next = () => send({ type: 'NEXT_QUESTION' })

  return (
    <section>
      <h2>{game?.title ?? 'Lobby'}</h2>
      <p>Join code: <strong>{code}</strong></p>
      {!closed && game?.type === 'LOBBY_STATE' && <>
        {game.isHost && <label>
          <input type="checkbox" checked={!game.isPlayer}
            onChange={() => send({ type: 'TOGGLE_TEACHER' })} />
          Teacher mode (run the game without playing)
        </label>}
        <InviteFriends code={code} />
      </>}
      {closed ? <p role="alert">Not connected. Check the code; new players can't join a started game.</p>
        : !game ? <p role="status">Connecting...</p>
        : game.type === 'QUESTION' ? <>
          <p>Question {game.number + 1} of {game.total}</p>
          <h3>{game.text}</h3>
          <Countdown key={game.number} seconds={game.secondsLeft} onEnd={sync} />
          <div className="answers">
            {game.choices.map((choice, i) => (
              <button key={i} disabled={!game.isPlayer || game.answered}
                onClick={() => send({ type: 'ANSWER_SUBMIT', number: game.number, choice: i })}>
                {choice}
              </button>
            ))}
          </div>
          {game.answered && <p role="status">Answer locked in.</p>}
        </> : <>
          {game.type === 'SCORE_SYNC' && <p role="status">Correct answer: {game.answer}</p>}
          {game.type === 'GAME_OVER' && <h3>Final results</h3>}
          <h3>Players ({game.scores.length})</h3>
          <ol>{game.scores.map(s => <li key={s.name}>{s.name}: {s.score}</li>)}</ol>
          {game.isHost && game.type !== 'GAME_OVER' && (
            <button onClick={next} disabled={game.scores.length === 0}>
              {game.type === 'LOBBY_STATE' ? 'Start game'
                : game.type === 'SCORE_SYNC' && game.last ? 'Show final results'
                : 'Next question'}
            </button>
          )}
        </>}
      <button onClick={onLeave}>Leave lobby</button>
    </section>
  )
}