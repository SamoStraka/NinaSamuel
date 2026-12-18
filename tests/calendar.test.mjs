import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

let server
let scratch
let advent
let AdventPage
let AdventEntryView
let AdventDialog
let stickers
let sudoku
let SudokuGame
let picturePuzzle
let PicturePuzzle
let PicturePuzzleBoard
let crossword
let riddle
let quiz
let coupon

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  scratch = await server.ssrLoadModule('/src/lib/scratch.ts')
  advent = await server.ssrLoadModule('/src/lib/advent.ts')
  stickers = await server.ssrLoadModule('/src/lib/stickers.ts')
  sudoku = await server.ssrLoadModule('/src/lib/sudoku.ts')
  picturePuzzle = await server.ssrLoadModule('/src/lib/puzzle.ts')
  crossword = await server.ssrLoadModule('/src/lib/crossword.ts')
  riddle = await server.ssrLoadModule('/src/lib/riddle.ts')
  quiz = await server.ssrLoadModule('/src/lib/quiz.ts')
  coupon = await server.ssrLoadModule('/src/lib/coupon.ts')
  ;({ default: AdventPage, AdventEntryView, AdventDialog } = await server.ssrLoadModule('/src/pages/AdventPage.tsx'))
  ;({ default: SudokuGame } = await server.ssrLoadModule('/src/components/SudokuGame.tsx'))
  ;({ default: PicturePuzzle, PicturePuzzleBoard } = await server.ssrLoadModule('/src/components/PicturePuzzle.tsx'))
})

after(async () => {
  await server?.close()
})

test('Advent candles light at local midnight on the four Sundays before Christmas', () => {
  for (const [year, month, day] of [[2022, 10, 27], [2023, 11, 3], [2026, 10, 29]]) {
    const firstSunday = new Date(year, month, day)
    assert.equal(advent.getAdventCandleCount(new Date(year, month, day - 1, 23, 59, 59)), 0)
    for (let week = 0; week < 4; week++) {
      const sunday = new Date(year, month, firstSunday.getDate() + week * 7)
      assert.equal(sunday.getDay(), 0)
      assert.equal(advent.getAdventCandleCount(sunday), week + 1)
      assert.equal(advent.getAdventCandleCount(new Date(year, month, day + week * 7 + 6, 23, 59, 59)), week + 1)
    }
    assert.equal(advent.getAdventCandleCount(new Date(year, 11, 25)), 4)
    assert.equal(advent.getAdventCandleCount(new Date(year + 1, 0, 1)), 0)
  }
})

for (const day of Array.from({ length: 23 }, (_, index) => index + 1)) {
  test(`banner shows four wreath candles with the correct flames on December ${day}`, (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, day) })
    const html = renderToString(createElement(AdventPage))
    const lit = day < 6 ? 1 : day < 13 ? 2 : day < 20 ? 3 : 4
    assert.ok(html.includes('class="calendar-decoration"'))
    assert.ok(!html.includes('class="calendar-heading"'))
    assert.ok(!html.includes('ADVENTNÉ OBDOBIE'))
    assert.ok(!html.includes('A little magic,'))
    assert.ok(!html.includes('Malé prekvapenia  len pre teba'))
    assert.ok(html.includes('<h1>Ninkin kalendár</h1>'))
    assert.ok(html.includes(`aria-label="Adventný veniec: zapálené sviečky ${lit} zo 4"`))
    assert.equal((html.match(/data-candle="/g) ?? []).length, 4)
    assert.equal((html.match(/data-lit="true"/g) ?? []).length, lit)
    assert.equal((html.match(/data-lit="false"/g) ?? []).length, 4 - lit)
  })
}

for (const [month, day, wreath] of [[10, 28, true], [11, 24, false], [11, 25, false], [11, 31, false], [0, 1, true]]) {
  test(`banner switches between wreath and original tree on ${month + 1}/${day}`, (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, month, day) })
    const html = renderToString(createElement(AdventPage))
    assert.equal(html.includes('Adventný veniec:'), wreath)
    assert.equal(html.includes('M87 31 58 79'), !wreath)
  })
}

for (const value of [0, 0.999]) {
  test(`stickers appear and disappear on schedule with random value ${value}`, (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    t.mock.method(Math, 'random', () => value)
    const appearances = []
    let hidden = 0
    const stop = stickers.scheduleStickers((sticker) => appearances.push(sticker), () => hidden++)
    const interval = 20000 + value * 30000
    const duration = 3000 + value * 7000

    t.mock.timers.tick(interval - 1)
    assert.equal(appearances.length, 0)
    t.mock.timers.tick(1)
    assert.deepEqual(appearances[0], {
      image: value === 0 ? 'n1.png' : 'n5.png',
      x: value * 100,
      y: value * 100,
      size: 60 + value * 100,
      duration,
      destination: value === 0 ? { x: 0, y: 0 } : null,
    })
    t.mock.timers.tick(duration - 1)
    assert.equal(hidden, 0)
    t.mock.timers.tick(1)
    assert.equal(hidden, 1)
    t.mock.timers.tick(interval - duration)
    assert.equal(appearances.length, 2)
    stop()
    t.mock.timers.tick(interval + duration)
    assert.equal(appearances.length, 2)
    assert.equal(hidden, 1)
  })
}

test('moving stickers can travel in different directions and have varying sizes', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const values = [
    0, 0.5, 0.2, 0.8, 0.2, 0.1, 0.2, 0.9, 0.1,
    0, 0.5, 0.8, 0.2, 0.8, 0.9, 0.2, 0.1, 0.9, 0,
  ]
  t.mock.method(Math, 'random', () => {
    assert.ok(values.length > 0, 'unexpected random value requested')
    return values.shift()
  })
  const appearances = []
  const stop = stickers.scheduleStickers((sticker) => appearances.push(sticker), () => {})
  t.mock.timers.tick(20000)
  t.mock.timers.tick(20000)
  stop()
  assert.equal(appearances.length, 2)
  assert.equal(appearances[0].size, 70)
  assert.equal(appearances[1].size, 150)
  assert.ok(appearances[0].destination.x > appearances[0].x)
  assert.ok(appearances[0].destination.y < appearances[0].y)
  assert.ok(appearances[1].destination.x < appearances[1].x)
  assert.ok(appearances[1].destination.y > appearances[1].y)
})

test('scratch coverage measures unique erased area and only reveals after 40 percent', () => {
  const cells = new Set()
  let ratio = scratch.scratchSegment(cells, { x: 100, y: 100 }, { x: 100, y: 100 })
  assert.ok(ratio > 0 && ratio < scratch.REVEAL_THRESHOLD)
  const initial = ratio
  for (let count = 0; count < 10; count++) {
    ratio = scratch.scratchSegment(cells, { x: 100, y: 100 }, { x: 100, y: 100 })
  }
  assert.equal(ratio, initial, 'repeated scratches in one spot must not inflate coverage')
  ratio = scratch.scratchSegment(new Set(), { x: 0, y: 150 }, { x: 600, y: 150 })
  assert.ok(ratio < scratch.REVEAL_THRESHOLD, 'one narrow swipe is not enough')
  for (let y = 0; y <= scratch.SCRATCH_HEIGHT; y += 30) {
    ratio = scratch.scratchSegment(cells, { x: 0, y }, { x: scratch.SCRATCH_WIDTH, y })
  }
  assert.equal(ratio, 1)
})

test('surprise dialog displays the day number in a heart and retains an accessible name', () => {
  for (const day of [1, 24]) {
    const html = renderToString(createElement(AdventDialog, {
      day, opened: false, loading: false, loadError: false,
      onReveal: () => {}, onClose: () => {}, onRetry: () => {},
    }))
    assert.ok(html.includes(`aria-label="Prekvapenie na deň ${day}"`))
    assert.match(html, new RegExp(`<span class="surprise-day-heart" aria-hidden="true">.*<span>${day}</span></span>`))
    assert.ok(!html.includes(`<h2`))
    assert.ok(html.includes('A LITTLE<br/> EVERYDAY MAGIC'))
    assert.ok(!html.includes('Odhaliť prekvapenie'))
    assert.match(html, /<canvas\b/)
    assert.ok(html.includes('Priebeh stierania'))
  }
})

test('compact dialog styling applies only to opened games', () => {
  const render = (entry, opened = true) => renderToString(createElement(AdventDialog, {
    day: 1, entry, opened, loading: false, loadError: false,
    onReveal: () => {}, onClose: () => {}, onRetry: () => {},
  }))
  for (const type of ['riddle', 'quiz', 'crossword', 'sudoku', 'puzzle']) {
    const entry = { type, content: '', answer: null, questions: null, crossword: null }
    assert.ok(render(entry).includes('surprise-dialog-game'), type)
    assert.ok(!render(entry, false).includes('surprise-dialog-game'), type)
  }
  assert.ok(!render({ type: 'poem', content: 'Hello' }).includes('surprise-dialog-game'))
})

