# Ura — oracle development backlog

The goal is an observant, symbolically literate personal oracle: the magic comes from the interpretation, not ornate language. Keep the existing visual identity and daily ritual. No framework or build step. No personal details, private almanac, diary, keys, or live reading outputs in this public repository.

## Daily oracle (first milestone)

- [x] D01 — Audit the daily pipeline: the Today headline is a fixed almanac lookup; the optional long reading inherits it; the existing prose rules suppress the voice of a reader.
- [x] D02 — Build a versioned evidence adapter for the existing almanac. Keep the transiting body, natal target, and aspect distinct; rank day-level contacts, separate longer arcs, account for lunar phase and calendar symbolism, do not invent missing data. Add whole-sign placements, approximate daily lunar phases, contact lifecycle and shared natal themes; preserve uncertainty about exact timings and rounded sign boundaries.
- [x] D03 — Write a dedicated daily oracle prompt, not a generic advice prompt. Direct, natural English; a short headline, interpretation, observable point of attention, and optional small symbolic act. Show uncertainty and avoid fabricated events. Require evidence references and validate the response before saving. Leave tarot wording unchanged in this milestone.
- [x] D04 — Wire the new oracle into Today with an explicit reveal. Once revealed, preserve the result on the device, in backups, and in configured sync; never rewrite it after feedback. Existing almanac entries remain available for past/future dates. Keep the manual copy/paste path and relay path.
- [x] D05 — Incorporate existing private profile, earlier diary observations and feedback, without taking recent loss or other tender material into the prompt. Avoid using notes from the day being read.
- [ ] D06 — Review the privately prepared week of genuine-almanac sample readings with the owner (including quiet days and conflicting symbols); grade specificity, date sensitivity, prose, symbolic grounding, and personal relevance. No live deployment before this review.
- [x] D06a — Incorporate owner feedback: keep all divinatory mechanics out of the visible daily prose, require a self-contained headline and a coherent, concrete forecast that is not just advice. Reject obvious method disclosures before saving; allow a bounded corrective retry. Preserve existing readings and the separate almanac panels.
- [ ] D06b — Review revised samples for naturalness, coherence and concrete observations; automated jargon checks cannot establish these qualities or forecast accuracy. Test live relay output against the revised voice before deployment.
- [x] D07a — Independently cross-check the Western natal positions/ascendant, lunar-phase dates and listed aspects using public astronomical reference data and a local ephemeris. Keep the private file, exact birth inputs and individual audit results out of the repository. Preserve birth-time uncertainty.
- [ ] D07b — Audit contact selection/timing boundaries, seasonal index, Four Pillars solar boundaries, Japanese/Vietnamese calendrical traditions, and year coverage. Verify that any new calculations reproduce trustworthy references rather than claiming a complete audit based on Western checks alone.
- [ ] D08 — Replace the finite precomputed calendar with reproducible, date-aware calculations; handle midnight in Japan, actual calendar coverage, missing data, and future dates. Verify against reference fixtures (synthetic and public, never private).
- [x] D09a — Implement a five-field editable personal grimoire and explicit JSON draft import; device-only storage, private backups, preview of the personal context available to the reading model. Do not send the richer profile to existing Gist sync. Preserve legacy profile behavior for other features.
- [ ] D09b — Owner reviews the initial private grimoire draft, edits/imports it after release, and decides whether new profile fields should ever sync. Add dated context expiry and optional calendar context only with explicit consent.
- [x] D10 — Implement an evening reflection separating resonance, the observable forecast, and what actually happened. Keep a snapshot tied to the original reveal; don't turn legacy resonance notes into hits. Count past readings separately as happened, partial, missed, unsure or unrated. Feed matched user-reported outcomes into later prompts without rewriting earlier readings. Validate sync/backup, mobile interaction and review during the release gate.
- [ ] D11 — Improve retrieval and longitudinal calibration: use previous outcomes and readings to avoid repetitive themes, measure relevance, and distinguish actual notes from interpretations.
- [ ] D12 — Refine morning reveal: optional automatic generation at first open, loading/offline behavior, stable archived readings across simultaneous devices, and a small explanation of the decisive symbols on demand. Review on iPhone; preserve existing seal, typography, accessibility and reduced-motion support.

## Tarot and I Ching (after daily review)

- [ ] T01 — Audit spread selection, shuffle/randomness, reversals, card/hexagram data and position-aware interpretation.
- [ ] T02 — Build a distinct tarot reader prompt: answer the question directly, read imagery, tension, elemental/suit and positional relationships, avoid treating card meanings as a dictionary. Distinguish interpretation from factual assertions about other people.
- [ ] T03 — Retrieve relevant private grimoire context and earlier readings, with the same tender-data boundary and opt-in.
- [ ] T04 — Evaluate representative spreads and questions with the owner, including contradictory cards and uncertain outcomes.
- [ ] T05 — Review rituals/sigils/chapters so the visual symbolism and reflective loop reinforce the experience without unnecessary interface changes.

## Release gates

- Run `node --test tests/*.test.cjs` and syntax checks. Optional browser smoke: `node tests/browser-smoke.cjs` (requires installed Playwright and Chromium; set `CHROMIUM_PATH` if necessary).
- Use synthetic fixtures in source control. Test private data locally only.
- Review a real week of reading samples and the iPhone experience; confirm relay and manual fallback.
- Keep the current production branch intact until approved. Document migration/backward compatibility and the limits of symbolic forecasting.
