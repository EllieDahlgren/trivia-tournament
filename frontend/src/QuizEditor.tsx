import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { request } from './api'
import { blankQuestion } from './quiz'
import type { Question, Quiz } from './quiz'

export default function QuizEditor({ initial, onDone }: { initial: Quiz; onDone: () => void }) {
  const [quiz, setQuiz] = useState(initial)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function update(index: number, changes: Partial<Question>) {
    setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => i === index ? { ...q, ...changes } : q) })
  }

  async function save(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const path = quiz.id ? `/api/quizzes/${quiz.id}/` : '/api/quizzes/'
      await request(path, quiz.id ? 'PUT' : 'POST', quiz)
      onDone()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Save failed.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save}>
      <label>Quiz title{' '}
        <input value={quiz.title} maxLength={100} required
          onChange={e => setQuiz({ ...quiz, title: e.target.value })} />
      </label>
      <p>
        <label>
          <input type="checkbox" checked={quiz.is_public ?? false}
            onChange={e => setQuiz({ ...quiz, is_public: e.target.checked })} />
          {' '}Public (anyone can host this quiz)
        </label>
      </p>
      
      {quiz.questions.map((q, i) => (
        <fieldset key={i}>
          <legend>Question {i + 1}</legend>
          <input aria-label="Question text" placeholder="Question" value={q.text}
            maxLength={200} required onChange={e => update(i, { text: e.target.value })} />
          {q.choices.map((choice, c) => (
            <div key={c}>
              <input type="radio" name={`correct-${i}`} aria-label={`Choice ${c + 1} is correct`}
                checked={q.correct_index === c} onChange={() => update(i, { correct_index: c })} />
              <input aria-label={`Choice ${c + 1}`} placeholder={`Choice ${c + 1}`} value={choice}
                maxLength={100} required
                onChange={e => update(i, { choices: q.choices.map((old, n) => n === c ? e.target.value : old) })} />
            </div>
          ))}
          <label>Seconds{' '}
            <input type="number" min={5} max={60} value={q.time_limit} required
              onChange={e => update(i, { time_limit: Number(e.target.value) })} />
          </label>{' '}
          {quiz.questions.length > 1 && (
            <button type="button"
              onClick={() => setQuiz({ ...quiz, questions: quiz.questions.filter((_, n) => n !== i) })}>
              Remove question
            </button>
          )}
        </fieldset>
      ))}

      {message && <p role="alert">{message}</p>}
      <button type="button" disabled={quiz.questions.length >= 50}
        onClick={() => setQuiz({ ...quiz, questions: [...quiz.questions, blankQuestion()] })}>
        Add question
      </button>{' '}
      <button disabled={busy}>{busy ? 'Saving...' : 'Save quiz'}</button>{' '}
      <button type="button" onClick={onDone}>Cancel</button>
    </form>
  )
}