test('surprise links only allow HTTP and HTTPS URLs', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,test', '/private/image', 'not a URL', null]) {
    assert.equal(scratch.safeHttpUrl(value), null)
  }
  assert.equal(scratch.safeHttpUrl('https://example.com/gift'), 'https://example.com/gift')
})

test('calendar content parses supported entries and ignores invalid days and types', () => {
  const parsed = advent.parseAdventContent({ days: [{
    1: { type: 'poem', content: 'Line one\nLine two' },
    2: { type: 'link', content: 'https://example.com' },
    3: { type: 'online_image', content: 'https://example.com/a.jpg' },
    4: { type: 'image', content: '/images/sample.jpg' },
    25: { type: 'poem', content: 'out of range' },
    5: { type: 'video', content: 'x' },
  }] })
  assert.deepEqual(Object.keys(parsed).map(Number), [1, 2, 3, 4])
  assert.equal(parsed[3].type, 'image')
  assert.deepEqual(advent.parseAdventContent({ days: { 7: { type: 'poem', content: 'hi' } } }), {
    7: { type: 'poem', content: 'hi' },
  })
})

test('media URLs reject executable, protocol-relative, and relative values', () => {
  assert.equal(advent.safeMediaUrl('/images/sample.svg'), '/images/sample.svg')
  for (const value of ['//evil.example/x.jpg', 'javascript:alert(1)', 'images/x.jpg']) {
    assert.equal(advent.safeMediaUrl(value), null)
  }
  assert.equal(advent.safeLocalMediaUrl('/images/badge.svg'), '/images/badge.svg')
  for (const value of ['//evil.example/x.jpg', 'https://example.com/badge.png', '/\\evil.example/badge.png', 'images/badge.png']) {
    assert.equal(advent.safeLocalMediaUrl(value), null)
  }
})

test('new surprise types retain their content and type-specific fields', () => {
  const parsed = advent.parseAdventContent({ days: {
    5: { type: 'audio', content: '/audio/message.wav' },
    6: { type: 'challenge', content: 'Make hot chocolate.' },
    7: { type: 'riddle', content: 'What has hands?', answer: 'A clock.' },
    8: { type: 'coupon', content: 'Movie night', image: '/images/badge.svg' },
    9: { type: 'riddle', content: 'Missing answer' },
    10: { type: 'coupon', content: 'Missing badge' },
    11: { type: 'joke', content: 'What melts?', punchline: 'A snowman.' },
    12: { type: 'joke', content: 'Missing punchline' },
    13: { type: 'fact', content: 'Snowflakes have six sides.' },
    14: { type: 'fact', content: '  ' },
    15: { type: 'quote', content: 'A little kindness goes a long way.', author: 'Unknown' },
    16: { type: 'quote', content: 'A quote without attribution.' },
    17: { type: 'sudoku', content: '530070000600195000098000060800060003400803001700020006060000280000419005000080079' },
  } })
  assert.deepEqual(parsed[5], { type: 'audio', content: '/audio/message.wav' })
  assert.deepEqual(parsed[6], { type: 'challenge', content: 'Make hot chocolate.' })
  assert.deepEqual(parsed[7], { type: 'riddle', content: 'What has hands?', answer: 'A clock.' })
  assert.deepEqual(parsed[8], { type: 'coupon', content: 'Movie night', image: '/images/badge.svg' })
  assert.equal(parsed[9].answer, null)
  assert.equal(parsed[10].image, null)
  assert.deepEqual(parsed[11], { type: 'joke', content: 'What melts?', punchline: 'A snowman.' })
  assert.equal(parsed[12].punchline, null)
  assert.deepEqual(parsed[13], { type: 'fact', content: 'Snowflakes have six sides.' })
  assert.equal(parsed[14], undefined)
  assert.deepEqual(parsed[15], { type: 'quote', content: 'A little kindness goes a long way.', author: 'Unknown' })
  assert.deepEqual(parsed[16], { type: 'quote', content: 'A quote without attribution.', author: null })
  assert.deepEqual(parsed[17], { type: 'sudoku', content: '530070000600195000098000060800060003400803001700020006060000280000419005000080079' })
})

test('challenge fun facts are optional and preserved when provided', () => {
  const parsed = advent.parseAdventContent({ days: {
    1: { type: 'challenge', content: 'Eat a banana.', funFact: 'Bananas contain potassium.\nA fun fact.' },
    2: { type: 'challenge', content: 'Make tea.' },
    3: { type: 'challenge', content: 'Take a walk.', funFact: '  ' },
    4: { type: 'challenge', content: 'Smile.', funFact: 42 },
  } })
  assert.deepEqual(parsed[1], { type: 'challenge', content: 'Eat a banana.', funFact: 'Bananas contain potassium.\nA fun fact.' })
  for (const day of [2, 3, 4]) assert.ok(!('funFact' in parsed[day]))
})

test('facts support optional safe images without hiding the text', () => {
  const parsed = advent.parseAdventContent({ days: {
    1: { type: 'fact', content: 'Fact with image', image: '/images/fly.webp' },
    2: { type: 'fact', content: 'Fact without image' },
    3: { type: 'fact', content: 'Fact with invalid image', image: 'javascript:alert(1)' },
    4: { type: 'fact', content: 'Fact with empty image', image: '  ' },
  } })
  assert.deepEqual(parsed[1], { type: 'fact', content: 'Fact with image', image: '/images/fly.webp' })
  assert.deepEqual(parsed[2], { type: 'fact', content: 'Fact without image' })
  assert.deepEqual(parsed[4], { type: 'fact', content: 'Fact with empty image' })
  const render = (day) => renderToString(createElement(AdventEntryView, { day, entry: parsed[day] }))
  assert.ok(render(1).includes('src="/images/fly.webp"'))
  assert.ok(render(1).includes('Fact with image'))
  assert.ok(!render(2).includes('role="alert"'))
  assert.ok(render(3).includes('Fact with invalid image'))
  assert.ok(render(3).includes('role="alert"'))
  assert.ok(!render(3).includes('src="javascript:'))
})

test('facts support an optional headline and explanation', () => {
  const parsed = advent.parseAdventContent({ days: {
    1: { type: 'fact', title: '  Six sides  ', content: 'Water freezes in a hexagonal structure.', image: '/images/fly.webp' },
    2: { type: 'fact', content: 'Existing fact.' },
    3: { type: 'fact', title: '  ', content: 'Blank title.' },
    4: { type: 'fact', title: 42, content: 'Invalid title.' },
  } })
  assert.deepEqual(parsed[1], { type: 'fact', title: 'Six sides', content: 'Water freezes in a hexagonal structure.', image: '/images/fly.webp' })
  for (const day of [2, 3, 4]) assert.ok(!('title' in parsed[day]))
  const render = (day) => renderToString(createElement(AdventEntryView, { day, entry: parsed[day] }))
  assert.ok(render(1).includes('<h3 class="fact-title">Six sides</h3>'))
  assert.ok(render(1).includes('Water freezes in a hexagonal structure.'))
  assert.ok(render(1).includes('src="/images/fly.webp"'))
  assert.ok(render(2).includes('<h3>Vedela si?</h3>'))
})

test('fact explanations preserve formatted lines and bullets', async () => {
  const content = 'Úvod.\n\nAKO TO FUNGUJE?\n• Prvý bod\n• Druhý bod'
  const parsed = advent.parseAdventContent({ days: { 1: { type: 'fact', content } } })
  const html = renderToString(createElement(AdventEntryView, { day: 1, entry: parsed[1] }))
  assert.ok(html.includes(`class="surprise-card-text fact-text-multiline">${content}</p>`))
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8')
  assert.match(css, /\.surprise-card-text\s*\{[^}]*white-space:\s*pre-wrap/)
  assert.match(css, /\.surprise-fact \.fact-text-multiline\s*\{[^}]*text-align:\s*left/)

  const calendar = JSON.parse(await readFile(new URL('../public/advent-calendar.json', import.meta.url), 'utf8'))
  const fact = advent.parseAdventContent(calendar)[14]
  assert.ok(fact.content.includes('\n\nAKO FUNGUJÚ?\n'))
  assert.ok(fact.content.includes('\n• Oči zachytia pohyb ruky.'))
})

test('picture puzzles parse as calendar entries with shared optional fields', () => {
  const parsed = advent.parseAdventContent({ days: {
    5: { type: 'puzzle', content: '/images/muchy.png', morningMessage: 'Good morning', unlockDate: '2026-12-05' },
  } })
  assert.deepEqual(parsed[5], { type: 'puzzle', content: '/images/muchy.png', morningMessage: 'Good morning', unlockDate: '2026-12-05' })
})

test('riddle answers accept normalized exact matches and configured alternatives only', () => {
  for (const guess of ['LOĎ', 'loď', ' lod! ', 'lod', 'lod\u030c']) {
    assert.equal(riddle.isRiddleAnswerCorrect(guess, 'LOĎ'), true)
  }
  for (const guess of ['', ' ', '!!!', 'auto', 'lo', 'lodicka', 'moja lod']) {
    assert.equal(riddle.isRiddleAnswerCorrect(guess, 'LOĎ'), false)
  }
  assert.equal(riddle.isRiddleAnswerCorrect('snehova   vlocka', 'Snehová vločka. Vysvetlenie.', ['Snehová vločka']), true)
  assert.equal(riddle.isRiddleAnswerCorrect('Snehová', 'Snehová vločka'), false)
})

