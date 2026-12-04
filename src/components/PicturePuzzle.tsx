import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { safeMediaUrl } from '@/lib/advent'
import { isPuzzleSolved, loadPuzzleProgress, movePuzzleTile, PUZZLE_SIZE, savePuzzleProgress, shufflePuzzle } from '@/lib/puzzle'

export function PicturePuzzleBoard({ board, src, onMove, onImageError }: {
  board: number[]
  src: string
  onMove: (index: number) => void
  onImageError: () => void
}) {
  return (
    <div className="picture-puzzle-board" role="group" aria-label="Hracia plocha obrázkovej skladačky">
      {board.map((tile, index) => {
        const movable = tile !== 0 && movePuzzleTile(board, index) !== null
        const original = tile - 1
        return tile === 0
          ? <span key="empty" className="picture-puzzle-empty" aria-label="Prázdne miesto" />
          : <button key={`tile-${tile}`} type="button" className="picture-puzzle-tile" disabled={!movable}
              aria-label={`Dielik ${tile}, riadok ${Math.floor(index / PUZZLE_SIZE) + 1}, stĺpec ${index % PUZZLE_SIZE + 1}${movable ? ', posunúť' : ''}`}
              onClick={() => onMove(index)}>
              <img src={src} alt="" draggable={false} onError={onImageError}
                style={{ left: `${-(original % PUZZLE_SIZE) * 100}%`, top: `${-Math.floor(original / PUZZLE_SIZE) * 100}%` }} />
            </button>
      })}
    </div>
  )
}

export default function PicturePuzzle({ day, image }: { day: number; image: string }) {
  const src = safeMediaUrl(image)
  const [board, setBoard] = useState(() => src ? loadPuzzleProgress(day, src) ?? shufflePuzzle() : [])
  const [imageError, setImageError] = useState(false)
  const [storageError, setStorageError] = useState(false)

  if (!src || imageError) {
    return <p role="alert" className="muted-copy">Obrázok skladačky sa nepodarilo načítať.</p>
  }

  const solved = isPuzzleSolved(board)
  const updateBoard = (next: number[]) => {
    setBoard(next)
    setStorageError(!savePuzzleProgress(day, src, next))
  }

  return (
    <section className="surprise-card surprise-picture-puzzle" aria-label="Obrázková skladačka">
      <span className="surprise-kicker">MALÁ OBRÁZKOVÁ SKLADAČKA</span>
      <h3>Poskladaj obrázok</h3>
      {solved ? (
        <div role="status" className="picture-puzzle-complete">
          <p>Podarilo sa! Obrázok je poskladaný. ❤️</p>
          <img src={src} alt={`Poskladaný obrázok na deň ${day}`} onError={() => setImageError(true)} />
        </div>
      ) : (
        <>
          <p className="surprise-card-text">Ťukni na dielik vedľa prázdneho miesta a posuň ho. Poskladaj obrázok do správneho poradia.</p>
          <PicturePuzzleBoard board={board} src={src} onImageError={() => setImageError(true)} onMove={(index) => {
            const next = movePuzzleTile(board, index)
            if (next) updateBoard(next)
          }} />
        </>
      )}
      {storageError && <p role="alert">Pokrok sa nepodarilo uložiť. Skontroluj, či je úložisko prehliadača dostupné.</p>}
      <button type="button" className="calendar-action" onClick={() => updateBoard(shufflePuzzle())}><RotateCcw size={16} aria-hidden="true" /> Zamiešať znova</button>
    </section>
  )
}
