export type CrosswordDirection = 'across' | 'down'
export type CrosswordClue = {
  clue: string
  answer: string
  row: number
  column: number
  direction: CrosswordDirection
  number: number
  cells: number[]
}
export type Crossword = {
  rows: number
  columns: number
  solution: (string | null)[]
  clues: CrosswordClue[]
  secretCells?: number[]
}

type CrosswordStorage = Pick<Storage, 'getItem' | 'setItem'>
const MAX_SIZE = 12

export function normalizeCrosswordLetter(value: string): string {
  const letter = value.normalize('NFC').toLocaleUpperCase('sk')
  return /^\p{L}$/u.test(letter) ? letter : ''
}

function compareCrosswordLetters(left: string, right: string): boolean {
  const withoutDiacritics = (value: string) => normalizeCrosswordLetter(value).normalize('NFD').replace(/\p{M}/gu, '')
  const normalizedLeft = withoutDiacritics(left)
  return normalizedLeft !== '' && normalizedLeft === withoutDiacritics(right)
}

export function parseCrossword(value: unknown, secretColumn?: unknown): Crossword | null {
  if (!Array.isArray(value) || value.length < 2 || value.length > MAX_SIZE * 2) return null
  const hasSecret = secretColumn !== undefined
  if (hasSecret && (typeof secretColumn !== 'number' || !Number.isInteger(secretColumn) || secretColumn < 1 || secretColumn > MAX_SIZE)) return null
  const words: Omit<CrosswordClue, 'number' | 'cells'>[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
    const { clue, answer, row, column, direction } = raw as Record<string, unknown>
    if (typeof clue !== 'string' || !clue.trim() || typeof answer !== 'string' ||
        typeof row !== 'number' || !Number.isInteger(row) || row < 1 || row > MAX_SIZE ||
        typeof column !== 'number' || !Number.isInteger(column) || column < 1 || column > MAX_SIZE ||
        (direction !== 'across' && direction !== 'down')) return null
    const letters = Array.from(answer.normalize('NFC'))
    const normalized = letters.map(normalizeCrosswordLetter)
    if (letters.length < 2 || normalized.some((letter) => !letter) ||
        row + (direction === 'down' ? letters.length - 1 : 0) > MAX_SIZE ||
        column + (direction === 'across' ? letters.length - 1 : 0) > MAX_SIZE) return null
    words.push({ clue: clue.trim(), answer: normalized.join(''), row, column, direction })
  }
  const rows = Math.max(...words.map((word) => word.row + (word.direction === 'down' ? Array.from(word.answer).length - 1 : 0)))
  const columns = Math.max(...words.map((word) => word.column + (word.direction === 'across' ? Array.from(word.answer).length - 1 : 0)))
  const solution: (string | null)[] = Array(rows * columns).fill(null)
  const occupants: number[][] = Array.from({ length: solution.length }, () => [])
  const starts = [...new Set(words.map((word) => (word.row - 1) * columns + word.column - 1))].sort((a, b) => a - b)
  const clues: CrosswordClue[] = []
  if (hasSecret && words.some((word) => word.direction !== 'across')) return null
  for (const [wordIndex, word] of words.entries()) {
    const cells = Array.from(word.answer, (letter, offset) => {
      const index = (word.row - 1 + (word.direction === 'down' ? offset : 0)) * columns +
        word.column - 1 + (word.direction === 'across' ? offset : 0)
      if ((solution[index] !== null && solution[index] !== letter) ||
          occupants[index].some((other) => words[other].direction === word.direction)) return -1
      solution[index] = letter
      occupants[index].push(wordIndex)
      return index
    })
    if (cells.includes(-1)) return null
    clues.push({ ...word, number: starts.indexOf(cells[0]) + 1, cells })
  }
  if (typeof secretColumn === 'number') {
    if (secretColumn > columns || words.length !== rows ||
        words.some((word) => word.column > secretColumn || word.column + Array.from(word.answer).length - 1 < secretColumn) ||
        new Set(words.map((word) => word.row)).size !== rows) return null
    return { rows, columns, solution, clues, secretCells: Array.from({ length: rows }, (_, row) => row * columns + secretColumn - 1) }
  }
  const connected = new Set([0])
  let previousSize = 0
  while (connected.size !== previousSize) {
    previousSize = connected.size
    for (const cell of occupants) {
      if (cell.some((index) => connected.has(index))) cell.forEach((index) => connected.add(index))
    }
  }
  if (connected.size !== words.length) return null
  return { rows, columns, solution, clues }
}