test('boat riddle configures a ship reward that is hidden along with the answer before solving', async () => {
  const sample = JSON.parse(await readFile(new URL('../public/advent-calendar.json', import.meta.url), 'utf8'))
  const entries = advent.parseAdventContent(sample)
  const entry = entries[7]
  assert.equal(entry.type, 'riddle')
  assert.equal(entry.image, '/images/ship.svg')
  assert.ok((await readFile(new URL('../public/images/ship.svg', import.meta.url), 'utf8')).includes('<svg'))
  const html = renderToString(createElement(AdventEntryView, { day: 7, entry }))
  assert.ok(html.includes('Tvoja odpoveď'))
  assert.ok(!html.includes(entry.answer))
  assert.ok(!html.includes('/images/ship.svg'))
  assert.ok(!html.includes('sudoku-cookie-art'))
  for (const [day, guess] of [[16, 'snehova vlocka'], [22, 'darcek']]) {
    assert.equal(riddle.isRiddleAnswerCorrect(guess, entries[day].answer, entries[day].acceptedAnswers), true)
    assert.equal(entries[day].image, undefined)
  }
  const parsed = advent.parseAdventContent({ days: { 7: {
    type: 'riddle', content: 'Question', answer: 'Answer',
    acceptedAnswers: ['Alternative', '', null, 5], image: '/images/ship.svg',
  } } })[7]
  assert.deepEqual(parsed.acceptedAnswers, ['Alternative'])
  assert.equal(parsed.image, '/images/ship.svg')
})

test('quiz parses and scores the configured quiz and typed answers', async () => {
  const sample = JSON.parse(await readFile(new URL('../public/advent-calendar.json', import.meta.url), 'utf8'))
  const entry = advent.parseAdventContent(sample)[22]
  assert.equal(entry.type, 'quiz')
  assert.ok(entry.questions, 'Day 22 must contain a valid quiz')
  assert.ok(entry.questions.length > 0)
  for (const question of entry.questions) {
    assert.equal(quiz.isQuizAnswerCorrect(question, question.answer), true)
    if (question.options) {
      assert.ok(question.options.includes(question.answer))
      assert.equal(quiz.isQuizAnswerCorrect(question, question.options.find((option) => option !== question.answer)), false)
    }
  }
  const typed = quiz.parseQuizQuestions([{ question: 'Q', answer: 'Luki food', acceptedAnswers: ['Cuki food'] }])
  assert.equal(quiz.isQuizAnswerCorrect(typed[0], 'Luki food'), true)
  assert.equal(quiz.isQuizAnswerCorrect(typed[0], 'Cuki food'), true)
  assert.equal(quiz.isQuizAnswerCorrect(typed[0], 'Random answer'), false)
  assert.equal(quiz.parseQuizQuestions([]), null)
  assert.equal(quiz.parseQuizQuestions([{ question: 'Q', answer: 'A', options: ['B', 'C'] }]), null)
  assert.equal(quiz.parseQuizQuestions([{ question: 'Q', answer: 'A', options: ['A', 'A'] }]), null)
  assert.equal(quiz.parseQuizQuestions([{ question: 'Q', answer: 'A', proof: { type: 'video', url: 'https://example.com' } }]), null)
  assert.equal(quiz.parseQuizQuestions([{ question: 'Q', answer: 'A', proof: { type: 'link', url: 'https://example.com', comment: 42 } }]), null)
  assert.deepEqual(quiz.parseQuizQuestions([{ question: 'Q', answer: 'A', proof: { comment: '  Extra context.  ' } }])[0].proof, {
    comment: 'Extra context.',
  })
  assert.equal(quiz.parseQuizQuestions([{ question: 'Q', answer: 'A', proof: { comment: ' ' } }]), null)
  assert.equal(advent.parseAdventContent({ days: { 8: { type: 'quiz', questions: [] } } })[8].questions, null)
})

test('day 22 quiz renders correctly with comment-only proof', async () => {
  const sample = JSON.parse(await readFile(new URL('../public/advent-calendar.json', import.meta.url), 'utf8'))
  const entry = advent.parseAdventContent(sample)[22]
  assert.equal(entry.type, 'quiz')
  assert.ok(entry.questions, 'Day 22 must contain a valid quiz')

  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  try {
    const render = () => renderToString(createElement(AdventEntryView, { day: 22, entry }))
    assert.ok(render().includes('Akej farby mám oči?'))
    assert.equal(quiz.saveQuizProgress(22, entry.questions, {
      index: 2,
      answers: ['Sivozelené s jantárovým stredom', '43', 'FC Barcelona'],
    }, storage), true)
    const feedback = render()
    assert.ok(feedback.includes('Aj keď som Arsenal fan'))
    assert.ok(!feedback.includes('Odkaz na dôkaz nie je platný.'))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('quiz saves each slide, validates saved answers and isolates configurations', () => {
  const questions = quiz.parseQuizQuestions([
    { question: 'Q1', answer: 'Áno', options: ['Áno', 'Nie'] },
    { question: 'Q2', answer: 'Loď' },
  ])
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  for (const progress of [
    { index: 0, answers: ['Nie'] },
    { index: 1, answers: ['Nie'] },
    { index: 1, answers: ['Nie', 'lod'] },
    { index: 2, answers: ['Nie', 'lod'] },
  ]) {
    assert.equal(quiz.saveQuizProgress(8, questions, progress, storage), true)
    assert.deepEqual(quiz.loadQuizProgress(8, questions, storage), progress)
  }
  assert.equal(quiz.loadQuizProgress(9, questions, storage), null)
  assert.equal(quiz.loadQuizProgress(8, [{ ...questions[0], answer: 'Nie' }, questions[1]], storage), null)
  assert.equal(quiz.saveQuizProgress(8, questions, { index: 1, answers: [] }, storage), false)
  assert.equal(quiz.saveQuizProgress(8, questions, { index: 0, answers: ['invalid'] }, storage), false)
  assert.equal(quiz.saveQuizProgress(8, questions, { index: 2, answers: ['Áno', ''] }, storage), false)
  records.set([...records.keys()][0], JSON.stringify({ index: 99, answers: [] }))
  assert.equal(quiz.loadQuizProgress(8, questions, storage), null)
})

test('quiz restores feedback, proof and score slides', () => {
  const questions = quiz.parseQuizQuestions([
    { question: 'Prvá?', answer: 'Áno', options: ['Áno', 'Nie'], proof: { type: 'link', url: 'https://example.com', comment: '  Vysvetlenie odkazu.  ' } },
    { question: 'Druhá?', answer: 'Loď', proof: { type: 'image', url: '/images/yes-day-badge.svg', comment: 'Vysvetlenie obrázka.' } },
  ])
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  try {
    const render = () => renderToString(createElement(AdventEntryView, { day: 8, entry: { type: 'quiz', content: 'Úplne základné info', questions } }))
    assert.match(render(), /NINKA VS\. KVIZ - <!-- -->ÚPLNE ZÁKLADNÉ INFO/)
    assert.ok(!render().includes('<p class="surprise-card-text">Úplne základné info</p>'))
    assert.ok(render().includes('Prvá?'))
    assert.ok(!render().includes('Druhá?'))
    assert.equal(questions[0].proof.comment, 'Vysvetlenie odkazu.')
    assert.ok(!render().includes('Vysvetlenie odkazu.'))
    assert.equal(quiz.saveQuizProgress(8, questions, { index: 0, answers: ['Nie'] }, storage), true)
    assert.ok(render().includes('Nesprávne.'))
    assert.ok(render().includes('https://example.com'))
    assert.ok(render().includes('Vysvetlenie odkazu.'))
    assert.equal(quiz.saveQuizProgress(8, questions, { index: 1, answers: ['Nie', 'lod'] }, storage), true)
    assert.ok(render().includes('Správne!'))
    assert.ok(render().includes('/images/yes-day-badge.svg'))
    assert.ok(render().includes('Vysvetlenie obrázka.'))
    assert.equal(quiz.saveQuizProgress(8, questions, { index: 2, answers: ['Nie', 'lod'] }, storage), true)
    assert.match(render(), /Výsledok: <!-- -->1<!-- --> \/ <!-- -->2/)
    assert.ok(render().includes('Dnes sa body trochu schovávali.'))
    assert.ok(render().includes('Zahrať znova'))
    assert.equal(quiz.saveQuizProgress(8, questions, { index: 2, answers: ['Áno', 'lod'] }, storage), true)
    assert.ok(render().includes('kvízová legenda'))
    assert.equal(quiz.saveQuizProgress(8, questions, { index: 0, answers: [] }, storage), true)
    assert.ok(render().includes('Prvá?'))
    assert.ok(!render().includes('Výsledok:'))
    assert.deepEqual(quiz.loadQuizProgress(8, questions, storage), { index: 0, answers: [] })
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('crossword validates intersections, layout, numbering and Slovak letters', () => {
  const clues = [
    { clue: 'Zima', answer: 'sneh', row: 1, column: 1, direction: 'across' },
    { clue: 'Na oblohe', answer: 'slnko', row: 1, column: 1, direction: 'down' },
  ]
  const puzzle = crossword.parseCrossword(clues)
  assert.ok(puzzle)
  assert.equal(puzzle.rows, 5)
  assert.equal(puzzle.columns, 4)
  assert.deepEqual(puzzle.clues.map((clue) => clue.number), [1, 1])
  assert.deepEqual(puzzle.clues.map((clue) => clue.cells), [[0, 1, 2, 3], [0, 4, 8, 12, 16]])
  assert.equal(crossword.normalizeCrosswordLetter('a\u0301'), 'Á')
  assert.equal(crossword.normalizeCrosswordLetter('š'), 'Š')
  assert.equal(crossword.normalizeCrosswordLetter('ß'), '')
  assert.equal(crossword.parseCrossword([{ ...clues[0] }, { ...clues[1], answer: 'MRÁZ' }]), null)
  assert.equal(crossword.parseCrossword([{ ...clues[0] }, { ...clues[1], row: 2 }]), null)
  assert.equal(crossword.parseCrossword([{ ...clues[0] }, { ...clues[0], column: 2 }]), null)
  assert.equal(crossword.parseCrossword([{ ...clues[0] }, { ...clues[1], answer: 'SNE H' }]), null)
  assert.equal(crossword.parseCrossword([{ ...clues[0] }, { ...clues[1], row: 11 }]), null)
  assert.equal(crossword.parseCrossword([{ ...clues[0] }]), null)
})

test('crossword progress is validated, isolated and solution accepts missing diacritics', () => {
  const clues = [
    { clue: 'Prvá', answer: 'MÁM', row: 1, column: 1, direction: 'across' },
    { clue: 'Druhá', answer: 'MÁK', row: 1, column: 1, direction: 'down' },
  ]
  const puzzle = crossword.parseCrossword(clues)
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  const solution = puzzle.solution.map((letter) => letter ?? '')
  const progress = solution.map((letter, index) => index === 1 ? '' : letter)
  assert.equal(crossword.isCrosswordSolved(puzzle, progress), false)
  assert.equal(crossword.isCrosswordSolved(puzzle, solution), true)
  const withoutDiacritics = solution.map((letter) => letter === 'Á' ? 'A' : letter)
  assert.equal(crossword.isCrosswordSolved(puzzle, withoutDiacritics), true)
  assert.equal(crossword.checkCrosswordSolution(puzzle, withoutDiacritics), 'solved')
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, progress, storage), true)
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: progress, solved: false, podvody: 0 })
  assert.equal(crossword.loadCrosswordProgress(6, puzzle, storage), null)
  const renamed = crossword.parseCrossword(clues.map((clue) => ({ ...clue, clue: 'Zmenená otázka' })))
  assert.deepEqual(crossword.loadCrosswordProgress(5, renamed, storage), { board: progress, solved: false, podvody: 0 })
  const changed = crossword.parseCrossword([clues[0], { ...clues[1], answer: 'MÁM' }])
  assert.equal(crossword.loadCrosswordProgress(5, changed, storage), null)
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, ['invalid'], storage), false)
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, progress, storage, true), false)
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, solution, storage, true), true)
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: solution, solved: true, podvody: 0 })
  const key = [...records.keys()][0]
  records.set(key, JSON.stringify(progress))
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: progress, solved: false, podvody: 0 })
  records.set(key, JSON.stringify({ board: progress, solved: true }))
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: progress, solved: false, podvody: 0 })
})

