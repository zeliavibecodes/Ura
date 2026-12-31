# Ura 占

A fortune teller for every day: a message for today, chapters of the year on a calendar, and a grimoire with tarot, I Ching, rites, sigils and banishing.

Open https://zeliavibecodes.github.io/Ura/ in Safari, then Share › Add to Home Screen.

## Daily oracle (development)

The daily oracle reads ranked evidence from the existing almanac and interprets it in a direct personal voice. It can be revealed once per Tokyo date and is then kept with the private notes (including in backups and a separate Gist file, when sync is connected). It is available by relay or the existing copy/paste workflow. The legacy calendar remains a preview for other dates. The reading engine has been exercised privately against a real almanac and its Western astronomical foundations have been cross-checked; timing and calendrical details still need further validation. Symbolic interpretations are not scientifically reliable forecasts.

Ura interprets the symbolism behind the scenes. Visible oracle text describes one coherent, concrete possibility in plain conversational English, not the planets or the method. Obvious method disclosures are rejected before saving and the relay can make one corrective attempt. The separate expandable almanac panels are still available for people who want the source material; previously revealed readings are not rewritten. The optional practice is relevant to the forecast, not a mandatory ritual.

The daily note asks separately whether the predicted observation happened and whether the reading felt relevant. Either answer and a note are optional. Grimoire → Days reports past observations as happened, partly, not happened, unsure or unrated, without presenting them as a scientific accuracy score. Old true/part/no ratings remain notes, not observed hits. Feedback lives in the existing private notes and backups, anchored to the original reveal; if an older app edits that date, it may replace these additional fields. Feedback on a conflicting reveal remains with its original note and is excluded from the observation tally.

The daily reading now synthesizes overlapping life areas, contrasting aspects, and longer symbolic themes before choosing one meaningful experience. A concrete observation is an example of how that experience might manifest, not a claim that it is the day's most important event. In the existing Personal context fold, a short optional current situation can be used for seven Tokyo dates; edits take effect only when a reading is requested. It remains on this device, not in sync or backup, and known circumstances aren't counted as predictions. Leave it blank for the normal one-tap reveal.

In **Settings → Personal grimoire**, you can edit an identity, world, rhythms, current intentions and reading preferences. Import a separate `ura-profile` JSON (version 1) as a draft and tap Save only after reviewing it. This richer context stays on the device and in user-initiated private backups, never in the GitHub Gist; relevant non-sensitive fields are included in reading prompts. The old About you text remains in legacy backups and sync as a fallback only when no portrait has been saved; review the migration draft in Settings. Tarot uses a fixed shuffled deck with the original 25% reversal probability and position-aware interpretations. Earlier related questions are included only if selected for that draw; generated interpretations are not fed back as facts. Existing spreads and saved readings are unchanged.

I Ching now uses the received Zhou Yi classical text and James Legge’s public-domain 1882 translation, with traditional Images, actual changing statements, and the relating figure. It interprets the primary situation and all moving lines, using the special statements for all-changing Heaven and Earth. The relating figure is conditional, not an inevitable prediction. Open Classical text under a cast to inspect the historical source; see [text attribution and limitations](data/ICHING-SOURCES.md). The coin ritual and existing readings are preserved.

Chapters keep the seven date ranges, titles, closing ritual and saved notes from the imported almanac. Opening readings synthesize sustained non-lunar contacts, overlapping longer arcs, lunar milestones, contrasting natal themes and actual date windows. Missing dates are explicitly recorded. Generate a reading even without supplying an intention. The prewritten chapter overview remains available in a collapsed section, but is not used as evidence. Closing reflections use the person's dated observations and own reflection; wishes remain wishes, and generated predictions are excluded from the reflection prompt. Chapter reading dates are retained to distinguish a later reread. Sensitive notes stay local and are not included in either generated reading.

See [BACKLOG.md](BACKLOG.md) for the release plan. Run `node --test tests/*.test.cjs` for synthetic tests. The optional `node tests/browser-smoke.cjs` uses Playwright and Chromium; set `CHROMIUM_PATH` if Chromium is not at `/usr/bin/chromium`.

## Your private file

This repository is public, so it holds only the app. The birth chart, the calendar of messages and the diary live in `Ura private.json`, which is opened once on the phone and never committed. Settings › Backup saves a fresh copy.

In Settings › Sync, a GitHub key with the `gist` permission (the one used for Yomu and Hibi works) keeps everything in a secret Gist, so other devices get it too. A secret Gist is not listed anywhere, but anyone who has its address can read it.

## Ura inside Claude

The same code also runs as a private page inside Claude, where Claude writes the readings as part of the Claude plan. There is no key and no separate bill. Entries are kept in the owner's Claude account instead of the Gist, so the two versions do not sync with each other; Settings › Backup moves everything across with one file.

`python3 tools/claude.py "Ura private.json" ../ura-claude/index.html` builds that page from this repository. It contains the private almanac, so it must never be committed.

## ChatGPT (website only)

Without any setup, Ura copies each question; paste it into ChatGPT and paste the answer back.

To have readings written inside the app, set up the relay once:

1. On platform.openai.com, add a little credit, create an API key and give it a monthly limit. The API is billed separately from a ChatGPT subscription.
2. On vercel.com, choose Add New › Project and import this repository. Set Root Directory to `relay`.
3. Add two environment variables: `OPENAI_API_KEY` (the key) and `URA_WORD` (a long secret word of your own). Deploy.
4. In Ura, open Grimoire › Settings and enter the Vercel address and the same secret word.

The model is `gpt-6.1-terra`. To change it, add `OPENAI_MODEL` in Vercel and redeploy.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `css/style.css` | The page and its look |
| `js/boot.js` | Opens the private file and loads the rest, in order |
| `js/store.js` | Saving on the phone, sync with the Gist, import and export |
| `js/today.js`, `js/chapters.js`, `js/grimoire.js` | The three tabs |
| `js/spreads.js`, `js/banish.js` | Card and coin readings; the paper that folds and burns |
| `js/prompts.js`, `js/write.js` | Legacy chapter and I Ching prompts, checks, and manual/relay writing |
| `js/claude.js`, `tools/claude.py` | The version inside Claude: asking Claude, saving to the account, building the page |
| `js/tarot.js` | Fixed shuffle, tarot evidence, personal context, interpretation and validation |
| `js/oracle.js` | Ranked daily evidence, personal context, oracle prompt and validation |
| `js/days.js` | Picks the few days a month that stand out and what to say about them |
| `js/seal.js`, `js/grid.js` | The drawing of the day and the moving lines behind the page |
| `js/sky.js` | Planets, four pillars, directions, hexagrams |
| `data/` | Meanings of the 78 cards, and the rites |
| `relay/` | The small Vercel server that holds the OpenAI key |

To try it on a computer: `python3 -m http.server`, then open http://localhost:8000.

The calendar runs from 26 December 2026 to 31 December 2027.

The cards are the 1909 Rider-Waite-Smith deck, now in the public domain in the United States.
