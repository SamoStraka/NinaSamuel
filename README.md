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
    "10": { "type": "fact", "content": "Snowflakes have six sides." },
    "11": { "type": "quote", "content": "A little kindness goes a long way.", "author": "A friend" },
    "12": { "type": "sudoku", "content": "530070000600195000098000060800060003400803001700020006060000280000419005000080079" }
  }
}
```

Supported types are `poem`, `link`, `image` (`online_image` is also accepted),
`audio`, `challenge`, `riddle`, `coupon`, `joke`, `fact`, `quote`, and `sudoku`. Sudoku `content`
is an 81-character row-major grid; use `0` or `.` for empty cells. The game checks completed rows,
columns, and 3×3 squares and does not require a separate solution field. Other types use `content` for the text or
media URL; challenges may include a `funFact` revealed on request, riddles also need an `answer`, jokes need a `punchline`, quotes may include an `author`,
and coupons need an `image` path
for their downloadable badge. Put local images and audio under `public/` and
use root-relative paths, such as `/audio/message.mp3` or `/images/badge.png`.
Coupon badges must be local so they can be downloaded. Links and remote
images or audio must use HTTP or HTTPS. Audio formats depend on browser
support; MP3, M4A, and WAV are common choices. The sample audio and badge
can be replaced with your own files. Days without content show a placeholder.

Any entry can include an optional `morningMessage` string. It appears alongside
the surprise after the door is opened, including on revisits, only from local
midnight until 9:00 a.m. on that door's date. By default this is December N
for day N; if an entry has a valid `unlockDate` (or its `date` alias) in
`YYYY-MM-DD` format, that date is used instead. The message disappears at 9:00
even if the surprise remains open.

The bundled calendar fills all 24 days with Slovak Advent surprises and uses
every supported type. Days 1 and 2 introduce the tone; the remaining days mix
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
