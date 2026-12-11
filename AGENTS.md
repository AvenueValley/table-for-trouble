# AGENTS.md — start here

**Read `LOG.md` first.** It is the authoritative, evolving work ledger for
this project: completed work, decisions (D1–D18), concerns/open questions,
the TODO, and a "Where we are / what's next" handoff snapshot. It does not
log commits: use `git log --oneline` for history. This file is only a map
to it.

## The project

"Table for Trouble" — a cozy wedding-seating puzzle game for the
**Relate by Neo4j hackathon** (deadline Dec 11, 2026, 6pm PST). Guests with
exes/feuds/debts/crushes are seated at round tables; a social graph overlays a
spatial graph; pressing "Begin the reception" plays a drama cascade. Built on
Relate 1.5.0 running as WebAssembly in a module Web Worker. It is a **static
offline site** — no server, no network after load, no API key.

## How to orient yourself

1. **`LOG.md`** — the ledger. Start with the "Where we are / what's next"
   snapshot and the TODO near the bottom; read the milestone sections for
   *why* things are the way they are. Update it as you work (it is the handoff
   record between agents). Record *why* a change was made in a milestone
   section; do not list commit hashes, and do not make a commit whose only
   purpose is to record another commit.
2. **`DESIGN.md`** — technical spec (verified Relate WASM/Cypher facts, graph
   schema, architecture, submission requirements). Some §4/§6/§7 details are
   stale after MiniMax M4's work — see `HANDOFF_NOTES.md` §5.
3. **`GAMEPLAN.md`** — the game plan (five "bets", level progression, Relate
   showcase). **`VISUAL_REVIEW.md`** — the current art direction ("The Toy
   Reception"); supersedes `VISUAL_IDENTITY.md`'s art direction (whose *voice*
   rules still stand). **`HANDOFF_NOTES.md`** — lessons + known-incomplete
   items from the visual review, worth reading before changing the front end.
4. **`FRONTEND_HANDOFF.md`** and **`VISUAL_IDENTITY.md`** are historical
   (the brief that was answered, and the earlier "Ribbon Chart" spec).
5. Code: `src/ui/` (controller, render, queries, cascade, copy, goals,
   portraits, sound, confetti), `src/rules.ts`, `src/db/`, `src/levels.ts`
   (canonical `LEVEL_DEFS`), `public/` (style.css, index.html, fonts/),
   `spike/browser-smoke.mjs`, `tests/run.ts`.

## Build & verify (GNU Make + tsc 7 + Oxlint; NO Vite/bundler)

```
make build                         # tsc → build/ → public/app/, copies public/relate/
make dev                           # static server at http://localhost:8000
make check                         # tsc --noEmit
make lint                          # oxlint
make test                          # 360/360 headless WASM tests (tests/run.ts)
node spike/browser-smoke.mjs       # 115/115 Playwright browser tests
make stores                        # rebuild committed .rl stores (NOT byte-deterministic)
```

Keep **all** of these green after every change. Playwright (`1.56.1`, pinned
dev-only) uses a cached Chromium binary; `spike/browser-smoke.mjs` and
`spike/shots.mjs` hard-code its path and ports 8099/8098.

**Committing screenshots:** the smoke test rewrites the tracked
`spike/ui-screenshot.png` and `spike/cascade-screenshot.png`. The `commit`
tool does not pick up files changed by a command, so `git add` them first,
and confirm `git status` is empty after committing.

## Hard rules (violating these breaks the project)

- **The graph is the only game state.** The UI renders from query results;
  no parallel JS copy of guests/seating. `src/ui/controller.ts` is the single
  place that mutates state (serialized action queue + revision token +
  cancellable replay controller).
- **No bundler for the Relate glue.** `public/relate/` files are loaded by URL
  at runtime from the worker; their relative imports break if renamed/inlined.
  Plain `tsc`→ESM + `cp` for our own code.
- **Stable SVG DOM nodes.** `buildRoom()` builds once per level;
  `patchRoom()`/`patchReception()` patch attributes/classes only. NEVER
  `innerHTML` the board (destroys pointer capture, animation targets; injection
  hazard). Decor is `pointer-events:none`.
- **Static offline.** No CDN / Google Fonts / external images; fonts are
  self-hosted OFL with licenses in `public/fonts/`. Deterministic (seeded
  levels, ordered query results) — needed for the demo/screenshots.
- **Accessibility.** Redundant ribbon encoding (colour + dash/width/arrow,
  never colour alone), `prefers-reduced-motion`, `prefers-color-scheme` dark
  tokens, meaningful focus, hit targets.
- **Content rules.** No violence, no fire depiction, no alcohol, no
  defamation; fictional guests; kind humour. "Let It Burn" is the sanctioned
  comedy-mode name — a *metaphor*, never depicted. Metaphors for verbal
  conflict are fine as long as clearly metaphorical (user's rule).
- **Voice/copy.** All player-facing strings live in `src/ui/copy.ts`. Keep
  **"Seating score" (signed)** separate from **"Reception drama"
  (nonnegative)**. Satisfaction-point score: calm has a 0 floor; "Let It Burn"
  inverts the sign via `signedScore()` so it counts down from zero.
  Incident captions are built from **stored evidence only** (`incidentCaption`
  in `src/ui/cascade.ts`): never name a debtor (the pair is stored in id
  order), never guess the ally in a taking-sides incident, and never claim a
  count of tellings in the grapevine. Trait names in captions must match the
  legend (Peacemaker, Correspondent, Hothead). `tests/run.ts` quotes several
  captions verbatim; update the assertions with the copy.
- **The hint's rule mirror.** `src/ui/hint.ts` mirrors every rule in
  `SCORING_RULES` so it can rank swaps without the engine. It is safe only
  because `tests/run.ts` proves it equals the engine per level; when a rule
  changes, change its mirror in the same commit or the build fails. The hint
  ranks by Seating score only: never let its copy promise less reception
  drama, which it does not evaluate. It suggests; it never moves a guest.

## Current status

See `LOG.md`'s handoff snapshot; last verification 360 headless / 115 browser
(on a tree the user has since rebased: re-run before trusting a count).
Five levels are playable, and (since Dec 12) every generated level starts with
its seating genuinely unsettled — none begins already won. The "Awaiting seats" lobby panel was removed (board
now full width; "Guest personalities" legend lives in Planner's notes) — seat-
to-seat swap drag + tap-to-seat carry the game; there is no unseat/chip tray.
An MIT `LICENSE` and a `README.md` (prescribed template) exist. The hint
("Who should swap?") is done, and so is the demo video (`trailer/`, made as
code by the `game-trailer` skill in `.agents/skills/`). Still open: the public
repo with the `relate` topic tag, uploading the video, and planner mode (Bet 5).
Playtest and agree priorities with the user; the verified deadline is Dec 11,
6pm PST. `LOG.md` has the detailed checklist.
