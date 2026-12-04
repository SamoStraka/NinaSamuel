export const PUZZLE_SIZE = 3
const PUZZLE_CELLS = PUZZLE_SIZE * PUZZLE_SIZE
const PUZZLE_STORAGE_PREFIX = 'advent-picture-puzzle:'

type PuzzleStorage = Pick<Storage, 'getItem' | 'setItem'>

function isPuzzleBoard(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length !== PUZZLE_CELLS ||
      !value.every((tile) => Number.isInteger(tile) && tile >= 0 && tile < PUZZLE_CELLS) ||
      new Set(value).size !== PUZZLE_CELLS) return false
  return isPuzzleSolvable(value)
}

function isPuzzleSolvable(board: readonly number[]): boolean {
  const tiles = board.filter((tile) => tile !== 0)
  let inversions = 0
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      if (tiles[i] > tiles[j]) inversions++
    }
  }
  return inversions % 2 === 0
}

export function isPuzzleSolved(board: readonly number[]): boolean {
  return board.length === PUZZLE_CELLS &&
    board.every((tile, index) => tile === (index + 1) % PUZZLE_CELLS)
}

export function movePuzzleTile(board: readonly number[], index: number): number[] | null {
  if (!isPuzzleBoard(board) || !Number.isInteger(index) || index < 0 || index >= PUZZLE_CELLS || board[index] === 0) return null
  const empty = board.indexOf(0)
  const distance = Math.abs(Math.floor(index / PUZZLE_SIZE) - Math.floor(empty / PUZZLE_SIZE)) +
    Math.abs(index % PUZZLE_SIZE - empty % PUZZLE_SIZE)
  if (distance !== 1) return null
  const next = [...board]
  ;[next[index], next[empty]] = [next[empty], next[index]]
  return next
}

export function shufflePuzzle(random: () => number = Math.random): number[] {
  const board = Array.from({ length: PUZZLE_CELLS }, (_, index) => (index + 1) % PUZZLE_CELLS)
  for (let index = board.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[board[index], board[other]] = [board[other], board[index]]
  }
  if (!isPuzzleSolvable(board)) {
    const first = board.findIndex((tile) => tile === 1)
    const second = board.findIndex((tile) => tile === 2)
    ;[board[first], board[second]] = [board[second], board[first]]
  }
  if (isPuzzleSolved(board)) {
    ;[board[7], board[8]] = [board[8], board[7]]
  }
  return board
}

function storageKey(day: number, image: string): string {
  return `${PUZZLE_STORAGE_PREFIX}${day}:${image}`
}

export function loadPuzzleProgress(day: number, image: string, storage?: PuzzleStorage): number[] | null {
  try {
    const saved = (storage ?? globalThis.localStorage)?.getItem(storageKey(day, image))
    if (!saved) return null
    const board: unknown = JSON.parse(saved)
    return isPuzzleBoard(board) ? board : null
  } catch (error) {
    console.warn('Could not read the saved picture puzzle progress', error)
    return null
  }
}

export function savePuzzleProgress(day: number, image: string, board: readonly number[], storage?: PuzzleStorage): boolean {
  if (!isPuzzleBoard(board)) return false
  try {
    const target = storage ?? globalThis.localStorage
    if (!target) return false
    target.setItem(storageKey(day, image), JSON.stringify(board))
    return true
  } catch (error) {
    console.warn('Could not save the picture puzzle progress', error)
    return false
  }
}
