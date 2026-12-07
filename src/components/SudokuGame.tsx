import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Cookie, Gift, RotateCcw, Sparkles } from 'lucide-react'
import { clearSudokuResult, getSudokuConflicts, isSudokuSolved, loadSudokuProgress, parseSudokuPuzzle, saveSudokuProgress, saveSudokuResult, SUDOKU_SIZE } from '@/lib/sudoku'

export default function SudokuGame({ puzzle: source }: { puzzle: string }) {
  const puzzle = useMemo(() => parseSudokuPuzzle(source), [source])
  const [savedProgress] = useState(() => puzzle ? loadSudokuProgress(puzzle) : null)
  const [board, setBoard] = useState<number[]>(() => savedProgress ?? puzzle ?? Array(81).fill(0))
  const [selected, setSelected] = useState(() => {
    const firstEmpty = puzzle?.findIndex((value) => value === 0) ?? -1
    return firstEmpty >= 0 ? firstEmpty : 0
  })
  const [message, setMessage] = useState('')
  const [solved, setSolved] = useState(() => savedProgress !== null && isSudokuSolved(savedProgress))
  const [storageError, setStorageError] = useState(false)
  const cells = useRef<Array<HTMLButtonElement | null>>([])
  const conflicts = getSudokuConflicts(board)

  if (!puzzle) {
    return <p role="alert" className="muted-copy">Toto sudoku nemá platný formát. Použi 81 číslic alebo bodiek a vyplňuj prázdne políčka nulou alebo bodkou.</p>
  }

  const updateBoard = (nextBoard: number[]) => {
    setBoard(nextBoard)
    setStorageError(!saveSudokuProgress(puzzle, nextBoard))
  }

  const enterDigit = (digit: number) => {
    if (solved || puzzle[selected] !== 0) return
    updateBoard(board.map((value, index) => index === selected ? digit : value))
    setMessage('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let next: number
    if (event.key === 'ArrowUp') next = Math.max(0, selected - SUDOKU_SIZE)
    else if (event.key === 'ArrowDown') next = Math.min(80, selected + SUDOKU_SIZE)
    else if (event.key === 'ArrowLeft') next = Math.max(Math.floor(selected / SUDOKU_SIZE) * SUDOKU_SIZE, selected - 1)
    else if (event.key === 'ArrowRight') next = Math.min(Math.floor(selected / SUDOKU_SIZE) * SUDOKU_SIZE + 8, selected + 1)
    else if (/^[1-9]$/.test(event.key)) {
      event.preventDefault()
      enterDigit(Number(event.key))
      return
    } else if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
      event.preventDefault()
      enterDigit(0)
      return
    } else return

    event.preventDefault()
    setSelected(next)
    cells.current[next]?.focus()
  }

  const checkSolution = () => {
    if (isSudokuSolved(board)) {
      setSolved(true)
      setStorageError(!saveSudokuResult(puzzle, board))
    }
    else if (conflicts.size > 0) setMessage('Niektoré čísla sa opakujú v riadku, stĺpci alebo štvorci.')
    else setMessage('Ešte chýbajú čísla. Pokračuj a skús to znova.')
  }

  const resetGame = () => {
    setStorageError(!clearSudokuResult(puzzle))
    setBoard(puzzle)
    const firstEmpty = puzzle.findIndex((value) => value === 0)
    setSelected(firstEmpty >= 0 ? firstEmpty : 0)
    setMessage('')
    setSolved(false)
  }

  return (
    <section className="surprise-card surprise-sudoku" aria-label="Sudoku">
      {solved ? (
        <div className="sudoku-reward" role="status" aria-live="polite">
          <div className="sudoku-cookie-art" aria-hidden="true">
            <Sparkles className="sudoku-cookie-sparkle" />
            <Cookie size={54} strokeWidth={1.8} />
          </div>
          <span className="surprise-kicker">SLADKÁ ODMENA</span>
          <h3>Si šikulkaaaaaa</h3>
          <p className="surprise-card-text">Sudoku je vyriešené — táto cookie je za odmenu len pre teba.</p>
          <span className="sudoku-gift-note"><Gift size={16} aria-hidden="true" /> Malý darček za veľký výkon</span>
          <button type="button" className="calendar-action" onClick={resetGame}><RotateCcw size={16} aria-hidden="true" /> Zahrať znova</button>
        </div>
      ) : (
        <>
          <div className="sudoku-board" role="group" aria-label="Hracia plocha sudoku" onKeyDown={handleKeyDown}>
            {board.map((value, index) => {
              const row = Math.floor(index / SUDOKU_SIZE)
              const column = index % SUDOKU_SIZE
              const isGiven = puzzle[index] !== 0
              const classNames = [
                'sudoku-cell',
                isGiven ? 'is-given' : '',
                selected === index ? 'is-selected' : '',
                conflicts.has(index) ? 'has-conflict' : '',
                column === 2 || column === 5 ? 'box-right' : '',
                row === 2 || row === 5 ? 'box-bottom' : '',
              ].filter(Boolean).join(' ')
              return (
                <button
                  key={index}
                  ref={(element) => { cells.current[index] = element }}
                  type="button"
                  className={classNames}
                  tabIndex={selected === index ? 0 : -1}
                  aria-label={`Riadok ${row + 1}, stĺpec ${column + 1}: ${value || 'prázdne'}${isGiven ? ', zadané číslo' : ''}`}
                  aria-pressed={selected === index}
                  onClick={() => setSelected(index)}
                >
                  {value || ''}
                </button>
              )
            })}
          </div>
          {storageError && <p role="alert">Pokrok sa nepodarilo uložiť. Skontroluj, či je úložisko prehliadača dostupné.</p>}
          <div className="sudoku-number-pad" aria-label="Vyber číslo">
            {Array.from({ length: SUDOKU_SIZE }, (_, index) => index + 1).map((digit) => (
              <button type="button" key={digit} className="sudoku-control" onClick={() => enterDigit(digit)} disabled={puzzle[selected] !== 0} aria-label={`Zadať ${digit}`}>{digit}</button>
            ))}
            <button type="button" className="sudoku-control sudoku-clear" onClick={() => enterDigit(0)} disabled={puzzle[selected] !== 0}>Vymazať</button>
          </div>
          <div className="game-actions">
            <button type="button" className="calendar-action" onClick={checkSolution}>Skontrolovať</button>
            <button type="button" className="calendar-action" onClick={resetGame}><RotateCcw size={16} aria-hidden="true" /> Reset</button>
          </div>
          <p className="sudoku-message" role="status" aria-live="polite">{message}</p>
        </>
      )}
    </section>
  )
}
