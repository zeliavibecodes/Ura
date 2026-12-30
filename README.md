# Ura 占

A fortune teller for every day: a message for today, chapters of the year on a calendar, and a grimoire with tarot, I Ching, rites, sigils and banishing.

Open https://zeliavibecodes.github.io/Ura/ in Safari, then Share › Add to Home Screen.

## Your private file

This repository is public, so it holds only the app. The birth chart, the calendar of messages and the diary live in `Ura private.json`, which is opened once on the phone and never committed. Settings › Backup saves a fresh copy.

In Settings › Sync, a GitHub key with the `gist` permission (the one used for Yomu and Hibi works) keeps everything in a secret Gist, so other devices get it too. A secret Gist is not listed anywhere, but anyone who has its address can read it.

## ChatGPT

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
| `js/prompts.js`, `js/write.js` | What ChatGPT is asked, how answers are checked, how they arrive |
| `js/seal.js`, `js/grid.js` | The drawing of the day and the moving lines behind the page |
| `js/sky.js` | Planets, four pillars, directions, hexagrams |
| `data/` | Meanings of the 78 cards, and the rites |
| `relay/` | The small Vercel server that holds the OpenAI key |

To try it on a computer: `python3 -m http.server`, then open http://localhost:8000.

The calendar runs from 26 December 2026 to 31 December 2027.

The cards are the 1909 Rider-Waite-Smith deck, now in the public domain in the United States.
