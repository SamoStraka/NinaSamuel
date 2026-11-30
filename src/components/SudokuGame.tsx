import { useRef, useState, type KeyboardEvent } from 'react'
import { getSudokuConflicts, isSudokuSolved, parseSudokuPuzzle, SUDOKU_SIZE } from '@/lib/sudoku'

export default function SudokuGame({ puzzle: source }: { puzzle: string }) {
  const puzzle = parseSudokuPuzzle(source)
  const [board, setBoard] = useState<number[]>(() => puzzle ?? Array(81).fill(0))
  const [selected, setSelected] = useState(() => {
    const firstEmpty = puzzle?.findIndex((value) => value === 0) ?? -1
    return firstEmpty >= 0 ? firstEmpty : 0
  })
  const [message, setMessage] = useState('')
  const cells = useRef<Array<HTMLButtonElement | null>>([])
  const conflicts = getSudokuConflicts(board)

  if (!puzzle) {
    return <p role="alert" className="muted-copy">Toto sudoku nemá platný formát. Použi 81 číslic alebo bodiek a vyplňuj prázdne políčka nulou alebo bodkou.</p>
  }

  const enterDigit = (digit: number) => {
    if (puzzle[selected] !== 0) return
    setBoard((current) => current.map((value, index) => index === selected ? digit : value))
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
    if (isSudokuSolved(board)) setMessage('Výborne, sudoku je vyriešené!')
    else if (conflicts.size > 0) setMessage('Niektoré čísla sa opakujú v riadku, stĺpci alebo štvorci.')
    else setMessage('Ešte chýbajú čísla. Pokračuj a skús to znova.')
  }

  return (
    <section className="surprise-card surprise-sudoku" aria-label="Sudoku">
      <span className="surprise-icon-wrap" aria-hidden="true">9×9</span>
      <span className="surprise-kicker">CHVÍĽKA NA SÚSTREDENIE</span>
      <h3>Vianočné sudoku</h3>
      <p className="surprise-card-text">Vyber políčko a doplň číslo. Môžeš použiť klávesnicu alebo tlačidlá.</p>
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
      <div className="sudoku-number-pad" aria-label="Vyber číslo">
        {Array.from({ length: SUDOKU_SIZE }, (_, index) => index + 1).map((digit) => (
          <button type="button" key={digit} className="sudoku-control" onClick={() => enterDigit(digit)} disabled={puzzle[selected] !== 0} aria-label={`Zadať ${digit}`}>{digit}</button>
        ))}
        <button type="button" className="sudoku-control sudoku-clear" onClick={() => enterDigit(0)} disabled={puzzle[selected] !== 0}>Vymazať</button>
      </div>
      <button type="button" className="calendar-action" onClick={checkSolution}>Skontrolovať riešenie</button>
      <p className="sudoku-message" role="status" aria-live="polite">{message || ' '}</p>
    </section>
  )
}
