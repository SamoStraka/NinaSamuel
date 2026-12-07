import { useEffect, useId, useRef, useState } from 'react'
import { Brain, ExternalLink, RotateCcw } from 'lucide-react'
import { safeMediaUrl } from '@/lib/advent'
import { safeHttpUrl } from '@/lib/scratch'
import { isQuizAnswerCorrect, loadQuizProgress, saveQuizProgress, type QuizProgress, type QuizQuestion } from '@/lib/quiz'

export default function QuizGame({ day, questions, content }: { day: number; questions: QuizQuestion[] | null; content: string }) {
  const inputId = useId()
  const [progress, setProgress] = useState<QuizProgress>(() => questions ? loadQuizProgress(day, questions) ?? { index: 0, answers: [] } : { index: 0, answers: [] })
  const [guess, setGuess] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [imageError, setImageError] = useState(false)
  const slide = useRef<HTMLDivElement>(null)
  const previousStage = useRef(`${progress.index}:${progress.answers.length}`)
  useEffect(() => {
    const stage = `${progress.index}:${progress.answers.length}`
    if (previousStage.current !== stage) slide.current?.focus({ preventScroll: true })
    previousStage.current = stage
  }, [progress.index, progress.answers.length])

  if (!questions) return <p role="alert">Kvíz nemá platné otázky a odpovede.</p>

  const updateProgress = (next: QuizProgress) => {
    setProgress(next)
    setStorageError(!saveQuizProgress(day, questions, next))
  }
  const completed = progress.index === questions.length
  const question = questions[progress.index]
  const answered = !completed && progress.answers.length > progress.index
  const score = progress.answers.filter((answer, index) => isQuizAnswerCorrect(questions[index], answer)).length
  const proofUrl = question?.proof
    ? question.proof.type === 'image' ? safeMediaUrl(question.proof.url) : safeHttpUrl(question.proof.url)
    : null

  return (
    <section className="surprise-card surprise-quiz" aria-label="Kvíz">
      <span className="surprise-icon-wrap"><Brain size={24} aria-hidden="true" /></span>
      <span className="surprise-kicker">NINKA VS. KVÍZ — IDEME NA TO!</span>
      {content && <p className="surprise-card-text">{content}</p>}
      <progress className="quiz-progress-bar" value={progress.answers.length} max={questions.length} aria-label="Zodpovedané otázky" />
      <div className="quiz-slide" ref={slide} tabIndex={-1}
        key={`${progress.index}:${answered}`} aria-live="polite">
      {completed ? (
        <div className="quiz-result">
          <h3>Výsledok: {score} / {questions.length}</h3>
          <p className="surprise-card-text">{score === questions.length
            ? 'Čistý zásah! Ninka, ty si kvízová legenda. Dlžím ti 2 poriadne pusinky .. na vzužitie použi heslo: KVÍZOVÁPUSINKA24!'
            : score / questions.length >= 0.7
              ? 'Pecka, si šikulka! Toto bol ok výkon. Posielam  pusinku! BUT YOU CAN DO BETTER'
              : 'Dnes sa body trochu schovávali. Žiadna dráma, ale popravde som čakal viac od teba'}</p>
          <button type="button" className="calendar-action" onClick={() => {
            updateProgress({ index: 0, answers: [] })
            setGuess('')
            setImageError(false)
          }}><RotateCcw size={16} aria-hidden="true" /> Dáme odvetu! Zahrať znova</button>
        </div>
      ) : (
        <>
          <p className="quiz-progress">Otázka {progress.index + 1} / {questions.length}</p>
          <h3>{question.question}</h3>
          {answered ? (
            <div className={`quiz-feedback ${isQuizAnswerCorrect(question, progress.answers[progress.index]) ? 'is-correct' : 'is-incorrect'}`}>
              <p className="quiz-feedback-title">{isQuizAnswerCorrect(question, progress.answers[progress.index])
                ? 'Správne! ŠIKULKAA, bodík je doma!'
                : 'Nesprávne. Ups, táto nás nachytala! Ideme ďalej.'}</p>
              <p>Správna odpoveď: {question.answer}</p>
              {question.proof && (proofUrl ? question.proof.type === 'image'
                ? imageError
                  ? <p role="alert">Obrázok dôkazu sa nepodarilo načítať.</p>
                  : <img className="quiz-proof-image" src={proofUrl} alt="Dôkaz k odpovedi" onError={() => setImageError(true)} />
                : <a className="quiz-proof-link" href={proofUrl} target="_blank" rel="noopener noreferrer">Pozrieť dôkaz <ExternalLink size={16} aria-hidden="true" /></a>
                : <p role="alert">Odkaz na dôkaz nie je platný.</p>)}
              {question.proof?.comment && <p className="surprise-card-text">{question.proof.comment}</p>}
              <button type="button" className="calendar-action" onClick={() => {
                updateProgress({ ...progress, index: progress.index + 1 })
                setGuess('')
                setImageError(false)
              }}>{progress.index + 1 === questions.length ? 'Tak ako som dopadla?' : 'Poďme na ďalšiu!'}</button>
            </div>
          ) : (
            <form className="quiz-form" onSubmit={(event) => {
              event.preventDefault()
              if (!guess.trim() || (question.options && !question.options.includes(guess))) return
              updateProgress({ ...progress, answers: [...progress.answers, guess.trim()] })
            }}>
              {question.options ? (
                <fieldset>
                  <legend>Vyber jednu odpoveď</legend>
                  {question.options.map((option) => (
                    <label className="quiz-option" key={option}>
                      <input type="radio" name={inputId} value={option} checked={guess === option} required
                        onChange={(event) => setGuess(event.currentTarget.value)} />
                      {option}
                    </label>
                  ))}
                </fieldset>
              ) : (
                <>
                  <label htmlFor={inputId}>Tvoja odpoveď</label>
                  <input id={inputId} value={guess} autoComplete="off" required
                    onChange={(event) => setGuess(event.currentTarget.value)} />
                </>
              )}
              <button type="submit" className="calendar-action" disabled={!guess.trim()}>Toto je moja odpoveď!</button>
            </form>
          )}
        </>
      )}
      </div>
      {storageError && <p role="alert">Pokrok sa nepodarilo uložiť. Skontroluj, či je úložisko prehliadača dostupné.</p>}
    </section>
  )
}
