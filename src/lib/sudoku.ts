export const SUDOKU_SIZE = 9
export const SUDOKU_CELL_COUNT = SUDOKU_SIZE * SUDOKU_SIZE
const SUDOKU_RESULT_PREFIX = 'advent-sudoku-result:'

type SudokuStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function sudokuResultKey(puzzle: readonly number[]): string {
  return `${SUDOKU_RESULT_PREFIX}${puzzle.join('')}`
}

function isSudokuBoard(value: unknown): value is number[] {
  return Array.isArray(value)
    && value.length === SUDOKU_CELL_COUNT
    && value.every((cell) => Number.isInteger(cell) && cell >= 0 && cell <= SUDOKU_SIZE)
}

function preservesPuzzleClues(puzzle: readonly number[], board: readonly number[]): boolean {
  return puzzle.length === SUDOKU_CELL_COUNT
    && puzzle.every((value, index) => value === 0 || value === board[index])
}

export function loadSudokuResult(puzzle: readonly number[], storage?: SudokuStorage): number[] | null {
  const board = loadSudokuProgress(puzzle, storage)
  return board && isSudokuSolved(board) ? board : null
}

export function loadSudokuProgress(puzzle: readonly number[], storage?: SudokuStorage): number[] | null {
  try {
    const saved = (storage ?? globalThis.localStorage)?.getItem(sudokuResultKey(puzzle))
    if (!saved) return null
    const board: unknown = JSON.parse(saved)
    return isSudokuBoard(board) && preservesPuzzleClues(puzzle, board)
      ? board
      : null
  } catch (error) {
    console.warn('Could not read the saved Sudoku progress', error)
    return null
  }
}

export function saveSudokuProgress(puzzle: readonly number[], board: readonly number[], storage?: SudokuStorage): boolean {
  if (!isSudokuBoard(board) || !preservesPuzzleClues(puzzle, board)) return false
  try {
    const target = storage ?? globalThis.localStorage
    if (!target) return false
    target.setItem(sudokuResultKey(puzzle), JSON.stringify(board))
    return true
  } catch (error) {
    console.warn('Could not save the Sudoku progress', error)
    return false
  }
}

export function saveSudokuResult(puzzle: readonly number[], board: readonly number[], storage?: SudokuStorage): boolean {
  return isSudokuSolved(board) && saveSudokuProgress(puzzle, board, storage)
}

export function clearSudokuResult(puzzle: readonly number[], storage?: SudokuStorage): boolean {
  try {
    const target = storage ?? globalThis.localStorage
    if (!target) return false
    target.removeItem(sudokuResultKey(puzzle))
    return true
  } catch (error) {
    console.warn('Could not clear the saved Sudoku result', error)
    return false
  }
}

export function parseSudokuPuzzle(value: string): number[] | null {
  const compact = value.replace(/\s/g, '')
  if (compact.length !== SUDOKU_CELL_COUNT || !/^[0-9.]+$/.test(compact)) return null

  const puzzle = Array.from(compact, (character) => character === '.' ? 0 : Number(character))
  return getSudokuConflicts(puzzle).size === 0 ? puzzle : null
}

export function getSudokuConflicts(board: readonly number[]): Set<number> {
  const conflicts = new Set<number>()
  if (board.length !== SUDOKU_CELL_COUNT) return conflicts

  const checkGroup = (indices: number[]) => {
    const seen = new Map<number, number[]>()
    for (const index of indices) {
      const value = board[index]
      if (!Number.isInteger(value) || value < 1 || value > SUDOKU_SIZE) continue
      const positions = seen.get(value) ?? []
      positions.push(index)
      seen.set(value, positions)
    }
    for (const positions of seen.values()) {
      if (positions.length > 1) positions.forEach((index) => conflicts.add(index))
    }
  }

  for (let row = 0; row < SUDOKU_SIZE; row++) {
    checkGroup(Array.from({ length: SUDOKU_SIZE }, (_, column) => row * SUDOKU_SIZE + column))
  }
  for (let column = 0; column < SUDOKU_SIZE; column++) {
    checkGroup(Array.from({ length: SUDOKU_SIZE }, (_, row) => row * SUDOKU_SIZE + column))
  }
  for (let boxRow = 0; boxRow < 3; boxRow++) {
    for (let boxColumn = 0; boxColumn < 3; boxColumn++) {
      checkGroup(Array.from({ length: SUDOKU_SIZE }, (_, offset) =>
        (boxRow * 3 + Math.floor(offset / 3)) * SUDOKU_SIZE + boxColumn * 3 + offset % 3))
    }
  }
  return conflicts
}

export function isSudokuSolved(board: readonly number[]): boolean {
  return board.length === SUDOKU_CELL_COUNT
    && board.every((value) => Number.isInteger(value) && value >= 1 && value <= SUDOKU_SIZE)
    && getSudokuConflicts(board).size === 0
}