test('crossword check requires all answers even when the secret column is correct', () => {
  const clues = [
    { clue: 'A', answer: 'SNEH', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'DOMOV', row: 2, column: 1, direction: 'across' },
  ]
  const puzzle = crossword.parseCrossword(clues, 2)
  const solution = puzzle.solution.map((letter) => letter ?? '')
  const secretOnly = solution.map((letter, index) => puzzle.secretCells.includes(index) ? letter : '')
  assert.equal(crossword.checkCrosswordSolution(puzzle, secretOnly), 'cheating')
  const wrongAnswer = [...solution]
  wrongAnswer[0] = 'X'
  assert.equal(crossword.checkCrosswordSolution(puzzle, wrongAnswer), 'cheating')
  wrongAnswer[puzzle.secretCells[0]] = 'X'
  assert.equal(crossword.checkCrosswordSolution(puzzle, wrongAnswer), 'incorrect')
  assert.equal(crossword.checkCrosswordSolution(puzzle, solution.map(() => '')), 'incorrect')
  assert.equal(crossword.checkCrosswordSolution(puzzle, solution), 'solved')
  assert.equal(crossword.checkCrosswordSolution(puzzle, solution.map((letter) => letter === 'E' ? 'É' : letter)), 'solved')
  const ordinary = crossword.parseCrossword([
    clues[0],
    { clue: 'C', answer: 'SLNKO', row: 1, column: 1, direction: 'down' },
  ])
  assert.equal(crossword.checkCrosswordSolution(ordinary, ordinary.solution.map(() => '')), 'incorrect')
  assert.equal(crossword.checkCrosswordSolution(ordinary, ordinary.solution.map((letter) => letter ?? '')), 'solved')
  const accentedSecret = crossword.parseCrossword([
    { clue: 'A', answer: 'MÁM', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'MÁK', row: 2, column: 1, direction: 'across' },
  ], 2)
  const secretWithoutDiacritics = accentedSecret.solution.map((letter) => letter === 'Á' ? 'A' : letter ?? '')
  assert.equal(crossword.checkCrosswordSolution(accentedSecret, secretWithoutDiacritics), 'solved')
  assert.equal(crossword.getCrosswordSecret(accentedSecret, secretWithoutDiacritics), 'ÁÁ')
})

test('crossword accepts CINTORIN for the answer CINTORÍN', () => {
  const puzzle = crossword.parseCrossword([
    { clue: 'Miesto posledného odpočinku', answer: 'CINTORÍN', row: 1, column: 1, direction: 'across' },
    { clue: 'Slovo pretínajúce prvé písmeno', answer: 'CIE', row: 1, column: 1, direction: 'down' },
  ])
  const answerWithoutDiacritics = puzzle.solution.map((letter) =>
    letter === 'Í' ? 'I' : letter ?? '',
  )

  assert.equal(crossword.checkCrosswordSolution(puzzle, answerWithoutDiacritics), 'solved')
})

test('crossword reports incorrect and incomplete rows while accepting unaccented letters', () => {
  const puzzle = crossword.parseCrossword([
    { clue: 'A', answer: 'CINTORÍN', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'SNEH', row: 2, column: 1, direction: 'across' },
  ], 2)
  const board = puzzle.solution.map((letter) => letter === 'Í' ? 'I' : letter ?? '')

  assert.equal(crossword.isCrosswordRowCorrect(puzzle, board, 0), true)
  assert.equal(crossword.isCrosswordRowCorrect(puzzle, board, 1), true)
  board[2] = 'X'
  assert.equal(crossword.isCrosswordRowCorrect(puzzle, board, 0), false)
  assert.equal(crossword.isCrosswordRowCorrect(puzzle, board, 1), true)
  board[2] = ''
  assert.equal(crossword.isCrosswordRowCorrect(puzzle, board, 0), false)
})

test('crossword podvody persists through progress, completion and restart and validates saved counts', () => {
  const puzzle = crossword.parseCrossword([
    { clue: 'A', answer: 'SNEH', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'DOMOV', row: 2, column: 1, direction: 'across' },
  ], 2)
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  const solution = puzzle.solution.map((letter) => letter ?? '')
  const secretOnly = solution.map((letter, index) => puzzle.secretCells.includes(index) ? letter : '')
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, secretOnly, storage, true), false)
  for (const podvody of [1, 2]) {
    assert.equal(crossword.saveCrosswordProgress(5, puzzle, secretOnly, storage, false, podvody), true)
    assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: secretOnly, solved: false, podvody })
  }
  assert.equal(crossword.loadCrosswordProgress(6, puzzle, storage), null)
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, solution, storage, true, 2), true)
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: solution, solved: true, podvody: 2 })
  const empty = solution.map(() => '')
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, empty, storage, false, 2), true)
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: empty, solved: false, podvody: 2 })
  const key = [...records.keys()][0]
  for (const podvody of [-1, 1.5, '2', null, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(crossword.saveCrosswordProgress(5, puzzle, empty, storage, false, podvody), false)
    records.set(key, JSON.stringify({ board: empty, solved: false, podvody }))
    assert.equal(crossword.loadCrosswordProgress(5, puzzle, storage), null)
  }
  records.set(key, JSON.stringify({ board: secretOnly, solved: true }))
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: secretOnly, solved: false, podvody: 0 })
  records.set(key, JSON.stringify({ board: solution, solved: true }))
  assert.deepEqual(crossword.loadCrosswordProgress(5, puzzle, storage), { board: solution, solved: true, podvody: 0 })
})

