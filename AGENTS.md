# Notes for anyone (or any AI) editing Ura

Plain HTML, CSS and JavaScript. No framework and no build step. The scripts share one global scope and load in the order listed in `js/boot.js`.

Ura runs in two places from the same code: the website, and a private page inside Claude (`IN_CLAUDE`, `js/claude.js`, built by `tools/claude.py`). Send every request for a text through `askWriter` in `js/write.js`, and save through `put`, so both keep working. Keep the shape of the script lists in `js/boot.js`, because the build reads them.

## Never commit

- Anything from `Ura private.json`: birth details, chart, pillars, messages, chapters, diary entries.
- The page built by `tools/claude.py`.
- Keys, the relay's secret word, real profile files, private reading samples, or names of people.

## Design

- Hiragino Mincho for titles and messages, SF for the interface, SF Mono for small labels. Keep the sizes already in `css/style.css`.
- Black on off-white, and off-white on black in dark mode. One red, used only as an accent.
- One line grid runs behind every page. At most one floating button per page. Sheets come from below.
- Respect reduced motion.

## Writing

For daily oracles, follow the direct, natural voice and evidence boundaries in `js/oracle.js`. Do the symbolic thinking privately; display only a concrete, intelligible interpretation in conversational English. Every visible field must develop the same forecast, without explaining astrology, using riddles or defaulting to life advice. Short sentences are welcome; depth comes from the interpretation. Daily readings are immutable once revealed. Tarot follows js/tarot.js: answer the actual question, synthesize positional and symbolic relationships in plain English, and mention only drawn cards. I Ching follows js/iching.js: reading anchored in the supplied classical text, moving lines and relating figure; context never overrides the symbols. Chapter readings use js/chapter-reader.js to synthesize imported multi-week evidence across actual date ranges, and endings reflect user observations without turning forecasts into facts. Only archived combined casts retain the older rules below.
- A warm, clever friend talking to one person. Flowing, connected sentences in everyday words. No short choppy lines, slogans or hedging.
- Never explain how a message was made, and never refer to something she would have to remember.
- Only card and coin readings name their cards.
- Leave out illness, death, grief, loss and pets, unless the question asked right now is about them. `TENDER` in `js/prompts.js` keeps such notes from being sent or shown again. Keep it.
- Two days in a row must not tell the same story. `oracleFresh` leaves out what the last two readings were built on, and `oracleEchoes` asks for one rewrite when a new text is too close to a recent one. Keep both.
- A revealed reading stays as it is, with one exception the owner asked for: once a day, before a note is added, she can ask for a different reading. The first is kept inside it as `first`, and the replacement wins when copies are merged.
- Daily oracles are checked by `parseOracle`; the tarot uses `tarotFaults` for basic spread/format checks; I Ching uses `ichingFaults` for basic cast/format checks; chapter uses `chapterFaults` for basic voice and sensitivity checks; legacy combined casts use `cardFaults`.
- Follow the working plan in `BACKLOG.md`. Use synthetic fixtures in tests.
