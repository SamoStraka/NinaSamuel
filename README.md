# Little December

A lightweight, frontend-only advent calendar. It has no login, backend, API,
or database. The 24 doors load content from `public/advent-calendar.json`;
opened days are remembered in the browser's `localStorage`.
The doors appear in a randomized order that is saved on the device. By
default, day N opens on December N and previously opened days remain available
to revisit. A door also cannot be opened before that date.

Above the calendar, a standalone traditional Advent wreath has three purple candles and one
rose candle. One more candle lights each Advent Sunday, calculated for the
current year using the device's local date. From December 24 through the end of
December, the original Christmas tree replaces the wreath. The calendar updates
at local midnight and 9:00 without a reload.

## Run locally

```sh
npm ci
npm run dev
```

## Calendar content

Edit `public/advent-calendar.json` and use one entry per day:

```json
{
  "days": {
    "1": { "type": "poem", "content": "In the quiet of the night" },
    "2": { "type": "link", "content": "https://example.com" },
    "3": { "type": "image", "content": "https://example.com/image.jpg" },
    "4": { "type": "image", "content": "/images/muchy.png" },
    "5": { "type": "audio", "content": "/audio/christmas-message.wav", "morningMessage": "Good morning!" },
    "6": { "type": "challenge", "content": "Make a cozy drink.", "funFact": "A little context for the challenge." },
    "7": { "type": "riddle", "content": "What has hands but cannot clap?", "answer": "A clock!" },
    "8": { "type": "coupon", "content": "Spoločný YES DAY.", "image": "/images/yes-day-badge.svg" },
    "9": { "type": "joke", "content": "What do you call a snowman in summer?", "punchline": "A puddle!" },
    "10": { "type": "fact", "title": "Snowflakes have six sides", "content": "Water molecules form a hexagonal structure as they freeze.", "image": "/images/fly.webp" },
    "11": { "type": "quote", "content": "A little kindness goes a long way.", "author": "A friend" },
    "12": { "type": "sudoku", "content": "530070000600195000098000060800060003400803001700020006060000280000419005000080079" },
    "13": { "type": "puzzle", "content": "/images/muchy.png" },
    "14": {
      "type": "crossword",
      "content": "Vyplň krížovku podľa otázok.",
      "clues": [
        { "clue": "Biely zimný poprašok", "answer": "SNEH", "row": 1, "column": 1, "direction": "across" },
        { "clue": "Je na oblohe počas dňa", "answer": "SLNKO", "row": 1, "column": 1, "direction": "down" }
      ]
    }
  }
}
```

Supported types are `poem`, `link`, `image` (`online_image` is also accepted),
`audio`, `challenge`, `riddle`, `coupon`, `joke`, `fact`, `quote`, `sudoku`, `puzzle`, `crossword`, and `quiz`. Sudoku `content`
is an 81-character row-major grid; use `0` or `.` for empty cells. The game checks completed rows,
columns, and 3×3 squares and does not require a separate solution field. Other types use `content` for the text or
media URL; challenges may include a `funFact` revealed on request, facts may include a short `title` and an `image` alongside their explanation in `content`, riddles also need an `answer`, jokes need a `punchline`, quotes may include an `author`,
and coupons need an `image` path
for their downloadable badge. Put local images and audio under `public/` and
use root-relative paths, such as `/audio/message.mp3` or `/images/badge.png`.
Coupon badges must be local; they are downloaded as PNG images, including when
the source badge is an SVG. Links and remote
images or audio must use HTTP or HTTPS. Audio formats depend on browser
support; MP3, M4A, and WAV are common choices. The sample audio and badge
can be replaced with your own files. Days without content show a placeholder.

Fact explanations preserve line breaks: use `\n` in JSON for a new line and
`\n\n` between paragraphs. Headings and bullet characters can be written as
plain text, for example `"content": "Úvod.\n\nAKO TO FUNGUJE?\n• Prvý bod\n• Druhý bod"`.

For `puzzle`, set `content` to a local image path or HTTP(S) image URL. The
image is cropped to a square and shuffled into a solvable 3×3 sliding puzzle.
Tap or use the keyboard to move a tile next to the empty space; the complete
image appears when solved. Progress is saved on the device for each day and
image, and the shuffle button starts a new puzzle.