test('unfinished crossword restores entered letters and deletions on reopening', (t) => {
  const puzzle = crossword.parseCrossword([
    { clue: 'Prvá', answer: 'MÁM', row: 1, column: 1, direction: 'across' },
    { clue: 'Druhá', answer: 'MÁK', row: 1, column: 1, direction: 'down' },
  ])
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const board = puzzle.solution.map(() => '')
  board[0] = 'Z'
  board[1] = 'Á'
  const render = (day = 5) => renderToString(createElement(AdventEntryView, {
    day, entry: { type: 'crossword', content: 'Clues', crossword: puzzle },
  }))
  const values = (html) => [...html.matchAll(/<input\b[^>]*\bvalue="([^"]*)"/g)].map((match) => match[1])

  assert.equal(crossword.saveCrosswordProgress(5, puzzle, board), true)
  assert.deepEqual(values(render()), ['Z', 'Á', '', '', ''])
  assert.deepEqual(values(render(6)), ['', '', '', '', ''])
  assert.ok(render().includes('crossword-board'))
  board[1] = ''
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, board), true)
  assert.deepEqual(values(render()), ['Z', '', '', '', ''])
})

test('crossword storage failures are reported without losing playable progress', (t) => {
  const puzzle = crossword.parseCrossword([
    { clue: 'Prvá', answer: 'MÁM', row: 1, column: 1, direction: 'across' },
    { clue: 'Druhá', answer: 'MÁK', row: 1, column: 1, direction: 'down' },
  ])
  const error = new Error('Storage unavailable')
  const storage = {
    getItem: () => { throw error },
    setItem: () => { throw error },
  }
  const warn = t.mock.method(console, 'warn', () => {})
  assert.equal(crossword.loadCrosswordProgress(5, puzzle, storage), null)
  assert.equal(crossword.saveCrosswordProgress(5, puzzle, puzzle.solution.map(() => ''), storage), false)
  assert.equal(warn.mock.callCount(), 2)
  assert.ok(warn.mock.calls.every((call) => call.arguments[1] === error))
})

test('crossword entries render clues and accessible cells and report invalid layouts', () => {
  const clues = [
    { clue: 'Zima', answer: 'SNEH', row: 1, column: 1, direction: 'across' },
    { clue: 'Na oblohe', answer: 'SLNKO', row: 1, column: 1, direction: 'down' },
  ]
  const parsed = advent.parseAdventContent({ days: { 5: {
    type: 'crossword', content: 'Vyplň krížovku.', clues, morningMessage: 'Dobré ráno',
  } } })[5]
  assert.equal(parsed.type, 'crossword')
  assert.equal(parsed.morningMessage, 'Dobré ráno')
  const html = renderToString(createElement(AdventEntryView, { day: 5, entry: parsed }))
  assert.ok(html.includes('Hracia plocha krížovky'))
  assert.ok(html.includes('Vodorovne'))
  assert.ok(html.includes('Zvisle'))
  assert.ok(html.includes('Zima'))
  assert.equal((html.match(/<input\b/g) ?? []).length, 8)
  const invalid = advent.parseAdventContent({ days: { 5: { type: 'crossword', content: 'Krížovka', clues: [] } } })[5]
  assert.ok(renderToString(createElement(AdventEntryView, { day: 5, entry: invalid })).includes('role="alert"'))
})

test('crossword entries load without content while other entry types still require it', () => {
  const clues = [
    { clue: 'A', answer: 'SNEH', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'DOMOV', row: 2, column: 1, direction: 'across' },
  ]
  for (const content of [undefined, '', '   ']) {
    const parsed = advent.parseAdventContent({ days: {
      5: { type: 'crossword', content, clues, secretColumn: 2 },
      6: { type: 'poem', content },
    } })
    assert.equal(parsed[5].type, 'crossword')
    assert.ok(parsed[5].crossword)
    assert.equal(parsed[6], undefined)
    const html = renderToString(createElement(AdventEntryView, { day: 5, entry: parsed[5] }))
    assert.equal((html.match(/<input\b/g) ?? []).length, 9)
  }
  const invalid = advent.parseAdventContent({ days: { 5: { type: 'crossword', clues: [] } } })[5]
  assert.ok(renderToString(createElement(AdventEntryView, { day: 5, entry: invalid })).includes('role="alert"'))
})

test('day 5 contains a valid solvable crossword without introductory content', async () => {
  const sample = JSON.parse(await readFile(new URL('../public/advent-calendar.json', import.meta.url), 'utf8'))
  const entry = advent.parseAdventContent(sample)[5]
  assert.ok(entry)
  assert.equal(entry.type, 'crossword')
  assert.equal(entry.content, '')
  assert.ok(entry.resultMessage.includes('{answer}'))
  assert.ok(entry.crossword)
  assert.equal(entry.crossword.clues.length, 6)
  assert.ok(entry.crossword.clues.every((clue) => clue.direction === 'across'))
  const solution = entry.crossword.solution.map((letter) => letter ?? '')
  assert.ok(crossword.isCrosswordSolved(entry.crossword, solution))
  assert.equal(crossword.getCrosswordSecret(entry.crossword, solution), 'MESIAC')
  const incomplete = [...solution]
  incomplete[entry.crossword.clues[0].cells[1]] = ''
  assert.equal(crossword.getCrosswordSecret(entry.crossword, incomplete), 'MESIAC')
  const secretOnly = solution.map((letter, index) => entry.crossword.secretCells.includes(index) ? letter : '')
  assert.equal(crossword.getCrosswordSecret(entry.crossword, secretOnly), 'MESIAC')
  const wrongSecret = [...secretOnly]
  wrongSecret[entry.crossword.secretCells[0]] = 'X'
  assert.equal(crossword.getCrosswordSecret(entry.crossword, wrongSecret), null)
  wrongSecret[entry.crossword.secretCells[0]] = ''
  assert.equal(crossword.getCrosswordSecret(entry.crossword, wrongSecret), null)
  assert.equal(crossword.getCrosswordSecret(entry.crossword, secretOnly.slice(1)), null)
  const html = renderToString(createElement(AdventEntryView, { day: 5, entry }))
  assert.equal((html.match(/crossword-cell is-secret/g) ?? []).length, 6)
  assert.equal((html.match(/<input\b/g) ?? []).length, 37)
  assert.ok(!html.includes('Zvisle'))
  assert.ok(!html.includes('MESIAC'))
  assert.ok(html.includes('Skontrolovať'))
})

test('secret crosswords require an across answer crossing every row of the secret column', () => {
  const clues = [
    { clue: 'A', answer: 'SNEH', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'DOMOV', row: 2, column: 1, direction: 'across' },
  ]
  assert.ok(crossword.parseCrossword(clues, 2))
  assert.equal(crossword.parseCrossword(clues, 6), null)
  assert.equal(crossword.parseCrossword(clues, 0), null)
  assert.equal(crossword.parseCrossword(clues, '2'), null)
  assert.equal(crossword.parseCrossword([clues[0], { ...clues[1], row: 3 }], 2), null)
  assert.equal(crossword.parseCrossword([clues[0], { ...clues[1], direction: 'down' }], 2), null)
  assert.equal(crossword.parseCrossword(clues), null)
})

