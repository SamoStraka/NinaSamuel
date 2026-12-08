import { useEffect, useRef, useState } from 'react'
import { Camera, Check, Download, ExternalLink, Gift, Heart, Lightbulb, LockKeyhole, Music, Quote, Smile, Sparkles, X } from 'lucide-react'
import { FestiveShell } from '@/components/FestiveShell'
import ScratchCard from '@/components/ScratchCard'
import SudokuGame from '@/components/SudokuGame'
import PicturePuzzle from '@/components/PicturePuzzle'
import CrosswordGame from '@/components/CrosswordGame'
import RiddleGame from '@/components/RiddleGame'
import QuizGame from '@/components/QuizGame'
import AdventWreath from '@/components/AdventWreath'
import { ADVENT_CONTENT_URL } from '@/config'
import { ADVENT_DAYS, isAdventDayAvailable, isMorningMessageTime, isValidDayOrder, parseAdventContent, safeLocalMediaUrl, safeMediaUrl, shuffleDays, type AdventContent, type AdventEntry } from '@/lib/advent'
import { safeHttpUrl } from '@/lib/scratch'
import { downloadCouponPng } from '@/lib/coupon'

const OPENED_KEY = 'advent-opened-days'
const ORDER_KEY = 'advent-day-order'

function loadDayOrder(): number[] {
  try {
    const stored: unknown = JSON.parse(globalThis.localStorage?.getItem(ORDER_KEY) ?? 'null')
    if (isValidDayOrder(stored)) return stored
  } catch (error) {
    console.warn('Could not read the calendar tile order', error)
  }
  return shuffleDays()
}

function loadOpened(): Set<number> {
  try {
    const stored = JSON.parse(globalThis.localStorage?.getItem(OPENED_KEY) ?? '[]')
    return new Set(Array.isArray(stored) ? stored.filter(Number.isInteger) : [])
  } catch {
    return new Set()
  }
}

function saveOpened(days: Set<number>) {
  try {
    globalThis.localStorage?.setItem(OPENED_KEY, JSON.stringify([...days]))
  } catch {
    // Storage may be unavailable (private mode); opening still works for this visit.
  }
}

async function fetchAdventContent(signal: AbortSignal): Promise<AdventContent> {
  const response = await fetch(ADVENT_CONTENT_URL, { signal, cache: 'no-cache' })
  if (!response.ok) throw new Error(`Could not load ${ADVENT_CONTENT_URL}`)
  return parseAdventContent(await response.json())
}