Riddles require a typed correct answer before revealing the answer and a cookie
reward. Matching ignores case, accents, punctuation, and extra whitespace.
Use `acceptedAnswers` (an optional array of strings) for short answers or synonyms
when `answer` includes an explanation. An optional local `image` path is shown
only after solving; day 7 uses `/images/ship.svg`.

For `crossword`, `content` is optional and is not displayed; `clues` is an array of at
least two objects with `clue`, `answer`, `row`, `column`, and `direction`.
Rows and columns are 1-based; directions are `across` and `down`. Answers
must contain letters only (including Slovak diacritics), fit within a 12×12
grid, and form one connected crossword with matching letters at intersections.
Answers in the same direction cannot overlap. Clue numbers are assigned
automatically. Answers are case-insensitive and accept answers with or without diacritics. Progress
is saved automatically after every letter or deletion in this browser, and
restored when reopening the crossword or refreshing the page. Saves are kept
per day and layout; editing the clues does not erase them, while changing
the answers or their positions starts a new board.

For a horizontal-only crossword with a vertical secret, add `secretColumn`
(a 1-based column number) and use only `across` clues, one per consecutive
row starting at 1. Each answer must cross that column. Its cells are
highlighted. The check button validates every answer, not just the secret column.
If the secret column is correct but any other answer cell is wrong or empty,
it shows "Ojojoj niekto tu podvádza" and increments `podvody` in the saved
crossword progress. This counter persists across reloads and game restarts.
After a successful check the crossword is hidden, and the result remains
available on revisits until the replay button starts a fresh game.
Optionally add `"resultMessage": "Prajem ti najkrajšie {answer}!"` to display
a sentence instead of the word alone. Include `{answer}` exactly once; it is
replaced with the solved word and highlighted. Without a message, the word is
shown by itself.

For `quiz`, `content` is an optional introduction and `questions` is a nonempty
array. Each question needs `question` and `answer` strings. For a single-choice
question add an `options` array containing at least two unique strings, including
the exact answer; otherwise the player types an answer. Typed answers ignore
case, accents, punctuation, and extra whitespace; optionally add
`acceptedAnswers` for alternatives. An optional `proof` object has a `type`
of `image` or `link` and a `url`, and appears after the answer. Add an optional
`comment` string inside `proof` to display an explanation alongside the proof.
Comments support line breaks and appear only after submitting an answer. Images accept
root-relative paths or HTTP(S) URLs; links require HTTP(S). For example:

```json
{
  "type": "quiz",
  "questions": [
    { "question": "What fruit?", "options": ["Banana", "Apple"], "answer": "Banana",
      "proof": { "type": "link", "url": "https://en.wikipedia.org/wiki/Banana", "comment": "Here is the explanation!" } },
    { "question": "What flies?", "answer": "Bird", "acceptedAnswers": ["A bird"],
      "proof": { "type": "image", "url": "/images/example.png" } }
  ]
}
```

Each submitted answer is scored once; feedback appears before the next question.
The final result praises scores of at least 70%. Answers, the current feedback
slide, and the final result are saved locally per day and question configuration;
changing questions starts a new quiz.
The replay button clears the saved answers and score and starts from question
one. Slides use gentle transitions and respect reduced-motion preferences.

Any entry can include an optional `morningMessage` string. It appears alongside
the surprise after the door is opened, including on revisits, only from local
midnight until 9:00 a.m. on that door's date. By default this is December N
for day N; if an entry has a valid `unlockDate` (or its `date` alias) in
`YYYY-MM-DD` format, that date is used instead. The message disappears at 9:00
even if the surprise remains open.

The bundled calendar fills all 24 days with Slovak Advent surprises. Days 1
and 2 introduce the tone; the remaining days mix
poems, facts, puzzles, small challenges, and gifts.

## Build and run with Docker

```sh
npm run build
docker build -t little-december .
docker run --rm -p 8080:8080 little-december
```

The production build includes an installable PWA. App name and theme colors
can be set with `VITE_APP_NAME`, `VITE_THEME_COLOR`, and
`VITE_BACKGROUND_COLOR` at build time.
