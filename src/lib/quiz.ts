import { isRiddleAnswerCorrect } from './riddle'

export type QuizQuestion = {
  question: string
  answer: string
  options?: string[]
  acceptedAnswers?: string[]
  proof?: { type: 'image' | 'link'; url: string; comment?: string } | { comment: string }
}

export type QuizProgress = { index: number; answers: string[] }
type QuizStorage = Pick<Storage, 'getItem' | 'setItem'>

export function parseQuizQuestions(value: unknown): QuizQuestion[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const questions: QuizQuestion[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null
    const { question, answer, options, acceptedAnswers, proof } = item as Record<string, unknown>
    if (typeof question !== 'string' || !question.trim() || typeof answer !== 'string' || !answer.trim()) return null
    const parsed: QuizQuestion = { question: question.trim(), answer: answer.trim() }
    if (options !== undefined) {
      if (!Array.isArray(options) || options.length < 2 ||
          options.some((option) => typeof option !== 'string' || !option.trim())) return null
      const trimmed = options.map((option: string) => option.trim())
      if (new Set(trimmed).size !== trimmed.length || !trimmed.includes(parsed.answer)) return null
      parsed.options = trimmed
    }
    if (acceptedAnswers !== undefined) {
      if (parsed.options || !Array.isArray(acceptedAnswers) ||
          acceptedAnswers.some((candidate) => typeof candidate !== 'string' || !candidate.trim())) return null
      parsed.acceptedAnswers = acceptedAnswers.map((candidate: string) => candidate.trim())
    }
    if (proof !== undefined) {
      if (!proof || typeof proof !== 'object' || Array.isArray(proof)) return null
      const { type, url, comment } = proof as Record<string, unknown>
      if (comment !== undefined && typeof comment !== 'string') return null
      const trimmedComment = typeof comment === 'string' ? comment.trim() : ''
      if (type === undefined && url === undefined) {
        if (!trimmedComment) return null
        parsed.proof = { comment: trimmedComment }
      } else {
        if ((type !== 'image' && type !== 'link') || typeof url !== 'string' || !url.trim()) return null
        parsed.proof = { type, url: url.trim() }
        if (trimmedComment) parsed.proof.comment = trimmedComment
      }
    }
    questions.push(parsed)
  }
  return questions
}

export function isQuizAnswerCorrect(question: QuizQuestion, answer: string): boolean {
  return question.options
    ? answer === question.answer
    : isRiddleAnswerCorrect(answer, question.answer, question.acceptedAnswers)
}

function isValidProgress(questions: QuizQuestion[], value: unknown): value is QuizProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { index, answers } = value as Record<string, unknown>
  return typeof index === 'number' && Number.isInteger(index) && index >= 0 && index <= questions.length &&
    Array.isArray(answers) && (answers.length === index || (index < questions.length && answers.length === index + 1)) &&
    answers.every((answer, i) => typeof answer === 'string' && !!answer.trim() &&
      (!questions[i].options || questions[i].options?.includes(answer)))
}

function storageKey(day: number, questions: QuizQuestion[]): string {
  return `advent-quiz:${day}:${JSON.stringify(questions)}`
}

export function loadQuizProgress(day: number, questions: QuizQuestion[], storage?: QuizStorage): QuizProgress | null {
  try {
    const saved = (storage ?? globalThis.localStorage)?.getItem(storageKey(day, questions))
    if (!saved) return null
    const progress: unknown = JSON.parse(saved)
    return isValidProgress(questions, progress) ? progress : null
  } catch (error) {
    console.warn('Could not read the saved quiz progress', error)
    return null
  }
}

export function saveQuizProgress(day: number, questions: QuizQuestion[], progress: QuizProgress, storage?: QuizStorage): boolean {
  if (!isValidProgress(questions, progress)) return false
  try {
    const target = storage ?? globalThis.localStorage
    if (!target) return false
    target.setItem(storageKey(day, questions), JSON.stringify(progress))
    return true
  } catch (error) {
    console.warn('Could not save the quiz progress', error)
    return false
  }
}