test('checked crossword result hides grid on revisit, while unchecked answers do not', () => {
  const puzzle = crossword.parseCrossword([
    { clue: 'A', answer: 'SNEH', row: 1, column: 1, direction: 'across' },
    { clue: 'B', answer: 'DOMOV', row: 2, column: 1, direction: 'across' },
  ], 2)
  const board = puzzle.solution.map((letter) => letter ?? '')
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  try {
    assert.equal(crossword.saveCrosswordProgress(21, puzzle, board, storage), true)
    const render = () => renderToString(createElement(AdventEntryView, { day: 21, entry: { type: 'crossword', content: 'Clues', crossword: puzzle } }))
    assert.ok(render().includes('crossword-board'))
    assert.equal(crossword.saveCrosswordProgress(21, puzzle, board, storage, true), true)
    const solved = render()
    assert.ok(solved.includes('>NO</p>'))
    assert.ok(solved.includes('Zahrať znova'))
    assert.ok(!solved.includes('crossword-board'))
    assert.ok(!solved.includes('crossword-clues'))
    assert.ok(!solved.includes('Skontrolovať riešenie'))
    const renderMessage = (resultMessage) => renderToString(createElement(AdventEntryView, {
      day: 21, entry: { type: 'crossword', content: 'Clues', crossword: puzzle, resultMessage },
    }))
    const message = renderMessage('Prajem ti {answer} a všetko dobré!')
    assert.ok(message.includes('Prajem ti <strong class="crossword-result-answer">NO</strong> a všetko dobré!'))
    assert.ok(!message.includes('crossword-board'))
    assert.ok(message.includes('Zahrať znova'))
    assert.ok(renderMessage('Neplatná správa').includes('role="alert"'))
    assert.ok(renderMessage('{answer} {answer}').includes('role="alert"'))
    const empty = puzzle.solution.map(() => '')
    assert.equal(crossword.saveCrosswordProgress(21, puzzle, empty, storage), true)
    assert.ok(render().includes('crossword-board'))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('picture puzzle shuffle is solvable and moves respect board boundaries', () => {
  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0]
  assert.ok(picturePuzzle.isPuzzleSolved(solved))
  assert.equal(picturePuzzle.movePuzzleTile(solved, 0), null)
  assert.equal(picturePuzzle.movePuzzleTile(solved, 8), null)
  assert.equal(picturePuzzle.movePuzzleTile([1, 2, 0, 3, 4, 5, 6, 7, 8], 3), null)
  assert.deepEqual(picturePuzzle.movePuzzleTile(solved, 7), [1, 2, 3, 4, 5, 6, 7, 0, 8])
  assert.deepEqual(picturePuzzle.movePuzzleTile([1, 2, 3, 4, 5, 6, 7, 0, 8], 8), solved)

  const storage = { getItem: () => null, setItem: () => {} }
  for (let seed = 0; seed < 100; seed++) {
    let state = seed + 1
    const board = picturePuzzle.shufflePuzzle(() => {
      state = (state * 16807) % 2147483647
      return (state - 1) / 2147483646
    })

    assert.equal(picturePuzzle.isPuzzleSolved(board), false)
    assert.equal(picturePuzzle.savePuzzleProgress(5, '/image', board, storage), true)
  }
  assert.equal(picturePuzzle.savePuzzleProgress(5, '/image', [2, 1, 3, 4, 5, 6, 7, 8, 0], storage), false)
  assert.equal(picturePuzzle.savePuzzleProgress(5, '/image', [1, 1, 3, 4, 5, 6, 7, 8, 0], storage), false)
})

test('picture puzzle keeps unique stable tile keys and exactly one empty cell through moves', () => {
  let board = [1, 2, 3, 4, 5, 6, 7, 0, 8]
  for (const move of [4, 3, 6, 7, 4, 5]) {
    const children = PicturePuzzleBoard({ board, src: '/image.png', onMove: () => {}, onImageError: () => {} }).props.children
    assert.equal(children.length, 9)
    assert.equal(new Set(children.map((child) => child.key)).size, 9)
    assert.equal(children.filter((child) => child.props.className === 'picture-puzzle-empty').length, 1)
    for (let index = 0; index < board.length; index++) {
      assert.equal(children[index].key, board[index] === 0 ? 'empty' : `tile-${board[index]}`)
    }
    const next = picturePuzzle.movePuzzleTile(board, move)
    assert.ok(next, `move at ${move} should be valid`)
    board = next
  }
})

test('picture puzzle progress is isolated by day and image and invalid saves are rejected', () => {
  const records = new Map()
  const storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  }
  const board = [1, 2, 3, 4, 5, 6, 7, 0, 8]
  assert.equal(picturePuzzle.savePuzzleProgress(5, '/image.png', board, storage), true)
  assert.deepEqual(picturePuzzle.loadPuzzleProgress(5, '/image.png', storage), board)
  assert.equal(picturePuzzle.loadPuzzleProgress(6, '/image.png', storage), null)
  assert.equal(picturePuzzle.loadPuzzleProgress(5, '/other.png', storage), null)
  records.set('advent-picture-puzzle:5:/image.png', JSON.stringify([2, 1, 3, 4, 5, 6, 7, 8, 0]))
  assert.equal(picturePuzzle.loadPuzzleProgress(5, '/image.png', storage), null)
  assert.equal(picturePuzzle.savePuzzleProgress(5, '/image.png', board, { setItem: () => { throw new Error('unavailable') } }), false)
})

test('picture puzzle renders accessible tiles, finished image and invalid image errors', () => {
  const entry = advent.parseAdventContent({ days: { 5: { type: 'puzzle', content: '/images/muchy.png' } } })[5]
  const html = renderToString(createElement(AdventEntryView, { day: 5, entry }))
  assert.ok(html.includes('surprise-picture-puzzle'))
  assert.ok(html.includes('Hracia plocha obrázkovej skladačky'))
  assert.equal((html.match(/class="picture-puzzle-tile"/g) ?? []).length, 8)
  assert.ok(!html.includes('picture-puzzle-number'))
  assert.ok(html.includes('aria-label="Dielik '))
  assert.ok(html.includes('Zamiešať znova'))
  assert.ok(renderToString(createElement(PicturePuzzle, { day: 5, image: 'javascript:alert(1)' })).includes('role="alert"'))

  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 0]) },
  })
  try {
    const complete = renderToString(createElement(PicturePuzzle, { day: 5, image: '/images/muchy.png' }))
    assert.ok(complete.includes('Podarilo sa!'))
    assert.ok(complete.includes('Poskladaný obrázok na deň 5'))
    assert.ok(!complete.includes('picture-puzzle-board'))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('morning messages are optional and preserved for every surprise type', () => {
  const types = ['poem', 'link', 'image', 'online_image', 'audio', 'challenge', 'riddle', 'coupon', 'joke', 'fact', 'quote', 'sudoku', 'puzzle']
  const days = Object.fromEntries(types.map((type, index) => [
    index + 1, { type, content: 'surprise', morningMessage: 'Good morning!\nA little note.' },
  ]))
  days[14] = { type: 'poem', content: 'surprise', morningMessage: '  ' }
  days[15] = { type: 'poem', content: 'surprise', morningMessage: 123 }
  const parsed = advent.parseAdventContent({ days })
  for (let day = 1; day <= types.length; day++) {
    assert.equal(parsed[day].morningMessage, 'Good morning!\nA little note.')
  }
  assert.ok(!('morningMessage' in parsed[14]))
  assert.ok(!('morningMessage' in parsed[15]))
})

test('morning messages use the local day and stop exactly at 9:00', () => {
  const time = (month, day, hour, minute = 0, second = 0) => new Date(2026, month - 1, day, hour, minute, second)
  assert.equal(advent.isMorningMessageTime(5, time(12, 4, 8, 59, 59)), false)
  assert.equal(advent.isMorningMessageTime(5, time(12, 5, 0)), true)
  assert.equal(advent.isMorningMessageTime(5, time(12, 5, 8, 59, 59)), true)
  assert.equal(advent.isMorningMessageTime(5, time(12, 5, 9)), false)
  assert.equal(advent.isMorningMessageTime(5, time(12, 6, 8)), false)
  assert.equal(advent.isMorningMessageTime(5, time(11, 5, 8)), false)
  assert.equal(advent.isMorningMessageTime(0, time(12, 5, 8)), false)
  assert.equal(advent.isMorningMessageTime(5, time(12, 5, 8), '2026-12-06'), false)
  assert.equal(advent.isMorningMessageTime(5, time(12, 6, 8), '2026-12-06'), true)
  assert.equal(advent.isMorningMessageTime(5, time(12, 6, 9), '2026-12-06'), false)
  assert.equal(advent.isMorningMessageTime(5, time(12, 5, 8), 'invalid'), true)
  assert.equal(advent.isMorningMessageTime(5, new Date(2027, 11, 6, 8), '2026-12-06'), false)
})

test('dialog shows the morning message only after opening and for the configured date', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 6, 8, 59, 59) })
  const types = ['poem', 'link', 'image', 'audio', 'challenge', 'riddle', 'coupon', 'joke', 'fact', 'quote', 'sudoku', 'puzzle']
  const render = (entry, opened = true, loading = false, loadError = false) => renderToString(createElement(AdventDialog, {
    day: 5, entry, opened, loading, loadError,
    onReveal: () => {}, onClose: () => {}, onRetry: () => {},
  }))
  for (const type of types) {
    const entry = advent.parseAdventContent({ days: {
      5: { type, content: 'surprise', date: '2026-12-06', morningMessage: 'A special morning' },
    } })[5]
    assert.ok(render(entry).includes('A special morning'), type)
    assert.ok(!render(entry, false).includes('A special morning'), type)
    assert.ok(!render(entry, true, true).includes('A special morning'), type)
    assert.ok(!render(entry, true, false, true).includes('A special morning'), type)
  }
  const entry = { type: 'poem', content: 'surprise', unlockDate: '2026-12-06', morningMessage: 'A special morning' }
  t.mock.timers.tick(1000)
  assert.ok(!render(entry).includes('A special morning'))
  assert.ok(!render({ type: 'poem', content: 'surprise' }).includes('morning-message'))
})

test('challenge fun facts are initially collapsed and absent from ordinary challenges', () => {
  const render = (entry) => renderToString(createElement(AdventEntryView, { day: 2, entry }))
  const html = render({ type: 'challenge', content: 'Eat a banana.', funFact: 'Bananas contain potassium.' })
  assert.match(html, /<details class="riddle-answer"><summary>[^<]+<\/summary><p>Bananas contain potassium\.<\/p><\/details>/)
  assert.ok(!render({ type: 'challenge', content: 'Make tea.' }).includes('<details'))
})

