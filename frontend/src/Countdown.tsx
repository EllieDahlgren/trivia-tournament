import { useEffect, useState } from 'react'

export default function Countdown({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const [left, setLeft] = useState(Math.ceil(seconds))

  useEffect(() => {
    const end = Date.now() + seconds * 1000
    const tick = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 200)
    const done = setTimeout(onEnd, seconds * 1000 + 300)
    return () => { clearInterval(tick); clearTimeout(done) }
  }, [seconds, onEnd])

  return <p role="timer">{left} seconds left</p>
}