export function AdventEntryView({ day, entry }: { day: number; entry?: AdventEntry }) {
  const [imageError, setImageError] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [downloadError, setDownloadError] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const couponImage = useRef<HTMLImageElement>(null)
  if (!entry) return <p className="muted-copy">Tichá chvíľka len pre teba. Na tento deň zatiaľ nič nepribudlo.</p>
  if (entry.type === 'poem') {
    return (
      <div className="poem-paper">
        <Heart className="poem-heart" size={20} fill="currentColor" aria-hidden="true" />
        <p className="poem-text">{entry.content}</p>
        <Heart className="poem-heart" size={16} fill="currentColor" aria-hidden="true" />
      </div>
    )
  }
  if (entry.type === 'link') {
    const url = safeHttpUrl(entry.content.trim())
    return (
      <div className="surprise-card surprise-link">
        <span className="surprise-icon-wrap"><ExternalLink size={24} aria-hidden="true" /></span>
        <span className="surprise-kicker">IDEME TROCHU MIMO</span>
        <p className="surprise-card-text">{entry.comment ?? 'Za týmito dvierkami na teba čaká výnimočné prekvapenie.'}</p>
        {url
          ? <a href={url} target="_blank" rel="noopener noreferrer" className="primary-button">Otvoriť link <ExternalLink size={16} aria-hidden="true" /></a>
          : <p role="alert">Odkaz na prekvapenie nie je platný.</p>}
      </div>
    )
  }
  if (entry.type === 'audio') {
    const src = safeMediaUrl(entry.content)
    return (
      <div className="surprise-card surprise-audio-card">
        <span className="surprise-icon-wrap"><Music size={25} aria-hidden="true" /></span>
        <span className="surprise-kicker">CHVÍĽKA NA POČÚVANIE</span>
        <h3>Odkaz pre teba</h3>
        <p className="surprise-card-text">Stlač prehrávanie a uži si chvíľku vytvorenú len pre teba.</p>
        {src && !audioError
          ? <audio className="surprise-audio" controls preload="metadata" src={src} onError={() => setAudioError(true)} aria-label={`Zvukový odkaz na deň ${day}`} />
          : <p role="alert">Zvukový odkaz sa nepodarilo načítať.</p>}
      </div>
    )
  }
  if (entry.type === 'challenge') {
    return (
      <div className="surprise-card surprise-challenge">
        <span className="surprise-icon-wrap"><Sparkles size={24} aria-hidden="true" /></span>
        <span className="surprise-kicker">TVOJA MALÁ MISIA</span>
        <h3>Malá výzva</h3>
        <p className="surprise-card-text">{entry.content}</p>
        {entry.funFact && (
          <details className="riddle-answer">
            <summary>Prečo?</summary>
            <p>{entry.funFact}</p>
          </details>
        )}
      </div>
    )
  }
  if (entry.type === 'riddle') {
    return <RiddleGame key={`${day}:${entry.content}:${entry.answer}`} entry={entry} />
  }
  if (entry.type === 'fact') {
    const src = entry.image ? safeMediaUrl(entry.image) : null
    return (
      <div className="surprise-card surprise-fact">
        <span className="surprise-icon-wrap"><Lightbulb size={24} aria-hidden="true" /></span>
        <span className="surprise-kicker">RANDOM FACT</span>
        <h3 className={entry.title ? 'fact-title' : undefined}>{entry.title || 'Vedela si?'}</h3>
        <p className={`surprise-card-text${entry.content.includes('\n') ? ' fact-text-multiline' : ''}`}>{entry.content}</p>
        {entry.image && (src && !imageError
          ? <img src={src} alt={`Obrázok k zaujímavosti na deň ${day}`} className="fact-image" onError={() => setImageError(true)} />
          : <p role="alert">Obrázok k zaujímavosti sa nepodarilo načítať.</p>)}
      </div>
    )
  }
  if (entry.type === 'quote') {
    return (
      <blockquote className="surprise-card surprise-quote">
        <span className="surprise-icon-wrap"><Quote size={24} aria-hidden="true" /></span>
        <span className="surprise-kicker">SLOVÁ, KTORÉ SI MÔŽEŠ UCHOVAŤ</span>
        <p className="surprise-card-text">&ldquo;{entry.content}&rdquo;</p>
        {entry.author && <cite>&mdash; {entry.author}</cite>}
      </blockquote>
    )
  }
  if (entry.type === 'sudoku') {
    return <SudokuGame puzzle={entry.content} />
  }
  if (entry.type === 'puzzle') {
    return <PicturePuzzle day={day} image={entry.content} />
  }
  if (entry.type === 'crossword') {
    return <CrosswordGame day={day} puzzle={entry.crossword} resultMessage={entry.resultMessage} />
  }
  if (entry.type === 'quiz') {
    return <QuizGame key={`${day}:${JSON.stringify(entry.questions)}`} day={day} questions={entry.questions} content={entry.content} />
  }
  if (entry.type === 'joke') {
    return (
      <div className="surprise-card surprise-joke">
        <span className="surprise-icon-wrap"><Smile size={26} aria-hidden="true" /></span>
        <span className="surprise-kicker">TROCHU VIANOČNEJ VESELOSTI</span>
        <h3>Pre úsmev</h3>
        <p className="surprise-card-text">{entry.content}</p>
        {entry.punchline
          ? <details className="riddle-answer"><summary>Odhaliť pointu</summary><p>{entry.punchline}</p></details>
          : <p role="alert">Pointa tohto vtipu ešte nebola pridaná.</p>}
      </div>
    )
  }
  if (entry.type === 'coupon') {
    const src = entry.image ? safeLocalMediaUrl(entry.image) : null
    return (
      <div className="surprise-card surprise-coupon">
        <span className="surprise-icon-wrap"><Gift size={24} aria-hidden="true" /></span>
        <span className="surprise-kicker">KUPÓNIK PRE NINKU</span>
        <p className="surprise-card-text">{entry.content}</p>
        {src && !imageError
          ? <>
              <img ref={couponImage} src={src} alt={`Obrázok kupónu na deň ${day}`} className="coupon-image" onLoad={() => setImageLoaded(true)} onError={() => setImageError(true)} />
              <button type="button" className="primary-button" disabled={!imageLoaded} onClick={() => {
                try {
                  if (!couponImage.current) throw new Error('Coupon image is unavailable')
                  downloadCouponPng(couponImage.current, day)
                  setDownloadError(false)
                } catch (error) {
                  console.error('Could not download coupon', error)
                  setDownloadError(true)
                }
              }}><Download size={16} aria-hidden="true" /> Stiahnuť kupón</button>
              {downloadError && <p role="alert">Kupón sa nepodarilo stiahnuť. Skús to prosím znova.</p>}
            </>
          : <p role="alert">Obrázok kupónu sa nepodarilo načítať. Použi lokálnu cestu k obrázku.</p>}
      </div>
    )
  }
  const src = safeMediaUrl(entry.content)
  return (
    <figure className="surprise-photo">
      {src && !imageError
        ? <img src={src} alt={`Prekvapenie na deň ${day}`} onError={() => setImageError(true)} />
        : <p role="alert">Obrázok prekvapenia sa nepodarilo načítať.</p>}
      <figcaption><Camera size={15} aria-hidden="true" /> Malá chvíľka na pamiatku <Heart size={13} fill="currentColor" aria-hidden="true" /></figcaption>
    </figure>
  )
}