test('sudoku puzzles require 81 valid cells and no conflicting clues', () => {
  const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
  assert.equal(sudoku.parseSudokuPuzzle(puzzle).length, 81)
  assert.equal(sudoku.parseSudokuPuzzle(puzzle.slice(1)), null)
  assert.equal(sudoku.parseSudokuPuzzle(`${puzzle.slice(0, 80)}x`), null)
  assert.equal(sudoku.parseSudokuPuzzle(`${puzzle.slice(0, 1)}5${puzzle.slice(2)}`), null)
  assert.equal(sudoku.parseSudokuPuzzle(`${puzzle.slice(0, 1)}\n${puzzle.slice(1)}`).length, 81)
  const solution = '534678912672195348198342567859761423426853791713924856961537284287419635345286179'
  assert.equal(sudoku.isSudokuSolved([...solution].map(Number)), true)
  assert.equal(sudoku.isSudokuSolved([...solution.slice(0, 80) + '0'].map(Number)), false)
  assert.ok(sudoku.getSudokuConflicts([...solution.slice(0, 1) + '5' + solution.slice(2)].map(Number)).size > 0)
})

test('solved Sudoku results persist until explicitly reset', () => {
  const puzzle = sudoku.parseSudokuPuzzle('530070000600195000098000060800060003400803001700020006060000280000419005000080079')
  const solution = [...'534678912672195348198342567859761423426853791713924856961537284287419635345286179'].map(Number)
  const records = new Map()
  const storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  }

  assert.equal(sudoku.saveSudokuResult(puzzle, solution, storage), true)
  assert.deepEqual(sudoku.loadSudokuResult(puzzle, storage), solution)
  assert.equal(sudoku.saveSudokuResult(puzzle, puzzle, storage), false)
  assert.equal(sudoku.clearSudokuResult(puzzle, storage), true)
  assert.equal(sudoku.loadSudokuResult(puzzle, storage), null)
})

test('Sudoku progress persists between visits and preserves puzzle clues', () => {
  const puzzle = sudoku.parseSudokuPuzzle('530070000600195000098000060800060003400803001700020006060000280000419005000080079')
  const progress = [...puzzle]
  progress[2] = 4
  const records = new Map()
  const storage = {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  }

  assert.equal(sudoku.saveSudokuProgress(puzzle, progress, storage), true)
  assert.deepEqual(sudoku.loadSudokuProgress(puzzle, storage), progress)
  assert.equal(sudoku.loadSudokuResult(puzzle, storage), null)

  const changedClue = [...progress]
  changedClue[0] = 1
  assert.equal(sudoku.saveSudokuProgress(puzzle, changedClue, storage), false)
  assert.equal(sudoku.clearSudokuResult(puzzle, storage), true)
  assert.equal(sudoku.loadSudokuProgress(puzzle, storage), null)
})

test('sudoku entries render an accessible interactive board and reject malformed puzzles', () => {
  const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
  const html = renderToString(createElement(SudokuGame, { puzzle }))
  assert.ok(html.includes('Hracia plocha sudoku'))
  assert.equal((html.match(/class="sudoku-cell/g) ?? []).length, 81)
  assert.ok(html.includes('Skontrolovať'))
  assert.ok(html.includes('Reset'))
  assert.ok(renderToString(createElement(SudokuGame, { puzzle: 'invalid' })).includes('role="alert"'))
})

test('completed Sudoku hides the board and number pad while keeping the cookie and reset action', () => {
  const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
  const solution = [...'534678912672195348198342567859761423426853791713924856961537284287419635345286179'].map(Number)
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => key === `advent-sudoku-result:${puzzle}` ? JSON.stringify(solution) : null,
    },
  })

  try {
    const html = renderToString(createElement(SudokuGame, { puzzle }))
    assert.ok(!html.includes('class="sudoku-cell'))
    assert.ok(!html.includes('sudoku-number-pad'))
    assert.ok(html.includes('sudoku-cookie-art'))
    assert.ok(html.includes('Zahrať znova'))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('new surprise types render accessible controls and errors for invalid data', () => {
  const render = (entry) => renderToString(createElement(AdventEntryView, { day: 5, entry }))
  const audio = render({ type: 'audio', content: '/audio/message.wav' })
  assert.match(audio, /<audio[^>]*controls=""/)
  assert.ok(audio.includes('src="/audio/message.wav"'))
  assert.ok(render({ type: 'audio', content: 'javascript:alert(1)' }).includes('role="alert"'))
  const challenge = render({ type: 'challenge', content: 'Make hot chocolate.' })
  assert.ok(challenge.includes('Make hot chocolate.'))
  const riddle = render({ type: 'riddle', content: 'What has hands?', answer: 'A clock.' })
  assert.match(riddle, /<input\b/)
  assert.ok(riddle.includes('Skontrolovať'))
  assert.ok(!riddle.includes('A clock.'))
  assert.ok(!riddle.includes('Odhaliť odpoveď'))
  assert.ok(render({ type: 'riddle', content: 'Question', answer: null }).includes('role="alert"'))
  const couponHtml = render({ type: 'coupon', content: 'Movie night', image: '/images/badge.svg' })
  assert.ok(couponHtml.includes('src="/images/badge.svg"'))
  assert.match(couponHtml, /<button[^>]*disabled=""/)
  assert.ok(couponHtml.includes('Stiahnuť kupón'))
  assert.ok(render({ type: 'coupon', content: 'Gift', image: 'https://example.com/badge.svg' }).includes('role="alert"'))
  assert.ok(render({ type: 'coupon', content: 'Gift', image: null }).includes('role="alert"'))
  const joke = render({ type: 'joke', content: 'What melts?', punchline: 'A snowman.' })
  assert.match(joke, /<details[^>]*><summary>Odhaliť pointu<\/summary>/)
  assert.ok(joke.includes('A snowman.'))
  assert.ok(render({ type: 'joke', content: 'Question', punchline: null }).includes('role="alert"'))
  const fact = render({ type: 'fact', content: 'Snowflakes have six sides.' })
  assert.ok(fact.includes('Snowflakes have six sides.'))
  assert.ok(fact.includes('lucide-lightbulb'))
  const quote = render({ type: 'quote', content: 'Be kind.', author: 'A friend' })
  assert.ok(quote.includes('surprise-quote'))
  assert.ok(quote.includes('Be kind.'))
  assert.ok(quote.includes('A friend'))
  assert.ok(quote.includes('lucide-quote'))
  assert.ok(riddle.includes('lucide-puzzle'))
  assert.ok(!riddle.includes('lucide-lightbulb'))
})

test('coupon downloads render the loaded image to a PNG at its natural size', (t) => {
  const image = { complete: true, naturalWidth: 720, naturalHeight: 480 }
  const calls = []
  const link = { click: () => calls.push('click') }
  const canvas = {
    getContext: (type) => {
      assert.equal(type, '2d')
      return { drawImage: (...args) => calls.push(args) }
    },
    toDataURL: (type) => {
      assert.equal(type, 'image/png')
      return 'data:image/png;base64,test'
    },
  }
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: (type) => type === 'canvas' ? canvas : link },
  })
  t.after(() => {
    if (previousDocument) Object.defineProperty(globalThis, 'document', previousDocument)
    else delete globalThis.document
  })

  coupon.downloadCouponPng(image, 8)
  assert.equal(canvas.width, 720)
  assert.equal(canvas.height, 480)
  assert.deepEqual(calls, [[image, 0, 0], 'click'])
  assert.equal(link.href, 'data:image/png;base64,test')
  assert.equal(link.download, 'kupon-8.png')
  assert.throws(() => coupon.downloadCouponPng({ ...image, complete: false }, 8), /not loaded/)
  canvas.getContext = () => null
  assert.throws(() => coupon.downloadCouponPng(image, 8), /canvas/)
})

test('calendar fills all 24 days with every supported type and usable local assets', async () => {
  const sample = JSON.parse(await readFile(new URL('../public/advent-calendar.json', import.meta.url), 'utf8'))
  const parsed = advent.parseAdventContent(sample)
  assert.deepEqual(Object.keys(parsed).map(Number), Array.from({ length: 24 }, (_, index) => index + 1))
  assert.deepEqual(new Set(Object.values(parsed).map((entry) => entry.type)),
    new Set(['poem', 'fact', 'sudoku', 'image', 'audio', 'challenge', 'riddle', 'coupon', 'joke', 'link', 'quote', 'crossword', 'quiz']))
  for (const entry of Object.values(parsed)) {
    if (entry.type !== 'crossword') assert.ok(entry.content.trim())
    if (entry.type === 'sudoku') assert.ok(sudoku.parseSudokuPuzzle(entry.content))
    if (entry.type === 'riddle') assert.ok(entry.answer?.trim())
    if (entry.type === 'joke') assert.ok(entry.punchline?.trim())
    if (entry.type === 'link') {
      assert.ok(scratch.safeHttpUrl(entry.content))
      assert.ok(!entry.content.includes('example.com'))
    }
    if (entry.type === 'image') {
      assert.ok(advent.safeLocalMediaUrl(entry.content))
      assert.ok((await readFile(new URL(`../public${entry.content}`, import.meta.url))).length > 0)
    }
  }
  const audioEntry = Object.values(parsed).find((entry) => entry.type === 'audio')
  const audio = await readFile(new URL(`../public${audioEntry.content}`, import.meta.url))
  assert.equal(audio.toString('ascii', 0, 4), 'RIFF')
  assert.equal(audio.toString('ascii', 8, 12), 'WAVE')
  const couponEntry = Object.values(parsed).find((entry) => entry.type === 'coupon')
  const badge = await readFile(new URL(`../public${couponEntry.image}`, import.meta.url), 'utf8')
  assert.match(badge, /<svg\b/)
})

