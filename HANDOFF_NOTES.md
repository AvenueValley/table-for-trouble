# Handoff notes from the visual review

**For:** the regular developer agent.
**From:** the external visual review (Dec 8, 2026), after the "Toy Reception"
overhaul, portraits, sound, confetti and the bigger board portraits.
**Commits:** `3742d45`, `f48a6ab`, `7e6ebe1`, `acd190c`, `690bce1`.
**State at handoff:** `make check`, `make lint`, `make test` (82/82) and
`node spike/browser-smoke.mjs` (74/74) are green. Working tree clean.

Read `VISUAL_REVIEW.md` first: it is the design record (the brainstorm, the
ratings, the numbers). `VISUAL_IDENTITY.md` is the older Sol/Kimi spec; where
the two disagree, `VISUAL_REVIEW.md` wins. This file is only what I learned
that is not in either.

---

## 1. What changed that is not "just visuals"

These were needed to make the front end feel like a game, and they touch the
engine side. They are done and tested, but they change numbers the game depends
on.

| Change | Where | What to know |
| --- | --- | --- |
| **Unified live score** (Bet 1) | `rules.ts` `unifiedScoreStatement()`, `queries.ts` `SCORE_UNION` | One `CALL { … } UNION ALL` statement derived from `SCORING_RULES`. 13–27 ms on all three levels. Replaces the old adjacency-only `SCORE_ROWS`; the live score is now the whole rule set (split couples, jealousy, stranded, same-table feuds and exes). |
| **New rule** `partners-adjacent` (+1) | `rules.ts` | Partners seated together now score. |
| **Traits wired into the waves** (Bet 4) | `cascade.ts` `WAVE0`/`WAVE1`/`WAVE3` | Dove: −1 when seated next to a party (not a party themselves). Tempest: +1 when a party or a joiner. Grapevine: new wave 3 carries an incident to a table two hops away. Evidence is stored on the incident (`dampened`, `heated`). |
| **`NEAR` is real proximity** (Bet 3) | `schema.ts` `roundTableLayout()` | Tables within 1.2 × spacing (340) are NEAR; no longer a clique. 4 tables → a ring; 8 tables → 12 edges. |
| **Goals and stars** (Bet 4) | `src/ui/goals.ts` | **The targets are starting values, not playtested.** Calm: 4 / 6 / 10 drama for 8 / 16 / 40 guests. Burn: 14 / 12 / 16. Tune them by playing. |
| **Unique first names** | `gen.ts` | First names are dealt from a shuffled pool, so the mid (seed 42) and showpiece (seed 7) weddings are different from before. The same level ids now produce different guests. |
| **Generator edge types** | `gen.ts` | Unchanged logic, but note the tutorial is hand-planted (`levels.ts`) and is the only level the tests assert specifics about. |

## 2. Gotchas I hit (so you do not have to)

- **`OPTIONAL MATCH … WITH count()` chained into another `WITH` fails** on Relate
  1.5.0 WASM with `UndefinedVariable`. Use `EXISTS { … }` subqueries instead; that
  is what `WAVE0` does.
- **`execute()` with `null` params binds nothing.** A statement with `$rows`
  silently returns zero rows. Always pass the params object.
- **The first render of a level has an empty room** (before seeding finishes).
  Anything that reduces over `tables` must tolerate an empty list, or the
  viewBox becomes `Infinity`. See `buildRoom()`.
- **`moveGuest()` renders twice**: once `busy` with the OLD arrangement, once
  with the new. The floating +/− chips and the drop animation must wait for
  `!view.busy` (`renderScore()`), or they show the stale result.
- **A portrait `<g>` is built with `innerHTML`** — that is safe because it is a
  child of a token, never the board. The board itself is still patch-only.
- **Seat hit-testing** (`nearestSeat()`) reads the seat circle's `cx`/`cy`, so it
  survives the portrait change. The token's `.token-hit` rect had to grow to
  cover the portrait and the plate hanging below it.

## 3. Things that are known-incomplete or worth a look

- **40 guests on a phone is too small.** Measured at 420 px: seats are 17 px and
  portraits 16 px across, below the 24 px target in `FRONTEND_HANDOFF.md`. At
  1280 px they are 32 px and 30.5 px. The old spec's fallback was "a text seat
  picker"; it was never built. This is the main accessibility gap I know of.
- **Three trait mechanic strings in `copy.ts` are stale.** The legend now shows
  them, and they predate the wave changes: The Dove says "seated between two
  guests in a feud" (the code takes 1 off when next to *either* party, and it
  applies to exes and debts too), The Grapevine says "an extra nearby table"
  (it is a table two hops away), The Tempest says "an incident they help
  trigger" (also when they join one). Fix the wording or narrow the code.