export function AdventDialog({ day, entry, opened, loading, loadError, onReveal, onClose, onRetry }: {
  day: number
  entry?: AdventEntry
  opened: boolean
  loading: boolean
  loadError: boolean
  onReveal: () => void
  onClose: () => void
  onRetry: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const isGame = opened && entry && ['riddle', 'quiz', 'crossword', 'sudoku', 'puzzle'].includes(entry.type)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])
  return (
    <dialog ref={dialog} onCancel={onClose} aria-label={`Prekvapenie na deň ${day}`} className={`surprise-dialog${isGame ? ' surprise-dialog-game' : ''}`}>
      <div className="surprise-dialog-header">
        <div className="surprise-dialog-brand">
          <span className="surprise-day-heart" aria-hidden="true">
            <Heart fill="currentColor" strokeWidth={1} />
            <span>{day}</span>
          </span>
          <p className="eyebrow" lang="en">A LITTLE<br /> EVERYDAY MAGIC <Sparkles size={13} aria-hidden="true" /></p>
        </div>
        <button type="button" autoFocus className="close-button" onClick={onClose} aria-label="Zavrieť prekvapenie"><X size={20} aria-hidden="true" /></button>
      </div>
      {loading
        ? <p role="status">Pripravujeme tvoje prekvapenie...</p>
        : loadError
          ? <div role="alert" className="space-y-4">
              <p>Prekvapenie sa nepodarilo načítať. Skús to znova.</p>
              <button type="button" className="calendar-action" onClick={onRetry}>Skúsiť znova</button>
            </div>
          : opened
            ? <div className="surprise-dialog-content" aria-live="polite">
                {entry?.morningMessage && isMorningMessageTime(day, new Date(), entry.unlockDate) && (
                  <p className="morning-message"><Heart size={16} fill="currentColor" aria-hidden="true" /> <span>{entry.morningMessage}</span></p>
                )}
                <AdventEntryView day={day} entry={entry} />
              </div>
            : <ScratchCard disabled={false} onReveal={onReveal} />}
    </dialog>
  )
}