function storageKey(day: number, puzzle: Crossword): string {
  return `advent-crossword:${day}:${JSON.stringify([puzzle.clues.map(({ answer, row, column, direction }) => [answer, row, column, direction]), puzzle.secretCells ?? null])}`
}

export function isCrosswordSolved(puzzle: Crossword, board: readonly string[]): boolean {
  return board.length === puzzle.solution.length &&
    puzzle.solution.every((letter, index) => letter === null || compareCrosswordLetters(board[index], letter))
}

export function isCrosswordRowCorrect(puzzle: Crossword, board: readonly string[], row: number): boolean {
  if (board.length !== puzzle.solution.length || !Number.isInteger(row) || row < 0 || row >= puzzle.rows) return false
  const start = row * puzzle.columns
  return puzzle.solution.slice(start, start + puzzle.columns)
    .every((letter, column) => letter === null || compareCrosswordLetters(board[start + column], letter))
}

export function getCrosswordSecret(puzzle: Crossword, board: readonly string[]): string | null {
  return puzzle.secretCells && board.length === puzzle.solution.length &&
    puzzle.secretCells.every((index) => puzzle.solution[index] !== null && compareCrosswordLetters(board[index], puzzle.solution[index]))
    ? puzzle.secretCells.map((index) => puzzle.solution[index]).join('')
    : null
}

export function checkCrosswordSolution(puzzle: Crossword, board: readonly string[]): 'solved' | 'cheating' | 'incorrect' {
  if (isCrosswordSolved(puzzle, board)) return 'solved'
  return getCrosswordSecret(puzzle, board) !== null ? 'cheating' : 'incorrect'
}

export type CrosswordProgress = { board: string[]; solved: boolean; podvody: number }

function isValidBoard(puzzle: Crossword, board: unknown): board is string[] {
  return Array.isArray(board) && board.length === puzzle.solution.length &&
    board.every((letter, index) => typeof letter === 'string' &&
      (letter === '' || (puzzle.solution[index] !== null && normalizeCrosswordLetter(letter) === letter)))
}

export function loadCrosswordProgress(day: number, puzzle: Crossword, storage?: CrosswordStorage): CrosswordProgress | null {
  try {
    const saved = (storage ?? globalThis.localStorage)?.getItem(storageKey(day, puzzle))
    if (!saved) return null
    const data: unknown = JSON.parse(saved)
    if (isValidBoard(puzzle, data)) return { board: data, solved: false, podvody: 0 }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null
    const { board, solved, podvody = 0 } = data as Record<string, unknown>
    return isValidBoard(puzzle, board) && typeof solved === 'boolean' &&
      typeof podvody === 'number' && Number.isSafeInteger(podvody) && podvody >= 0
      ? { board, solved: solved && isCrosswordSolved(puzzle, board), podvody } : null
  } catch (error) {
    console.warn('Could not read the saved crossword progress', error)
    return null
  }
}

export function saveCrosswordProgress(day: number, puzzle: Crossword, board: readonly string[], storage?: CrosswordStorage, solved = false, podvody = 0): boolean {
  if (!isValidBoard(puzzle, board) || (solved && !isCrosswordSolved(puzzle, board)) ||
      !Number.isSafeInteger(podvody) || podvody < 0) return false
  try {
    const target = storage ?? globalThis.localStorage
    if (!target) return false
    target.setItem(storageKey(day, puzzle), JSON.stringify({ board, solved, podvody }))
    return true
  } catch (error) {
    console.warn('Could not save the crossword progress', error)
    return false
  }
}
