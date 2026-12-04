function normalizeAnswer(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('sk')
    .replace(/[^\p{L}\p{N}\s]/gu, '').trim().replace(/\s+/g, ' ')
}

export function isRiddleAnswerCorrect(guess: string, answer: string, acceptedAnswers: readonly string[] = []): boolean {
  const normalized = normalizeAnswer(guess)
  return normalized.length > 0 && [answer, ...acceptedAnswers].some((candidate) => normalizeAnswer(candidate) === normalized)
}