export default function AdventPage() {
  const [opened, setOpened] = useState(loadOpened)
  const [dayOrder] = useState(loadDayOrder)
  const [selected, setSelected] = useState<number | null>(null)
  const [content, setContent] = useState<AdventContent | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const now = new Date()
    const nextUpdate = now.getHours() < 9
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timer = globalThis.setTimeout(() => setToday(new Date()), nextUpdate.getTime() - now.getTime())
    return () => globalThis.clearTimeout(timer)
  }, [today])

  useEffect(() => {
    const refresh = () => setToday(new Date())
    globalThis.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      globalThis.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  useEffect(() => {
    try {
      globalThis.localStorage?.setItem(ORDER_KEY, JSON.stringify(dayOrder))
    } catch (error) {
      console.warn('Could not save the calendar tile order', error)
    }
  }, [dayOrder])

  useEffect(() => {
    const controller = new AbortController()
    fetchAdventContent(controller.signal).then(setContent).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        console.error('Could not load advent calendar content', error)
        setLoadError(true)
      }
    })
    return () => controller.abort()
  }, [retry])

  const retryLoading = () => {
    setLoadError(false)
    setRetry((current) => current + 1)
  }

  const openedCount = Array.from({ length: ADVENT_DAYS }, (_, index) => index + 1)
    .filter((day) => opened.has(day)).length
  const reveal = (day: number) => setOpened((current) => {
    const entry = content?.[day]
    if (!isAdventDayAvailable(day, new Date(), entry?.unlockDate)) return current
    const next = new Set(current).add(day)
    saveOpened(next)
    return next
  })

  return (
    <FestiveShell>
      <div className="calendar-page">
        <div className="calendar-decoration">
          {today.getMonth() === 11 && today.getDate() >= 24 ? (
          <svg className="hero-illustration" viewBox="0 0 170 190" fill="none" aria-hidden="true">
            <circle cx="87" cy="93" r="72" fill="#F6E8C9" fillOpacity=".08" />
            <circle cx="87" cy="93" r="57" stroke="#E7D5AE" strokeOpacity=".2" />
            <path d="M25 155c35-13 81-13 121 0" stroke="#E7D5AE" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" />
            <path d="M80 137h15l-2-22H82l-2 22Z" fill="#C99D70" />
            <path d="M87 31 58 79h14l-25 34h14l-15 22h82l-15-22h14l-25-34h14L87 31Z" fill="#92AB8A" />
            <path d="M87 42 65 80h11l-19 29h11l-12 18h63l-12-18h11L99 80h11L87 42Z" fill="#B3C4A5" />
            <path d="m87 17 2.4 6.7 7.1.3-5.6 4.4 1.8 6.9-5.7-3.8-5.7 3.8 1.8-6.9-5.6-4.4 7.1-.3L87 17Z" fill="#EDCF91" />
            <path d="M73 87c9 5 19 5 28 0M64 111c15 6 31 6 46 0" stroke="#F3DCAD" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="77" cy="101" r="2.5" fill="#BA5B54" /><circle cx="98" cy="102" r="2.5" fill="#F1DBA9" />
            <rect x="34" y="130" width="23" height="22" rx="3" fill="#AF554F" /><path d="M45.5 130v22M34 138h23" stroke="#F2D9B6" strokeWidth="2" />
            <rect x="116" y="135" width="20" height="17" rx="3" fill="#D6B887" /><path d="M126 135v17M116 141h20" stroke="#FFF5DB" strokeWidth="2" />
            <path d="M27 58v10m-5-5h10M139 56v12m-6-6h12M131 104v8m-4-4h8M37 100v8m-4-4h8" stroke="#E8D3A4" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="43" cy="80" r="1.5" fill="#E8D3A4" /><circle cx="133" cy="83" r="1.5" fill="#E8D3A4" />
          </svg>
          ) : <AdventWreath today={today} />}
        </div>
        <div className="calendar-section-heading">
          <div>
            <span className="calendar-kicker" lang="en">A LITTLE JOY AWAITS</span>
            <h1>Ninkin kalendár</h1>
          </div>
          <span className="calendar-count" aria-label={`Otvorených dní: ${openedCount} z ${ADVENT_DAYS}`}>{openedCount} <span>/ {ADVENT_DAYS}</span></span>
        </div>
        {content === null && !loadError && <p role="status">Pripravujeme tvoj kalendár...</p>}
        {loadError && (
          <div role="alert" className="empty-state space-y-4">
            <p>Obsah kalendára sa nepodarilo načítať. Skontroluj advent-calendar.json a skús to znova.</p>
            <button type="button" className="calendar-action" onClick={retryLoading}>Skúsiť znova</button>
          </div>
        )}
        <div className="door-grid">
          {dayOrder.map((day) => {
            const wasOpened = opened.has(day)
            const entry = content?.[day]
            const unlockDate = entry?.unlockDate
            const locked = !wasOpened && !isAdventDayAvailable(day, today, unlockDate)
            return (
              <button type="button" key={day} disabled={locked} onClick={() => setSelected(day)}
                aria-label={`Deň ${day}: ${wasOpened ? 'otvorené, pozrieť prekvapenie' : locked ? `zamknuté do ${unlockDate ?? 'určeného dňa'}` : 'zotri a odhaľ prekvapenie'}`}
                className={`day-door ${wasOpened ? 'is-opened' : locked ? 'is-locked' : 'is-available'}`}>
                <span className="door-status-icon" aria-hidden="true">{wasOpened ? <Check size={14} /> : locked ? <LockKeyhole size={14} /> : <Sparkles size={14} />}</span>
                <span className="door-label" lang="en">DAY</span>
                <span className="door-number">{day}</span>
                <span className="door-state">{wasOpened ? 'Otvorené' : locked ? 'Zamknuté' : 'Otvor ma'}</span>
              </button>
            )
          })}
        </div>
        {selected !== null && (
          <AdventDialog key={selected} day={selected} entry={content?.[selected]} opened={opened.has(selected)}
            loading={content === null && !loadError}
            loadError={loadError} onReveal={() => reveal(selected)}
            onClose={() => setSelected(null)} onRetry={retryLoading} />
        )}
      </div>
    </FestiveShell>
  )
}
