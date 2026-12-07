import { useRef, useState, type KeyboardEvent } from 'react'
import { RotateCcw } from 'lucide-react'
import { checkCrosswordSolution, getCrosswordSecret, isCrosswordRowCorrect, loadCrosswordProgress, normalizeCrosswordLetter, saveCrosswordProgress, type Crossword } from '@/lib/crossword'

export default function CrosswordGame({ day, puzzle, resultMessage }: { day: number; puzzle: Crossword | null; resultMessage?: string }) {
  const [savedProgress] = useState(() => puzzle ? loadCrosswordProgress(day, puzzle) : null)
  const [board, setBoard] = useState<string[]>(() => savedProgress?.board ?? puzzle?.solution.map(() => '') ?? [])
  const [solved, setSolved] = useState(() => savedProgress?.solved ?? false)
  const [podvody, setPodvody] = useState(() => savedProgress?.podvody ?? 0)
  const [activeClue, setActiveClue] = useState(0)
  const [checked, setChecked] = useState(false)
  const [message, setMessage] = useState('')
  const [storageError, setStorageError] = useState(false)
  const inputs = useRef<Array<HTMLInputElement | null>>([])

  if (!puzzle) return <p role="alert" className="muted-copy">Krížovka nemá platné zadanie. Skontroluj otázky, odpovede a ich pozície.</p>

  const updateBoard = (next: string[]) => {
    setBoard(next)
    setSolved(false)
    setChecked(false)
    setStorageError(!saveCrosswordProgress(day, puzzle, next, undefined, false, podvody))
    setMessage('')
  }
  if (solved) {
    const secret = getCrosswordSecret(puzzle, board)
    const parts = resultMessage?.split('{answer}')
    const validMessage = secret && parts?.length === 2 && resultMessage?.trim()
    return (
      <section className="surprise-card surprise-crossword" aria-label="Krížovka">
        <p className="crossword-result" role="status">
          {validMessage ? <>{parts[0]}<strong className="crossword-result-answer">{secret}</strong>{parts[1]}</> : secret ?? 'Krížovka je vyriešená!'}
        </p>
        {resultMessage !== undefined && !validMessage && <p role="alert">Odkaz k tajničke musí obsahovať presne jedno {'{answer}'} a vyžaduje tajničku.</p>}
        {storageError && <p role="alert">Pokrok sa nepodarilo uložiť. Skontroluj, či je úložisko prehliadača dostupné.</p>}
        <button type="button" className="calendar-action" onClick={() => updateBoard(puzzle.solution.map(() => ''))}>
          <RotateCcw size={16} aria-hidden="true" /> Zahrať znova
        </button>
      </section>
    )
  }
  const chooseClue = (index: number) => {
    inputs.current[puzzle.clues[index].cells[0]]?.focus()
    setActiveClue(index)
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    const row = Math.floor(index / puzzle.columns)
    const column = index % puzzle.columns
    let target: number | undefined
    if (event.key === 'ArrowLeft' && column > 0) target = index - 1
    else if (event.key === 'ArrowRight' && column < puzzle.columns - 1) target = index + 1
    else if (event.key === 'ArrowUp' && row > 0) target = index - puzzle.columns
    else if (event.key === 'ArrowDown' && row < puzzle.rows - 1) target = index + puzzle.columns
    else if (event.key === 'Backspace' && !board[index]) {
      const cells = puzzle.clues[activeClue].cells
      const position = cells.indexOf(index)
      if (position > 0) target = cells[position - 1]
    } else return
    if (target !== undefined && puzzle.solution[target] !== null) {
      event.preventDefault()
      inputs.current[target]?.focus()
    }
  }

  return (
    <section className="surprise-card surprise-crossword" aria-label="Krížovka">
      <span className="surprise-kicker">NINKA MOJA NO PODOPĹŇAJ</span>
      <div className="crossword-board" role="group" aria-label="Hracia plocha krížovky"
        >
        {Array.from({ length: puzzle.rows }, (_, row) => {
          const rowStart = row * puzzle.columns
          const rowIncorrect = checked && !isCrosswordRowCorrect(puzzle, board, row)
          return (
            <div key={row} className="crossword-row">
              <span className="crossword-row-error" role={rowIncorrect ? 'img' : undefined}
                aria-label={rowIncorrect ? `Riadok ${row + 1} nie je správny` : undefined} aria-hidden={!rowIncorrect}>
                {rowIncorrect ? '×' : ''}
              </span>
              <div className="crossword-row-cells" style={{ gridTemplateColumns: `repeat(${puzzle.columns}, minmax(0, 1fr))` }}>
                {puzzle.solution.slice(rowStart, rowStart + puzzle.columns).map((letter, column) => {
                  const index = rowStart + column
                  if (letter === null) return <span key={index} className="crossword-block" aria-hidden="true" />
                  const starting = puzzle.clues.find((clue) => clue.cells[0] === index)
                  return (
                    <div key={index} className={`crossword-cell${puzzle.secretCells?.includes(index) ? ' is-secret' : ''}`}>
                      {starting && <span className="crossword-number" aria-hidden="true">{starting.number}</span>}
                      <input ref={(element) => { inputs.current[index] = element }} value={board[index]}
                        aria-label={`Riadok ${row + 1}, stĺpec ${column + 1}${starting ? `, otázka ${starting.number}` : ''}`}
                        autoComplete="off" autoCapitalize="characters" spellCheck={false}
                        onFocus={(event) => {
                          event.currentTarget.select()
                          if (!puzzle.clues[activeClue].cells.includes(index)) {
                            setActiveClue(puzzle.clues.findIndex((clue) => clue.cells.includes(index)))
                          }
                        }}
                        onClick={(event) => event.currentTarget.select()}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        onChange={(event) => {
                          const raw = event.currentTarget.value.normalize('NFC')
                          const last = Array.from(raw).at(-1) ?? ''
                          const nextLetter = normalizeCrosswordLetter(last)
                          if (raw && !nextLetter) return
                          const next = [...board]
                          next[index] = nextLetter
                          updateBoard(next)
                          if (nextLetter) {
                            const cells = puzzle.clues[activeClue].cells
                            const position = cells.indexOf(index)
                            if (position >= 0 && position + 1 < cells.length) inputs.current[cells[position + 1]]?.focus()
                          }
                        }} />
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="crossword-clues">
        {(['across', 'down'] as const).filter((direction) => puzzle.clues.some((clue) => clue.direction === direction)).map((direction) => (
          <div key={direction}>
            <h4>{direction === 'across' ? 'Vodorovne' : 'Zvisle'}</h4>
            <ul>
              {puzzle.clues.map((clue, index) => clue.direction === direction && (
                <li key={index}>
                  <button type="button" aria-pressed={activeClue === index} onClick={() => chooseClue(index)}>
                    <strong>{clue.number}.</strong> {clue.clue}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {storageError && <p role="alert">Pokrok sa nepodarilo uložiť. Skontroluj, či je úložisko prehliadača dostupné.</p>}
      <div className="game-actions">
        <button type="button" className="calendar-action" onClick={() => {
          const result = checkCrosswordSolution(puzzle, board)
          setChecked(true)
          if (result === 'solved') {
            setStorageError(!saveCrosswordProgress(day, puzzle, board, undefined, true, podvody))
            setSolved(true)
          } else if (result === 'cheating') {
            const nextPodvody = podvody + 1
            setPodvody(nextPodvody)
            setStorageError(!saveCrosswordProgress(day, puzzle, board, undefined, false, nextPodvody))
            setMessage('Ojojoj niekto tu podvádza')
          } else {
            setMessage('Ešte to nie je správne. Skús sa pozrieť na odpovede znova.')
          }
        }}>Skontrolovať</button>
        <button type="button" className="calendar-action" onClick={() => updateBoard(puzzle.solution.map(() => ''))}>
          <RotateCcw size={16} aria-hidden="true" /> Začať znova
        </button>
      </div>
      <p className="sudoku-message" role="status" aria-live="polite">{message}</p>
    </section>
  )
}
