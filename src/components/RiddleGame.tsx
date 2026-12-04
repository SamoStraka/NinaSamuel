import { useId, useState } from 'react'
import { Cookie, Puzzle, Sparkles } from 'lucide-react'
import { safeLocalMediaUrl, type AdventEntry } from '@/lib/advent'
import { isRiddleAnswerCorrect } from '@/lib/riddle'

export default function RiddleGame({ entry }: { entry: Extract<AdventEntry, { type: 'riddle' }> }) {
  const inputId = useId()
  const [guess, setGuess] = useState('')
  const [solved, setSolved] = useState(false)
  const [message, setMessage] = useState('')
  const [imageError, setImageError] = useState(false)
  const image = entry.image ? safeLocalMediaUrl(entry.image) : null

  return (
    <section className="surprise-card surprise-riddle" aria-label="Hádanka">
      <span className="surprise-icon-wrap"><Puzzle size={24} aria-hidden="true" /></span>
      <span className="surprise-kicker">JE TO LOGICKÁ HÁDANKA</span>
      <h3>Malá hádanka</h3>
      <p className="surprise-card-text">{entry.content}</p>
      {!entry.answer ? <p role="alert">Odpoveď na túto hádanku ešte nebola pridaná.</p> : solved ? (
        <div className="sudoku-reward" role="status" aria-live="polite">
          {entry.image && (image && !imageError
            ? <img className="riddle-reward-image" src={image} alt="Obrázok k vyriešenej hádanke" onError={() => setImageError(true)} />
            : <p role="alert">Obrázok odmeny sa nepodarilo načítať.</p>)}
            <p className="surprise-card-text">{entry.answer}</p>
            <h3>PECKAAAAA SI ŠIKULKA</h3>
            <p className="surprise-card-text">Táto cookie je za odmenu len pre teba.</p>
            <div className="sudoku-cookie-art" aria-hidden="true">
              <Sparkles className="sudoku-cookie-sparkle" />
              <Cookie size={54} strokeWidth={1.8} />
          </div>
        </div>
      ) : (
        <form className="riddle-form" onSubmit={(event) => {
          event.preventDefault()
          if (entry.answer && isRiddleAnswerCorrect(guess, entry.answer, entry.acceptedAnswers)) {
            setSolved(true)
            setMessage('')
          } else {
            setMessage('JOOOOOJ nevydalo, skús to znova!')
          }
        }}>
          <label htmlFor={inputId}>Tvoja odpoveď</label>
          <input id={inputId} value={guess} autoComplete="off" required
            onChange={(event) => { setGuess(event.currentTarget.value); setMessage('') }}
            aria-describedby={`${inputId}-message`} />
          <button type="submit" className="calendar-action">Skontrolovať odpoveď</button>
          <p id={`${inputId}-message`} role="status" aria-live="polite">{message}</p>
        </form>
      )}
    </section>
  )
}