test('each surprise type has its own presentation', () => {
  const entries = [
    [{ type: 'poem', content: 'Poem' }, 'poem-paper'],
    [{ type: 'link', content: 'https://example.com' }, 'surprise-link'],
    [{ type: 'image', content: '/images/sample.svg' }, 'surprise-photo'],
    [{ type: 'audio', content: '/audio/message.wav' }, 'surprise-audio-card'],
    [{ type: 'challenge', content: 'Challenge' }, 'surprise-challenge'],
    [{ type: 'riddle', content: 'Riddle', answer: 'Answer' }, 'surprise-riddle'],
    [{ type: 'coupon', content: 'Coupon', image: '/images/badge.svg' }, 'surprise-coupon'],
    [{ type: 'joke', content: 'Joke', punchline: 'Punchline' }, 'surprise-joke'],
    [{ type: 'fact', content: 'Fact' }, 'surprise-fact'],
    [{ type: 'quote', content: 'A kind word.', author: 'Someone' }, 'surprise-quote'],
    [{ type: 'sudoku', content: '530070000600195000098000060800060003400803001700020006060000280000419005000080079' }, 'surprise-sudoku'],
  ]
  for (const [entry, className] of entries) {
    const html = renderToString(createElement(AdventEntryView, { day: 1, entry }))
    assert.ok(html.includes(className), `${entry.type} should use ${className}`)
  }
})

test('shuffled order contains each day once and invalid stored orders are rejected', () => {
  const shuffled = advent.shuffleDays(() => 0)
  assert.equal(shuffled.length, 24)
  assert.deepEqual([...shuffled].sort((a, b) => a - b), Array.from({ length: 24 }, (_, i) => i + 1))
  assert.notDeepEqual(shuffled, Array.from({ length: 24 }, (_, i) => i + 1))
  assert.notDeepEqual(advent.shuffleDays(() => 0.999), Array.from({ length: 24 }, (_, i) => i + 1))
  assert.equal(advent.isValidDayOrder(shuffled), true)
  assert.equal(advent.isValidDayOrder([...shuffled.slice(0, 23), shuffled[0]]), false)
  assert.equal(advent.isValidDayOrder([...shuffled.slice(0, 23), 25]), false)
  assert.equal(advent.isValidDayOrder(null), false)
})

test('next available day is the first missing day, including legacy out-of-order progress', () => {
  assert.equal(advent.nextUnopenedDay(new Set()), 1)
  assert.equal(advent.nextUnopenedDay(new Set([1, 2])), 3)
  assert.equal(advent.nextUnopenedDay(new Set([1, 3, 5])), 2)
  assert.equal(advent.nextUnopenedDay(new Set(Array.from({ length: 24 }, (_, i) => i + 1))), null)
})

test('advent days unlock on their December date and support an explicit date', () => {
  const decemberFifth = new Date(2026, 11, 5)
  assert.equal(advent.isAdventDayAvailable(1, decemberFifth), true)
  assert.equal(advent.isAdventDayAvailable(5, decemberFifth), true)
  assert.equal(advent.isAdventDayAvailable(6, decemberFifth), false)
  assert.equal(advent.isAdventDayAvailable(24, decemberFifth), false)
  assert.equal(advent.isAdventDayAvailable(1, decemberFifth, '2026-12-10'), false)
  assert.equal(advent.isAdventDayAvailable(1, new Date(2026, 11, 10), '2026-12-10'), true)
  assert.equal(advent.isAdventDayAvailable(1, new Date(2026, 11, 10), 'not-a-date'), true)
})

test('calendar renders saved tile order and locks future dates', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 9, 31) })
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const order = Array.from({ length: 24 }, (_, i) => 24 - i)
  const storage = new Map([
    ['advent-day-order', JSON.stringify(order)],
    ['advent-opened-days', JSON.stringify([1, 3])],
  ])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => storage.get(key) ?? null },
  })
  try {
    const html = renderToString(createElement(AdventPage))
    assert.equal((html.match(/class="day-door/g) ?? []).length, 24)
    assert.deepEqual([...html.matchAll(/aria-label="Deň (\d+):/g)].map((match) => Number(match[1])), order)
    assert.match(html, /disabled="" aria-label="Deň 24: zamknuté do určeného dňa"/)
    assert.match(html, /disabled="" aria-label="Deň 2: zamknuté do určeného dňa"/)
    assert.match(html, /<button type="button" aria-label="Deň 1: otvorené, pozrieť prekvapenie"/)
    assert.match(html, /<button type="button" aria-label="Deň 3: otvorené, pozrieť prekvapenie"/)
    assert.ok(html.includes('A LITTLE JOY AWAITS'))
    assert.ok(html.includes('A LITTLE DECEMBER MAGIC'))
    assert.ok(html.includes('Made for moments worth keeping'))
    assert.ok(html.includes('A little magic,<br/><em>every day.</em>'))
    assert.match(html, /<span class="door-label" lang="en">DAY<\/span>/)
    assert.ok(html.includes('Tvoj kalendár'))
    assert.ok(!html.includes('Sign in'))
    assert.ok(!html.includes('My account'))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('document declares Slovak and sample image text is localized', async () => {
  const [html, image, badge] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../public/images/sample.svg', import.meta.url), 'utf8'),
    readFile(new URL('../public/images/yes-day-badge.svg', import.meta.url), 'utf8'),
  ])
  assert.match(html, /<html lang="sk">/)
  assert.ok(image.includes('Veselé Vianoce'))
  assert.ok(badge.includes('YES DAY'))
})

test('mobile calendar has four columns and no breakpoint reduces the column count', async () => {
  const css = await readFile(new URL('../src/index.css', import.meta.url), 'utf8')
  const columns = [...css.matchAll(/\.door-grid\s*\{[^}]*grid-template-columns:\s*repeat\((\d+),\s*minmax\(0,\s*1fr\)\)/gs)]
    .map((match) => Number(match[1]))
  assert.deepEqual(columns, [4, 6])
})

test('surprise entries render safe links, images, and poems', () => {
  const poem = renderToString(createElement(AdventEntryView, {
    day: 1, entry: { type: 'poem', content: 'A\nB' },
  }))
  assert.ok(poem.includes('A\nB'))
  assert.match(poem, /class="poem-paper"/)
  assert.match(poem, /class="poem-text"/)
  assert.equal((poem.match(/class="[^"]*poem-heart[^"]*"/g) ?? []).length, 2)
  assert.ok(poem.indexOf('poem-heart') < poem.indexOf('A\nB'))
  assert.ok(poem.lastIndexOf('poem-heart') > poem.indexOf('A\nB'))

  const link = renderToString(createElement(AdventEntryView, {
    day: 2, entry: { type: 'link', content: 'https://example.com' },
  }))
  assert.ok(link.includes('href="https://example.com/"'))
  assert.ok(link.includes('rel="noopener noreferrer"'))
  assert.ok(link.includes('Za týmito dvierkami na teba čaká výnimočné prekvapenie.'))
  assert.ok(!link.includes('poem-paper'))

  const commentedLinkEntry = advent.parseAdventContent({ days: {
    3: { type: 'link', content: 'https://example.com', comment: 'Vlastný odkazový komentár.' },
    5: { type: 'link', content: 'https://example.com', comment: '  ' },
  } })
  assert.deepEqual(commentedLinkEntry[3], {
    type: 'link', content: 'https://example.com', comment: 'Vlastný odkazový komentár.',
  })
  assert.deepEqual(commentedLinkEntry[5], { type: 'link', content: 'https://example.com' })
  const commentedLink = renderToString(createElement(AdventEntryView, {
    day: 3, entry: commentedLinkEntry[3],
  }))
  assert.ok(commentedLink.includes('Vlastný odkazový komentár.'))
  assert.ok(!commentedLink.includes('Za týmito dvierkami'))

  const image = renderToString(createElement(AdventEntryView, {
    day: 4, entry: { type: 'image', content: '/images/sample.svg' },
  }))
  assert.ok(image.includes('src="/images/sample.svg"'))
  assert.ok(!image.includes('poem-paper'))
})