- **`patchTokenMood()` is a no-op in practice.** It toggles `.bad`/`.good` on
  tokens, but the CSS for those classes was removed when the seal was replaced
  by the portrait. Either restore a mood cue (a ring on the portrait frame
  would be the natural place) or drop the function and its call.
- **The per-guest relationship text is never shown.** `RELATIONSHIPS[kind].describe()`
  exists for all seven types and nothing calls it. The old spec wanted "a TEXT
  list of their relationships" when a guest is selected, for accessibility
  (never colour/dash alone). Selecting a guest currently only highlights
  ribbons and shows "Seating {name}. Choose an open seat."
- **Unused copy:** `STATUS.layingPlaces`, `consulting`, `gathering`,
  `everyoneSeated`, `noRibbons`, `noIncidents`, and `LABELS.roomHeading`,
  `receptionBrief`, `stars`. Harmless; delete when convenient.
- **Dead CSS:** `.place-card-fold` and `.place-card-pin` (the plate tab went
  away with the bigger portraits), `.chip-avatar`, `.token-circle`,
  `.token-circle-text`.
- **The old "TFT Serif" files** (`public/fonts/tft-serif-*.woff2`, `OFL.txt`)
  are still shipped and still checked by the smoke test, but the stylesheet
  only lists the family as a fallback for the display face. Either remove the
  files and the test line, or keep them deliberately.
- **The "Selected only" ribbon toggle** hides ribbons in the lobby and with no
  selection; once a guest is picked it shows that guest's ribbons, which is the
  same as the default. Consider making it a real "only ever the selected
  guest's" mode, or rename it.
- **Sound has never been heard by anyone.** The test only proves each recipe
  renders audibly (peak > 0.02) and without clipping (peak < 0.99). Timbre and
  volume need a human ear.
- **Confetti frame timing is not deterministic** (the pieces are seeded, the
  animation is wall-clock). Fine for play; for a video, capture a still or the
  reduced-motion scatter.

## 4. Test-suite facts

- `spike/browser-smoke.mjs` and `spike/shots.mjs` hard-code
  `${homedir()}/.cache/ms-playwright/chromium-1169/chrome-linux/chrome`
  and ports 8099 / 8098. Move the path to `PLAYWRIGHT_BROWSERS_PATH` or an env
  var before anyone else runs them.
- `spike/shots.mjs` is a screenshot probe I added (showpiece, beat, results
  with confetti, dark mode, 420 px). It is not a test; it writes
  `spike/shot-*.png`.
- `spike/probe-union.mjs` and `spike/probe-traits.mjs` are throwaway engine
  probes kept as evidence for the unified score and the trait waves.
- **`make stores` is not byte-deterministic.** Three rebuilds of the same
  levels gave three different checksums per file (the contents are the same
  graph; something like a timestamp or page layout differs). The committed
  `.rl` files are valid, but expect spurious diffs after any `make stores` and
  do not treat them as a regression.
- The smoke test now asserts the portrait geometry by measurement (no name
  covered, portrait within 5 % of seat width, centred on top of the plate), so
  changing token geometry will fail it with a useful message.

## 5. Docs that are now out of date

- **`LOG.md`**: the Commits table, the "Front-end/visual review" context line
  ("Pending: the user is taking the visuals to other agents"), the TODO items
  for Bet 1 / Bet 3 / Bet 4, and the "Deferred (honesty gates)" paragraph all
  describe the state before this work. I did not edit `LOG.md` on purpose; it
  is your ledger. The relevant decisions to record: unified score, traits in
  waves, proximity `NEAR`, goals/stars, "The Toy Reception" identity, portraits,
  sound (off by default, no music), confetti on results, the user's override of
  "confetti-free" in `GAMEPLAN.md`, and the subtitle change.
- **`DESIGN.md`**: §4 (levels), §6 (rules/queries) and §7 (architecture) do not
  mention the unified statement, wave 3, proximity `NEAR` or `goals.ts`.
- **`FRONTEND_HANDOFF.md`**: historical (it is the brief this work answered).
  Its "39 Playwright assertions" and "exact current visual values" are no
  longer current; there are 74 assertions.
- **`VISUAL_IDENTITY.md`**: its voice rules still stand. Its art direction is
  superseded.
- **`GAMEPLAN.md`**: updated with a pointer to `VISUAL_REVIEW.md` and the
  confetti override; the five bets are otherwise as they were.

## 6. What I did not do

- No README, video, topic tag or licence (submission deliverables, deliberately
  left to you).
- No planner mode (Bet 5), no hint query (Bet 2), no daily seed or progress map
  (stars are stored in `localStorage` under `tft-progress`, so a map is cheap
  to add).
- No text seat picker for small screens.
- The query drawer still lists the individual rule statements from
  `SCORING_RULES`, not the unified statement the live score actually runs. It
  would be a nice showcase to add the `UNION ALL` statement and its timing.
