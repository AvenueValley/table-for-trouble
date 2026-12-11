# Table for Trouble — work log

Tracks completed work, decisions, concerns/open questions, and the TODO list.
Evolving document; the design doc (`DESIGN.md`) is the spec, this is the ledger.

> **HANDOFF (Dec 12, latest):** the user is continuing with other agents, and
> rebases history between sessions, so trust the working tree over any hash
> quoted in conversation. Read `AGENTS.md`, then the snapshot and TODO below.
> At the last verification (the shuffle fix, after publication) `make check`,
> `make lint` and **360/360** headless checks passed; **115/115** browser on
> the tree before the rebase. The hint (bet 2), the demo video, GitHub Pages
> and the post-publication shuffle fix are done.
> Still open: the public repo with the `relate` topic tag, uploading the
> video, and planner mode. See the "Shuffled starts" milestone below for the
> most recent change, and the TODO for the debt rule that is missing and the
> masthead defect found at tablet width.
>
> **Dec 10: no more commit logging.** The commit table was removed because it
> duplicated `git log` and had drifted from it. See "Git quirks" below. Older
> notes in this file that cite `7391e85`, `9f3e7eb`, `61ddeea` or `df34b53`
> are citing dangling twins; the reachable hashes are listed there.
>
> Earlier verifications are recorded in each milestone section; the counts
> above are the latest.

## Where we are / what's next (handoff snapshot)

- **State:** a playable, browser-verified cozy wedding-seating puzzle. Relate
  1.5.0 WASM in a module worker; static offline site; vanilla TS + SVG (no
  framework/bundler); the graph is the only state; stable patched SVG DOM;
  Pointer Events drag + tap-to-seat; a 4-wave reception cascade with replay,
  why-chains, goals/stars, confetti, synthesized sound. "The Toy Reception"
  visual identity (MiniMax M4). **5 levels**, satisfaction-point score with a
  0 floor in calm and a sign-inverted countdown in "Let It Burn".
- **Canonical level list:** `LEVEL_DEFS` in `src/levels.ts`, shared by the UI
  picker (`src/main.ts`) and the `.rl` store builder (`scripts/build-store.ts`).
- **Key files:** `src/ui/` (controller, render, queries, cascade, copy, goals,
  portraits, sound, confetti), `src/rules.ts` (SCORING_RULES + unified statement
  + signedScore), `src/db/` (adapter), `public/` (style.css, index.html, fonts/),
  `spike/browser-smoke.mjs` (115 browser assertions), and
  `tests/run.ts` (360 headless assertions).
- **Masthead subtitle (Dec 10):** now “A seating-chart game about exes, feuds,
  and favours.”, chosen to be descriptive for judges. Candidates and the
  layout measurements are in `CANDIDATES.md` § Subtitle. The smoke runs
  refreshed the tracked `spike/cascade-screenshot.png` and
  `spike/ui-screenshot.png` (committed in `d8872fb`). Earlier subtitle and
  incident copy are in `513b554`.
- **Recent UI work after `513b554`:** drag completion/cancellation clears
  selection; Hothead gets a 💢-style SVG icon; gold badges get dark text;
  the selection hint says “Choose a seat”; the reception/status strip moves
  above the board with phase-appropriate focus; first-visit help is an
  illustrated native dialog with `?` reopening it and `tft-help-seen` in
  localStorage. Tests and `spike/shots.mjs` cover/accommodate these changes.
  The subtitle and incident copy plus `CANDIDATES.md` were committed in `513b554`.
- **Next, subject to the user's priorities:** playtest the current loop and
  goal thresholds, especially whether cascades are predictable; decide a
  realistic scope for planner mode (Bet 5); reserve time for submission
  (the public repo with its topic tag, and uploading the video, which is made).
  The hint (Bet 2) is done: it ranks
  by Seating score only and its copy never promises reduced reception drama,
  which it does not evaluate.
  Remaining accessibility gaps include 40-guest phone hit targets (the text
  seat picker was never built) and a textual per-guest relationship list.
  Other concerns include confetti over controls, `patchTokenMood()` being a
  no-op, and the drawer not showing the unified score statement.
- **Submission:** `README.md` now exists (prescribed template, short + complete; reviewed by Sol). MIT `LICENSE` added (Team Table for Trouble). The verified checklist
  still needs: public repo with `relate` topic, and the demo video uploaded
  somewhere accessible without login. The video is made: `trailer/`, 53.7 s,
  1080p24, with music (see the trailer milestone). Five committed `.rl` stores exist, but their
  CLI round-trip is not verified. Deadline Dec 11, 6pm PST (Dec 12 02:00 UTC).
  Earlier README deferral was to avoid rewriting it; confirm priority with the
  user before starting new submission or feature work.
- **Hard rules:** no network after load / no CDN / no external images; no
  bundler (the Relate WASM glue in `public/relate/` must stay static); never
  `innerHTML` the board (patch-only, stable DOM nodes); self-hosted OFL fonts;
  reduced motion + dark mode; "Seating score" (signed) SEPARATE from
  "Reception drama" (nonnegative); "Let It Burn" is a metaphor — no fire
  imagery. Keep tests green after every change (see the verify commands above).

## Git quirks

There is no commit table here any more (Dec 10, the user's call): it duplicated
`git log`, drifted from it, and 21 of 56 commits existed only to update it.
**Use `git log --oneline` for history.** Milestones below say *why* things
changed; they do not list hashes. Do not add commit rows to this file, and do
not make a commit whose only purpose is to record another commit.

Two things `git log` will not tell you:

- **Four commits have dangling twins.** When two sessions commit the same
  work, one copy ends up unreachable from `master`. The twins have the same
  tree and parent as the real commit and differ only by a missing
  `Assisted-by` trailer. The reachable hashes are `3e9b7a1` (lobby removal),
  `47259d9` (portrait congruence), `5572196` (README), `b72667d` (score
  calibration). Their twins `7391e85`, `9f3e7eb`, `61ddeea` and `df34b53` are
  not on `master` and will not be pushed. Older notes in this file that cite a
  twin are citing that same work.
- **Files rewritten by a command need `git add`.** The `commit` tool takes
  files changed by `edit`/`write` and files staged with `git`; it does not take
  files a command rewrote. The smoke test rewrites two tracked screenshots, so
  after `spike/browser-smoke.mjs` or `spike/shots.mjs`, `git add` them and
  confirm `git status` is empty. Rule also in `AGENTS.md`.

## Context

- **First-visit help:** an illustrated invitation explains seating, ribbons, the reception, and both drama goals. Dismissal is remembered locally; the masthead question mark reopens the invitation without changing the game.
- **Reception strip:** moved status, start/replay controls, incident and results above the game grid so the main action is visible without scrolling on desktop; status announcements remain separate and focus follows the phase controls.
- **Selection hint:** says “Choose a seat” rather than “Choose an open seat”; occupied seats can be chosen for a swap. (The lobby was removed on Dec 9, so nothing can be bumped anywhere.)
- **UI polish:** dragging clears the guest selection on drop or cancel, Hotheads use a hand-drawn SVG anger mark on the board and in the legend, and gold badges and place cards keep dark text in both themes.
- **Incident copy revised (first round):** the picks from `CANDIDATES.md` and follow-up discussion are in `src/ui/copy.ts`. The same-table wave is now “An Interested Party”; guest traits are Peacemaker, Hothead, and Correspondent. Taking-sides captions no longer guess an ally; the replay shows both trait effects when both apply and shows the Hothead aside when a hothead takes a side. No change to the graph rules or trait enums. Build, type check, lint, 95 headless and 78 browser assertions passed.
- **Incident copy revised (second round, Dec 10):** every incident message reviewed with ten candidates each, then a second round for exes and the grapevine. Seven of nine lines and two of four wave headings changed; the trait suffixes now use the legend's names. See the milestone below. Candidates: `CANDIDATES.md`, the “GLM-5.4” subsections.
- **Masthead subtitle revised:** “You seat them. They take it personally.” Keeps the player's action up front and makes the guests' reaction the joke. Updated the browser assertion and `VISUAL_REVIEW.md` §0.2. **Superseded Dec 10** by “A seating-chart game about exes, feuds, and favours.” — see the milestone below.
- **Score calibration + easy levels DONE (Dec 9):** user's top game-design priorities. Rewrote `SCORING_RULES` as **satisfaction points** (all positive; a rule fires only when a satisfiable constraint is satisfied), so **calm Seating score has a 0 floor and a perfect arrangement = max positive**. Removed the unfair `stranded` penalty (5 of 8 tutorial guests have NO friend/family — an impossible penalty) → replaced by satisfiable-only `has-company`. "Let It Burn" **inverts the sign** (`signedScore`) so the same number counts down from zero. Added **two easy levels** (Garden Party · 10 = seed 30, Small Reception · 12 = seed 36) between tutorial and mid, chosen by a difficulty search with verified reachable zero-drama arrangements. Canonical `LEVEL_DEFS` in `levels.ts` shared by UI + store builder. 92 headless + 78 browser tests green. See the calibration section below.
- **Visual review DONE (MiniMax M4, Dec 8):** the user invited an external agent (MiniMax M4) with high-level direction to revise the visuals. Result: **"The Toy Reception"** — chunky Sims/Worms/Angry-Birds-inspired game-like identity (sunburst + bunting masthead, fat outlined logo, HUD with score gem/drama meter/stars/Let-It-Burn toggle, toy tablecloths, generated character portraits, satin ribbons with ink under-strokes, +/− note cards, synthesized sound off-by-default, confetti on win). Design record: `VISUAL_REVIEW.md` (supersedes `VISUAL_IDENTITY.md` art direction; voice rules stand); lessons: `HANDOFF_NOTES.md`. **MiniMax ALSO implemented Bet 1/3/4**: unified `CALL {…} UNION ALL` live score derived from `SCORING_RULES`, traits wired into waves (incl. new WAVE3 Grapevine), proximity-based `NEAR`, goals/stars (`goals.ts`). See the review section below. `VISUAL_IDENTITY.md` art direction + `FRONTEND_HANDOFF.md` are now historical.
- **Front-end/visual review brief:** `FRONTEND_HANDOFF.md` (written Dec 8) — the brief MiniMax answered. Now historical (39 assertions → 74; exact values superseded).
- **Project:** "Table for Trouble" — a wedding-seating puzzle for the [Relate by Neo4j hackathon](https://relate.devpost.com/). Guests have exes/feuds/debts/crushes; a social graph overlays a spatial one (seats/tables); press *Start the reception* and watch a drama cascade. Planner mode (import a real guest list) is the usefulness story.
- **Game plan:** `GAMEPLAN.md` (written Dec 8). Tracks the ambitious design for the game itself — five big bets, level progression, fun/theming, Relate showcase, build order. **Submission polish (README/checklist/video) is deliberately deferred to tomorrow** at the user's request, to avoid re-writing the README as the game evolves.
- **Origin:** idea + starting design doc came from `attic/transcripts/neo4j-contest-ideas.md` (brainstorm with Claude Fable). The wedding game was the user's pick; the fallback "Talk Me Through It" (model-only co-op) is documented there but **out of scope** unless we switch.
- **Deadline:** Dec 11, 2026, 6pm PST. Work started Dec 8. Scope must be tight.
- **Team:** one implementing agent (me) for design coherence. Spike first to learn what's realistic.
- **Stack decision:** GNU Make + `tsc` 7.0.2 + Oxlint 1.97.0 (the user's tools). **No Vite.** See Decisions.

---

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| D1 | **No Vite / no bundler.** Load `@relate/relate-wasm` as static files at runtime from `public/relate/`, imported by URL from a module worker. | Relate's glue (`relate.js`) fetches `relate_bg.wasm` and imports `snippets/` **relative to itself**; the official docs say a bundler renaming/inlining these breaks it, and to load by URL with `/* @vite-ignore */`. A bundler is not needed and adds risk. This fits the user's Make+tsc toolchain exactly. |
| D2 | **Engine runs in a dedicated module Web Worker**, not the page thread. | Keeps long statements off the UI thread; OPFS (`opfs://`) persistence is **worker-only**; a worker can be `terminate()`-ed to bound a runaway statement (WASM has no statement timeout). |
| D3 | **Browser store = `:memory:` seeded from a script**, plus optional `opfs://` for reload-persistence. The *committed* store judges can open is a `.rl` file built by a **Node-side script** using `@relate/relate`. | WASM build **cannot** open `.rl`/directory stores or a URL — only `:memory:` and `opfs://`. Two seeding paths, one shared schema + seed source. |
| D4 | **All DB access goes through one `db/` adapter**; the UI never holds a parallel copy of guests/seating. | Rubric: "Relate and connected context" is 30 pts; the graph must be the mechanic/state, not just a save format. |
| D5 | **Every cascade wave is authored as ONE Cypher statement** (atomic). `BEGIN` is a syntax error; each `execute()` commits on its own; only one statement's writes are atomic. `executeScript` is NOT a transaction. | Verified in spike. |
| D6 | **Deterministic, generator-supplied string IDs** (`g1`, `t2`, `s5`, `i0`…). Do not rely on `uuid()`/`randomUUID()`. | Determinism (rubric + reproducible tests/video). Note: `uuid()` actually *works* on WASM 1.5.0 in Node (the docs' panic warning is stale) — but we still supply our own ids so results are stable. |
| D7 | **Cypher 25 / openCypher as the dialect.** Verified features available on WASM: quantified path patterns `((a)-[:R]->(b)){1,3}`, variable-length `*0..3`, `OPTIONAL MATCH … DELETE`, undirected matching, `COUNT {}`, `LET`/`CASE`, label expressions. | Confirmed by running the design doc's queries in the spike. |
| D8 | TypeScript **NodeNext** with `.js` import specifiers, `verbatimModuleSyntax`. `tsc` 7 emits `.js` ES modules to `build/`; Node runs those compiled files for tests/scripts, and the browser loads them as static ES modules. One build, both runtimes. | Verified: `tsc 7` (native compiler) emits `.js` with relative `.js` specifiers; Node 24 runs `.ts` directly but does NOT remap `.js`→`.ts`, so we run the compiled `.js`. No bundler needed. |
| D9 | **No Vite** (answer to the user's question). Would Vite help productivity? **No — it would hurt here.** | (1) Relate's glue must be loaded at runtime as static files from `public/relate/` precisely so a bundler doesn't rename/inline its relative `snippets/` + `.wasm` imports; the official docs use `/* @vite-ignore */` to *defeat* Vite. (2) Vite isn't installed; the user's Make+tsc7+Oxlint stack is already present and compiles cleanly. (3) `tsc`+`cp` produces browser-loadable ES modules with no config. A bundler adds a failure mode and nothing we need. |
| D10 | Browser smoke test via **CDP** (`spike/browser-smoke.mjs`), not `--dump-dom`. | `--dump-dom` snapshots before the async worker/WASM init resolves; driving real headless Chromium over the DevTools Protocol with wall-clock polling gives a reliable result. The snap `/snap/bin/chromium` is broken (snap-confine cap_dac_override; bundled chrome needs newer glibc); used the **cached Playwright `headless_shell` binary directly**. |
| D11 | **Playwright is NOT installed as a package.** Only its cached *browser binaries* exist (`~/.cache/ms-playwright/chromium_headless_shell-1169`, `chromium-1169`, etc.). Both the `headless_shell` (Chromium 136) and the full `chrome` binary work when run directly. My smoke test uses `headless_shell` + raw CDP (Node 24 global `fetch`/`WebSocket`), zero npm deps. | Answer to the user's question: Playwright *the library* isn't there; its downloaded browsers are, and that's enough. Consider installing `playwright` properly later if we want robust `waitForSelector`, screenshots for the video, or OPFS/trap testing — but the no-dep CDP driver works now and keeps the toolchain minimal. |
| D12 | **Do NOT adopt Stagehand** (browserbase/stagehand) for this project; keep the zero-dep CDP smoke test. Re revisit only if we later want LLM-driven browser agents for the dev workflow. | Stagehand v4 is an *AI browser-automation SDK*: its value is `act()`/`observe()`/`extract()` driven by an LLM (needs a model key, or a Browserbase key/model gateway), plus self-healing natural-language selectors. Our need is a **deterministic regression smoke test** with NO keys, NO network, NO nondeterminism — the raw CDP driver is smaller, deterministic, has zero deps, and already passes. Adopting Stagehand would also add ~3.3 MB + zod/OpenTelemetry/Browserbase deps and an AI-assisted-development disclosure to a project that deliberately needs no LLM. Its `browse` CLI (local, no key) is a nice *interactive* agent tool but not a test harness, and a global install is out of scope. Net: wrong tool for the job. (It's genuinely excellent for "agents that use the web" — just not for asserting our WASM worker renders correctly.) |
| D13 | **Front-end stack for the seating UI: vanilla TS + SVG with PERSISTENT nodes and targeted DOM updates** (build room/seat/string elements ONCE per level, patch only attributes/classes), **Pointer Events** for drag, **no new runtime deps, no bundler, no framework**. | Chosen after consulting Sol + Kimi (see "Front-end stack decision" below). Both independently agreed the `innerHTML` full-re-render strawman is wrong AND that a bundler/framework is over-scoped for ~3 days. Sol's winning argument: the board geometry is fixed per level, so persistent nodes + targeted patches give stable DOM identity (needed for cascade animation) *by construction*, with zero vendoring/import-map/type risk — and a hand-rolled renderer for this app is small because only occupancy/score/highlights change. Kimi's counter (Preact+htm kills state→view bugs across the WHOLE app incl. planner/forms) is real and recorded as the main risk; revisit if targeted patching grows unwieldy. |
| D14 | **Drag = Pointer Events, NOT HTML5 DnD and NOT a DnD library.** Add a **select-guest → click-seat** path FIRST (usable + accessible + testable), then drag polish. | Hammer.js (2010s touch lib) is obsolete; Pointer Events + `setPointerCapture` + `touch-action: none` replaced that whole category. Radial SVG seats need geometric hit-testing, which list-oriented DnD libs (dnd-kit/SortableJS) don't provide. Both consultants agreed. |
| D15 | Install **Playwright (pinned) as a dev-only dep** when building/testing the UI. | The no-dep CDP smoke driver is enough for engine startup but not for the full game (real drag, touch, pointercancel, resize, replay lifecycle). Both consultants recommended this; Kimi named `@playwright/test@1.56.1`. Use the version/browser pair we actually install, not an arbitrary cached Chromium. Dev-only; does not affect the shipped static site. |
| D16 | **Visual identity + voice: "The Ribbon Chart"** — see `VISUAL_IDENTITY.md` (Sol + Kimi consult). | Both consultants independently rejected the corkboard/red-string detective motif (reads true-crime, fights the kind tone + no-violence rule). Signature: a linen seating chart where the GRAPH is the wedding object — place cards + wax seals, linen/charger tables, relationships as embroidered ribbons; evergreen/gold/mulberry palette; "The Place Card Post" results newspaper. Full microcopy/terminology from Sol. Full visual identity per the user. |
| D17 | **Player-facing language: keep "Seating score" (signed, live) SEPARATE from "Reception drama" (nonnegative, judged vs goal).** Comedy mode named **"Let It Burn"** (default "Happily Ever After"). | Both consultants insisted on the score/drama separation (KEPT). They advised renaming the comedy mode as fire-adjacent, but the USER OVERRULED: "let it burn" is punchier and fine as a metaphor if no actual violence/fire is shown. Standing voice rule (user): metaphors for verbal conflict are fine as long as clearly metaphorical; the contest rule bars violent CONTENT, not figurative speech. We still drop the generic "Sparks fly"/"Live sparks"/"It spreads" panel/wave labels and show NO flame/fire imagery. Exact strings in VISUAL_IDENTITY.md. |
| D18 | **Judges' material: bias demo-link + screenshots FIRST, short video only if reliable.** | Both consultants independently: Relate's query inspection is the differentiator and judges can verify a demo themselves; don't edit a video that hides a bad first run. User undecided — option left open. |

## Front-end stack decision (consulted Sol + Kimi, Dec 8)

The user asked to (1) enumerate choices, (2) have both Sol and Kimi critique my preference and propose their own, and (3) decide a stack that is usable / fun / not buggy. Hammer.js was their last DnD experience — obsolete; Pointer Events superseded it.

**Choice space:** (1) vanilla TS+SVG+Pointer Events, persistent nodes; (2) no-build reactive (vendored Preact+htm or lit-html via import map); (3) app-only esbuild + framework (Preact/TSX, Svelte, Solid), Relate glue external; (4) a DnD library (rejected — radial SVG needs custom hit-testing).

**My initial lean** was #2 (Preact+htm vendored). **Both consultants corrected the framing:** the `innerHTML` full-rerender I critiqued is a strawman — vanilla can preserve DOM nodes with targeted updates — and my "no bundler" bias overreaches (D1 applies only to the Relate GLUE; an app-only bundle is compatible, just not worth the scope now). They disagreed on the winner:
- **Sol → vanilla** (persistent nodes + targeted patches). Board geometry is fixed per level; only occupancy/score/highlights change. Zero dep/import-map/type risk; stable DOM identity by construction; shortest path in 3 days.
- **Kimi → Preact+htm** (pinned 10.27.2 / 3.1.1, vendored `dist/*.module.js` + LICENSE via import map). Declarative rendering kills state→view bugs across the whole app (lobby, score, level selector, planner forms, incident log, replay controls), not just the room.

**Decision: Sol's vanilla** (D13). Reasons: the app's mutable surface is genuinely small once the room is built once; targeted patching is the smallest renderer that preserves node identity for the cascade; zero vendoring keeps the one-command, zero-network, deterministic story pristine (a rubric point); and it's the lowest-risk path with ~3 days left. Kimi's warning is the accepted trade-off — if patching the lobby/planner/replay panels grows into a hand-rolled framework, switch to Preact+htm (the vendoring path is verified: both `dist/*.module.js` + LICENSE files exist; `htm/preact/standalone.module.js` even bundles both into ONE file).

**Convergent advice from BOTH (adopt regardless):**
- Build room/seats/relationship-strings ONCE per level; patch only attributes/classes. Never `innerHTML` the whole board (destroys pointer capture + animation targets; also an injection hazard — `main.ts` currently interpolates rule captions into innerHTML; treat planner CSV names/bios as untrusted).
- **Serialize mutating actions** + a revision token so stale/out-of-order query results can't overwrite newer state; disable conflicting actions during a write; reject on `Envelope.error`. BIGGEST bug risk (both named it first).
- **`MOVE_GUEST` does NOT enforce one guest per seat** — dropping onto an occupied seat can leave two guests in one seat. Either reject occupied drops initially, or author a **single-statement atomic swap**.
- One **cancellable replay controller** (AbortController/generation token), cancel timers/animations on skip/restart/level change; numeric incident `seq` + `ORDER BY wave, seq` (lexical `i10` sorts before `i2`); preserve evidence (role on INVOLVES, relationship kind on incident) in the graph rather than guessing in the renderer.
- All `NEAR` tables in `roundTableLayout()` makes wave-2 "spillover to a neighbouring table" meaningless — either ship a crisp wave 0→1 first, or fix the topology.
- Incident highlights via CSS classes (persistent) + WAAPI/CSS one-shot pulses, triggered only when the active incident CHANGES; honor `prefers-reduced-motion`; don't rely on color alone.
- Build order: **select-to-seat + live score → ONE convincing tutorial cascade with "Why?" → drag polish + 3 levels**, reserving README/video time. Add hints/auto-seat only if time.
- Headless WASM tests for seating invariants (one guest/seat, one seat/guest, no-op, swap, deterministic incident order, why-chains, duplicate-start); real Chromium/Playwright for drag/touch/pointercancel/resize/replay lifecycle + asserting a marked DOM node is the SAME object after score updates and replay steps.

---

## Completed work

### Spike (research, verified against the live engine — `spike/`)
Installed `@relate/relate-wasm@1.5.0` and `@relate/relate@1.5.0` (Node client). Read the official docs: WASM API, browser get-started, embed guide, Cypher overview, limitations. Ran `spike/wasm-spike.mjs` and `spike/probe.mjs` against the real WASM engine in Node.

Verified working on WASM 1.5.0:
- One `CREATE` with many patterns (seed) → 14 nodes / 26 rels.
- Undirected `NEXT_TO` + `FEUDS_WITH` adjacency match (the core "feud adjacent" rule).
- `OPTIONAL MATCH … DELETE old` + `CREATE` guest move (fixes Fable's flagged unseated-guest bug).
- Jealousy triangle query; same-table friendship query.
- Incident chain created in **one statement**; `MATCH p = (root)-[:TRIGGERED*0..3]->(i)` "why" chain returns `["i0","i1","i2"]`.
- Quantified path pattern `((a)-[:TRIGGERED]->(b)){1,3}` → reaches i1, i2.
- `COUNT { … }` subquery + `LET` + `CASE` in one statement.
- `CALL dbms.components()` → engine version `1.5.0`.

Corrections to Fable's assumptions found in the spike:
- **Q1 answered:** WASM opens only `:memory:` / `opfs://`; cannot open a committed `.rl` store or a URL.
- **Q2 answered:** all the doc's Cypher forms run as written.
- **Q3 answered:** no transaction API; `BEGIN` is a syntax error (`syntax error: parse error: unexpected token "BEGIN"`); atomicity is per-statement only.
- **Bug that would have broken the cascade:** `CREATE (i:Incident …), (i)-[:INVOLVES]->(:Guest {id:'g1'})` creates a **brand-new Guest** (property map in CREATE never matches an existing node) → duplicate `g1`. Wave-writing must `MATCH` existing nodes first, then `CREATE` only new nodes/relationships. Fix verified.
- `uuid()`/`randomUUID()` **do not panic** on 1.5.0 in Node (docs stale); still avoided per D6.
- `@types/node` + TS7 native compiler + Oxlint all installed and working.

### Config
- `package.json` — scripts delegate to `make`; deps `@relate/relate-wasm`, dev `@relate/relate`, `typescript`, `oxlint`, `@types/node`.
- `tsconfig.json` — NodeNext, ES2022, strict, `verbatimModuleSyntax`, includes `src/`, `scripts/`, `tests/`.
- `Makefile` — `build` (tsc + copy static engine files to `public/relate/` + copy compiled app to `public/app/`), `dev` (static server), `test`, `lint`, `check`, `clean`, `stores`. `spike/` excluded from lint (throwaway research).
- `scripts/serve.js` — tiny static server with correct `application/wasm` MIME and optional `SERVE_LOG=1` request logging.

### Foundation (built this session)
- `DESIGN.md` — tracked, evolving spec from Fable's v0, rewritten with ALL spike corrections (§3 "Verified facts", §6 verified queries, §7 no-bundler architecture, re-cut §11 schedule).
- `src/schema.ts` — authoritative typed schema + `Wedding` seed shape + `roundTableLayout()` + `Envelope` types.
- `src/db/seed.ts` — `seedStatements()` (one group per statement, avoids the cross-join trap), `VERIFY_SEED`, `MOVE_GUEST`.
- `src/rules.ts` — 9 named, weighted `SCORING_RULES` + captions + `WHY_CHAIN`. All execute cleanly against the real engine.
- `src/db/` — the adapter: `engine.ts` (interface), `node.ts` (Node/@relate/relate backend, builds `.rl`), `worker.ts` (WASM worker, loads glue by URL), `backend.ts` (page-side promise transport), `apply.ts` (shared seed+verify).
- `src/levels.ts` — tutorial (8 guests, hand-planted feud/ex/partner/crush traps). `src/gen.ts` — deterministic seeded generator.
- `scripts/build-store.ts` — builds committed `.rl` stores (`stores/tutorial.rl`, `mid.rl`, `showpiece.rl`) judges can open. **Verified**: produced 3 files, correct node counts.
- `public/index.html` + `style.css` + `src/main.ts` — minimal browser page: engine in worker, seed, all rules scored, SVG room, query drawer.
- `tests/run.ts` — 33 headless tests against the REAL WASM engine. **`make test`: 33 passed, 0 failed.** `make lint`: 0 warnings, 0 errors. `make check`: clean.

### Browser smoke test (DONE — the big unknown is closed)
Drove real headless Chromium (Playwright's `headless_shell`, Chromium 136) via CDP in `spike/browser-smoke.mjs` (no external deps; Node 24 global fetch+WebSocket). Result:
- status: `Relate is running in a worker. Seeded: Guest: 8, Seat: 8, Table: 2.`
- score: `Total: -27` with all 9 rule captions; SVG room rendered; 9 query drawers; **zero browser console errors / exceptions**.
- Confirmed the worker + static-file + `init({module_or_path})` + `new RelateDb()` path works for `:memory:`.
- Note: the snap `/snap/bin/chromium` is broken (snap-confine cap_dac_override, and bundled chrome needs newer glibc); used the Playwright headless shell directly instead. `--dump-dom` snapshots before async worker init resolves — CDP with real wall-clock polling is the reliable method.

### Verification status
- `make build`, `make test` (49/49), `make lint`, `make check`, `node build/scripts/build-store.js`, browser smoke test (15/15) — all green.

### Seating UI milestone (built this session, D13/D14/D15)
Playable, browser-verified seating UI on the chosen vanilla stack. Files:
- `src/ui/queries.ts` — every Cypher the UI runs. `TABLES`/`SEATS` (distinct geometry), `SEATED_GUESTS`/`LOBBY_GUESTS`/`ALL_GUESTS`, `SOCIAL_EDGES`, `SCORE_ROWS` (one adjacency read), `NEAR_EDGES`, `MOVE_OR_SWAP` (single atomic statement), `UNSEAT`.
- `src/ui/controller.ts` — `GameController`: ONE serialized action queue, a revision token discarding stale/out-of-order query results, `Envelope.error` rejection, level load via `engine.reset(seed)` (no double-seed), tap-to-seat/drag commands, ephemeral UI state (selected guest, hovered seat) kept out of the game model.
- `src/ui/render.ts` — `buildRoom()` builds SVG nodes ONCE per level (tables, seats, near-links, dedicated string layer, token layer); `patchRoom()` only patches attributes/classes. `nearestSeat()` geometric hit-testing via `getScreenCTM` (scale-safe). Stable DOM identity is the point.
- `src/main.ts` — full interaction: tap/click guest → click seat, Pointer Events drag (threshold → `setPointerCapture` on body → ghost in `#drag-layer` outside the rendered tree), right-click to unseat, keyboard (Enter/Space/Esc), level picker (tutorial/mid/showpiece), live sparks + score, query drawer.
- `public/index.html` + `style.css` — three-panel layout, relationship-string colors/arrows, reduced-motion support.
- `src/rules.ts` — `scoreFromRows()` pure function (testable), `sparkLabel()` human captions.
- `src/db/`: added `reset()` to the `Engine` interface, `WasmEngine` (a worker `reset` message that wipes + re-seeds in one round-trip), and `NodeEngine` (DETACH DELETE + re-seed).
- `tests/run.ts` — expanded to 49 tests incl. seating invariants (one guest/seat, one seat/guest, same-seat no-op, swap exchange, deterministic score).
- `spike/browser-smoke.mjs` — rewritten on **Playwright** (`playwright@1.56.1` pinned dev dep): 15 real-browser assertions (engine in worker, room render, stable DOM node identity across re-render, tap-to-seat swap, unseat, drag, level switch, zero console errors) + a screenshot (`spike/ui-screenshot.png`).
- Verified in `spike/probe-swap.mjs` / `probe-noop*.mjs` against the real engine: `MOVE_OR_SWAP` handles lobby→empty, seated→empty, seated↔seated swap, lobby→occupied (bump), and `type(r)` for string kinds.

**Bugs found and fixed during this milestone (all predicted by the consultants):**
1. **Same-seat drop created TWO `SITS_IN` edges** (self-match) — verified in `probe-noop.mjs`. Fixed IN THE QUERY (`OPTIONAL MATCH (g)-[existing:SITS_IN]->(s)` + `DELETE existing`) AND guarded in the controller. `probe-noop2.mjs` confirms a true no-op.
2. **Double-seeding**: the worker init AND `controller.load()` both seeded tutorial → 16 guests/4 duplicate tables. Removed the init seed; `controller.load()` is the single seeder.
3. **Room built once with empty geometry**: first render happens before seeding finishes; an id-only rebuild check left the empty room forever. Rebuild on a geometry signature (`level:tables:seats`).
4. **Level switch accumulated two weddings**: added `engine.reset(seed)`.
5. **`ROOM_LAYOUT` returned one row per seat** → duplicate tables / broken viewBox. Split into distinct `TABLES` + `SEATS` queries.
6. **Pointer capture on every `pointerdown` retargeted the following `click` to `<body>`**, breaking tap-to-seat. Capture only after the drag activation threshold.
7. **Seated tokens intercepted seat clicks**: tagged each token with its `data-seat-id` so `seatFromEvent` resolves via the token too (enables swap).
8. `/favicon.ico` 404 → inline data-URI favicon.
9. Room title stale after level switch → derived from `view.level` each render.
10. Raw `CRUSH_ON` captions → `sparkLabel()` human text.

**Known simplifications (not bugs):** `SCORE_ROWS` scores ADJACENT pairs only — the full rule set (split-couple, jealousy, stranded) is not yet in the live score; non-adjacency social edges show as weight-0 sparks. `roundTableLayout()` still makes every table `NEAR` every other (wave-2 spillover is not a meaningful spatial reveal for large levels yet).

### Reception cascade milestone (built this session — the game's payoff)
Browser-verified, end to end. Files:
- `src/ui/cascade.ts` — all cascade Cypher + types. `WAVE0` (negative adjacency → spark `Incident`s), `WAVE1` (taking sides), `WAVE2` (spillover to a `NEAR` table), `NORMALIZE_SEQ` (numeric per-wave seq), `CLEAR_CASCADE` (re-runnable), `TIMELINE` (ordered, with involved guests), `WHY_CHAIN` (variable-length `TRIGGERED` from a wave-0 root), `WAVE_LABELS`, `incidentCaption()` (evidence-driven captions). **Every wave is ONE atomic statement**, MATCH-first (no duplicate nodes), and stores evidence in the graph: `kind`, `a`/`b`, `tbl`, `severity`, `wave`, `seq`, `cause`, and `role` on `INVOLVES` edges + `TRIGGERED` causal links.
- `src/ui/controller.ts` — `ReceptionView`/`Phase`; `startReception()` (enqueued, phase-guarded against double-start, runs waves in order), `loadTimeline()`, `setCursor`/`step`/`play`/`pause`/`skipToResults`/`showWhy`/`clearWhy`/`backToSeating`, a **single cancellable replay controller** (`playbackGeneration` token + one timer). Seating is frozen during reception. All playback state is ephemeral UI state; incidents/causes stay in the graph.
- `src/ui/render.ts` — `patchReception()` toggles spotlight classes on the STABLE SVG nodes (never rebuilds): dim unrelated tables/strings, ring involved guests, light the responsible string, highlight the active table. Table circles tagged `data-table-id`.
- `src/main.ts` — reception panel render (`renderReception`): beat card (wave label + caption + count), Play/Pause/Next/Skip/Why/Back controls, why-chain panel, "morning after" results (incidents, total drama, per-wave counts, seating score), `seatingLocked()` guard.
- `public/index.html` + `style.css` — reception panel markup + spotlight/controls/why/results CSS + reduced-motion.
- `tests/run.ts` — 14 new headless tests: waves error-free, 3-wave timeline, `wave,seq` ordering, numeric seq, evidence stored, wave-0 has 2 instigators, INVOLVES roles, why-chain root→spillover, captions, **determinism** (identical re-run), CLEAR_CASCADE, no duplicate guests. **63/63 total.**
- `spike/probe-cascade.mjs` / `probe-cascade2.mjs` — real-engine validation (tutorial: 2 sparks → 2 joins → 1 spillover; seq normalization; why-chain `["i0_…","i1_…","i2_…"]`; full timeline).
- `spike/browser-smoke.mjs` — **31/31** real-Chromium assertions incl. cascade: first beat, controls, spotlight, involved-guest highlight, **stable DOM node across beats**, Next advances, double-start protection, Why-chain, Play advances / Pause stops stale timer, results stats, back-to-seating clears everything. Screenshots `spike/cascade-screenshot.png` (active beat) + `spike/ui-screenshot.png`.

**Bugs found and fixed during this milestone:** (1) wave-1 Cypher had a broken apostrophe string (`'''s`) — replaced with neutral text; (2) TypeScript control-flow narrowing rejected an impossible `phase !== 'results'` check in `play()` — restructured with an explicit `Phase` read. The consultants' predicted risks (double-start, stale playback timer, unstable animation targets, guessing evidence in the renderer) were all designed against and tested.

### Visual identity milestone (built this session — "The Ribbon Chart")
Implemented `VISUAL_IDENTITY.md` (Sol + Kimi spec). Full wedding identity, no network:
- `src/ui/copy.ts` — ALL player-facing strings centralized (voice: wedding planner / society columnist). 7 ribbon labels, 3 traits (The Dove / The Grapevine / The Tempest), 3 waves (The First Icy Toast / The Tables Take Sides / By Dessert, Everyone Knows), results ("The Place Card Post"), controls, status/error states, goal modes ("Happily Ever After" / "Let It Burn"), and the score/drama distinction. **"Seating score" (signed) kept SEPARATE from "Reception drama" (nonnegative)** everywhere.
- `public/fonts/` — self-hosted **Source Serif 4**, subsetted to Latin + converted to WOFF2 with fonttools, family RENAMED to "TFT Serif" (OFL Reserved Font Name "Source" compliance), with `OFL.txt` committed. 3 files (~90KB), `@font-face` in CSS, `font-display:swap`, fallback stacks so it degrades to Georgia on a judge's machine. Verified `document.fonts.check` in a real browser. `serve.js` got the `.woff2` MIME.
- `public/style.css` — full rewrite: evergreen/gold/mulberry palette + complete dark tokens, CSS-only linen texture, gold-foil masthead (`background-clip:text` + `@supports`), monogram crest, charger-plate seats, folded place-card tokens with wax seals, redundant ribbon encoding (color + dash/width/marker/arrow) for colorblind + spotlight, cascade spotlight (Kimi contrast + Sol 7px halo), newspaper results, `data-goal` mode shift, 3 reduced-motion-gated micro-interactions, responsive 3-column grid with room dominant, full-width "Behind the chart" drawer below the reception.
- `src/ui/render.ts` — buildRoom now draws linen tables (pattern + dashed hem + sprig + "TABLE ONE" cartouche), charger seats (outer/inner rim + "+"), folded place-card tokens with wax seal + trait badge seals + explicit transparent hit rect, and ribbon halos. All decor in shared `<defs>` / child nodes, `pointer-events:none` on decorative bits, nested `.token-art` for the selected-lift transform (Kimi's catch). STABLE DOM nodes preserved — verified by the "seat node survives re-render / cascade beats" browser tests.
- `src/ui/cascade.ts` — `incidentCaption` now in-voice gossip-columnist templates keyed by evidence (never invents allies/traits), `tableLabel` humanizes "t1"→"Table 1". `WAVE_LABELS` re-exported from copy.ts.
- `public/index.html` — masthead + crest + new headings, wax-seal favicon (inline SVG), ribbon key + guest personality legends, full-width query drawer.
- `src/main.ts` — `applyStaticCopy()` + `buildLegends()` (SVG samples for all 7 ribbons + 3 trait seals), all render strings from copy.ts, results as a newspaper masthead, mechanical facts on a separate line, `data-goal` attribute set at boot.
- Tests: headless suite still 63/63; `spike/browser-smoke.mjs` now **39/39** (8 new visual assertions: masthead title/subtitle/crest, 7-ribbon key, 3-trait legend, trait seals render on tokens, self-hosted font loads, linen pattern defined). Dark mode verified (computed bg `#121A17`, panel `#222B27`). Screenshots `spike/ui-screenshot.png` + `spike/cascade-screenshot.png` show the full identity.

**Bugs fixed during this milestone:** (1) `.token-art { pointer-events:none }` made the whole guest token click-through to the seat circle — removed it (only specific decor is inert) and added an explicit transparent `.token-hit` rect on the outer group; (2) browser smoke test's status/score assertions updated for the new copy; (3) duplicate `const title` in the smoke test; (4) caption said "At t1" instead of "At Table 1".

**Deferred (honesty gates, both consultants):** results WIN/LOSE headlines need a goal/par (Bet 4); trait MECHANIC descriptions stay hidden until traits are wired into waves (Bet 4); the "Let It Burn" toggle UI is Bet 4 (the CSS `data-goal` shift is ready); stars/goals need tested thresholds. No invented thresholds or unimplemented mechanic promises shown. The technical "Powered by Relate" line moved into the query drawer intro (Kimi).
*(All four deferred items were subsequently delivered by MiniMax M4 — see the review section below.)*

---

### Visual review — independent verification (regular agent, Dec 8)

Reviewed MiniMax M4's 6 commits (`3742d45` `f48a6ab` `7e6ebe1` `122c7f4` `690bce1` `babeb4f`) myself, not just the handoff note.

**Verified independently (all green):** forced clean `tsc` recompile (no drift between sources and committed `public/app/`), `make check`, `make lint` (23 files), `make test` **82/82**, `node spike/browser-smoke.mjs` **74/74** with zero console/page errors. Reviewed all 7 screenshots: `ui-screenshot.png` (16-guest), `cascade-screenshot.png`/`shot-beat.png` (spotlight), `shot-results.png` (confetti + verdict + stars), `shot-showpiece.png` (40 guests), `shot-dark.png`, `shot-narrow.png` (420px). The 40-guest ribbon-soup risk is mitigated by ink under-strokes + dash patterns + a "Selected only" toggle; dark mode is fully re-tokenized; the narrow layout stacks cleanly.

**Code quality spot-checks:** (1) `unifiedScoreStatement()` derives the `UNION ALL` from `SCORING_RULES` — single source of truth, no duplicated patterns. (2) `goals.ts` documents its untested assumptions. (3) `src/ui/sound.ts` is Web Audio synthesis, off by default (`stored === 'on'`), no files/network. (4) `confetti.ts` pointer-inert, reduced-motion still scatter, seeded pieces. (5) `portraits.ts` seeded by name via fnv1a+mulberry32 — deterministic; its `innerHTML` is on a portrait `<svg>` child, NOT the board (safe). (6) New engine-level tests cover every gameplay change (Tempest/Dove evidence, WAVE3, proximity NEAR, goals/stars, unified score). (7) No external URLs/fetch in new UI code.

**Assessment: the redesign succeeds.** The core complaint ("serious / like a real wedding planner") is resolved — it now reads unmistakably as a cozy game, and the wedding theme is retained (bunting, tablecloths, place cards, ribbons, Place Card Post). MiniMax went beyond the brief by implementing Bet 1/3/4 with real engine tests; those are sound. The design record (`VISUAL_REVIEW.md`) is unusually rigorous: real reference screenshots analyzed, ≥5 critiqued/rated variants per element, concrete numbers.

**Open concerns (from `HANDOFF_NOTES.md`, spot-confirmed — none blocking):**
1. **Trait mechanic copy — resolved in the incident copy pass.** The legend now describes the neighbouring-chair effect, two-table reach, and Hothead joining bonus.
2. **40 guests at 420px** is below the 24px hit target (17px seats / 16px portraits). The text seat picker fallback was never built. Main accessibility gap.
3. **Confetti overlaps the reception controls** in `shot-results.png` (pointer-inert, so cosmetic only).
4. **`patchTokenMood()` is a no-op** (its CSS classes were removed); per-guest relationship text (`RELATIONSHIPS[kind].describe()`) is never shown — the accessibility "text list" from the spec is still missing.
5. **`make stores` is not byte-deterministic** — I confirmed: two rebuilds produced different checksums. Committed `.rl` files are valid; don't treat store diffs as regressions.
6. Sound has never been heard by a human; confetti frame timing is wall-clock (fine for play, capture a still for the video). Three new OFL fonts are committed with licences; the old `tft-serif-*` files are still shipped + smoke-tested but only used as fallback.
7. **Docs now stale:** `LOG.md` TODO (partially updated since; its commit table was removed on Dec 10), `DESIGN.md` §4/§6/§7, `FRONTEND_HANDOFF.md` (historical), `VISUAL_IDENTITY.md` art direction (superseded), `GAMEPLAN.md` (pointer added by MiniMax). Query drawer still lists individual rule statements, not the unified `UNION ALL` statement actually run — a nice showcase to add.

---

### Score calibration + easy levels milestone (Dec 9)

**User's diagnosis (confirmed with spike/probe-score-calibration.mjs):** perfect arrangements still scored a small negative number because `stranded` subtracted −2 for every guest with no friend/family at their table — but **5 of the 8 tutorial guests have NO friend/family edge at all**, so that penalty was impossible to avoid. Confirmed answer: a rule should only fire (and only subtract/award) when its constraint is *satisfiable*.

**Implemented (user chose all three recommended options):**
- `src/rules.ts` — reframed `SCORING_RULES` as **satisfaction points**: 7 rules, all positive (friends/family/partners together, satisfiable-only `has-company`, feud/ex kept apart, friendly neighbours). Each fires on a SATISFIABLE + SATISFIED constraint. 0 = nothing satisfied (never negative in calm), perfect = max. `UNION_RETURN` + `unifiedScoreStatement` + `scoreFromRuleRows` updated accordingly; **new `signedScore(breakdown, mode)`** inverts total + lines for burn. Removed the dead `SAME_TABLE` template.
- `src/main.ts` — `renderScore` applies `signedScore(view.score, view.goal.mode)`; display weights for sparks/chips flip in burn, but **mood/sound still follow the underlying satisfaction** (a good pairing still clinks in burn mode).
- `src/levels.ts` — **canonical `LEVEL_DEFS`** (5 levels) shared by the UI picker and `.rl` store builder (no more drift). Two easy levels added: `easy-1` "The Garden Party · 10" (seed 30, 3×4, edgeDensity 1.0) and `easy-2` "The Small Reception · 12" (seed 36). Chosen by `spike/find-easy-levels.mjs` (few conflict edges, mostly satisfiable positive constraints) and `spike/probe-easy-clean.mjs` (both have a verified reachable zero-drama arrangement).
- `src/main.ts` + `scripts/build-store.ts` now consume `LEVEL_DEFS`. `levelById` falls back to the tutorial for unknown ids.
- Rebuilt committed `.rl` stores for all 5 levels (two new files `easy-1.rl`, `easy-2.rl`). Note `make stores` remains non-byte-deterministic (handoff note §4) — existing stores show spurious diffs, not regressions.

**Tests:** 92 headless (up from 82) — 18 new calibration/level assertions: all rules positive, no `stranded`, `has-company` satisfiable-only, calm total ≥0, burn sign-inverts total + every line, no company penalty for friendless guests, both easy levels gentle + in the canonical list. 78 browser (up from 74) — new: 5 levels, two easy levels between tutorial and mid, calm zero floor, Let It Burn counts down from zero; updated the non-adjacency-notes assertion for the new positive copy. All green: tsc/check, oxlint, 92/92, 78/78, zero console errors.

**Still open (from the review's concerns):** 40 guests @420px hit targets, confetti over controls, `patchTokenMood` no-op, per-guest relationship text, query drawer not showing the unified statement, docs stale. **Next:** Bet 2 (Cypher hint), Bet 5 (planner mode), then submission polish (deferred to tomorrow, now Dec 9 — worth starting).

### Planner's notes: unmet connections (Dec 9)

**User's request:** "Planner's notes" showed only the wins (green). It should also show **every connection the player hasn't optimised, in red.**

**Implemented:** every rule gained an `openStatement` + `openCaption` — the *unmet half* of the same constraint. `statement` and `openStatement` **partition the rule's satisfiable set** (asserted per rule on four levels), so the panel is one ledger: red/orange notes first (actionable, and the only ones a busy chart can't fit), then the settled ones. `openNotesStatement()` unions the open halves as one `CALL {…} UNION ALL` statement; `clauseProjection()` derives each subquery's columns from the clause's own RETURN, so there is no parallel column map to drift. The open half **never enters the score** (tests assert `open = false` on every scored row).

- `src/rules.ts` — `Rule.openStatement` / `Rule.openCaption`; shared `SAME_TABLE` / `SEATED` / `HAS_SOMEONE` / `SITS_ALONE` / `SITS_WITH` fragments; `openCaption()`; `openNotesStatement()`; `unionPart()` + `clauseProjection()`.
- `src/ui/queries.ts` — `OPEN_NOTES`.
- `src/ui/controller.ts` — `ViewSnapshot.openNotes`, fetched in `refresh()` alongside `SCORE_UNION` (2 statements, 11–20 ms total on all levels).
- `src/main.ts` — open notes render first, class `spark open`, with the rule's weight as their worth.
- `public/style.css` — `.spark.open`: dashed border + `--drama-soft` (never colour alone).

**Sign choice:** a note's badge is what settling it is worth, shown in the same display sign the settled notes use — positive in calm, negative in Let It Burn (which counts down from zero). That keeps the two halves of a rule directly comparable at a glance.

**Tests:** 166 headless (+20: every rule declares an open half; per rule, met ∩ open = ∅ and met ∪ open = the rule's universe; open rows tagged; score unaffected), 104 browser (+5: open notes render, carry captions and worths, sit alongside settled notes, are dashed).

**Correction (Dec 10): the open halves were not true complements.** Found while reviewing the lobby removal, which had masked it rather than fixed it. For `friends-together`, `family-together`, `partners-together`, `feud-apart` and `ex-apart` the open half was written as *"same table"* / *"different tables"*, which are complements only when **both** guests are seated. Unseat one party and the pair is in **neither** half: it silently vanishes from both the score and the notes. The old partition tests could not catch this because they only ever ran on fully-seated levels.

Fixed by writing each open half as the logical complement of its met half (new `NOT_SAME_TABLE` / `NOT_ADJACENT` fragments), so an unseated party always lands in exactly one half. `ex-apart` with `g1` unseated: before, nothing; now a note reading "g1 and g2 are exes, at the same table."

Two related defects found while fixing it:
- `has-company`'s open half was briefly rewritten as `NOT (satisfiable AND with-company)`, which listed exactly the five tutorial guests who have **no** friend or family — the impossible penalty the Dec 9 calibration removed. Scoped back to satisfiable guests only (alone or unseated).
- The same bug had a score-side twin: an unseated guest's satisfiable constraint vanished from the score too, so the score briefly under-reported. Both come from the same missing complement and are fixed by the same change.

**Tests:** 310 headless (+138: the partition suite now runs every level **fully seated and with 1 and 3 guests unseated**, plus an unseated guest with friends appearing as an `has-company` note and friendless guests never doing so). Verified the new cases fail on the old clauses (5 failures) and pass on the new ones. 105 browser unchanged.

### Lobby removal (Dec 9)

**User's reasoning:** the "Awaiting seats" panel is useless — it isn't used (all guests start seated), and relations aren't visible until guests are placed; making actual use of it would add busywork. Scrape it, give the board more space, move "Guest personalities" next to "Read the ribbons".

**Confirmed options:** remove unseat + chip-drag (so no guest can become unplaceable); drop the inline how-to-play hint (the first-visit `?` help dialog covers it).

**Implemented:**
- `public/index.html` — removed the whole `.lobby-panel` section; moved `#trait-legend` into the side panel below `#ribbon-legend`.
- `public/style.css` — `game-grid` is now 2 columns (`"room notes"`, room `4.2fr` dominant); removed `.lobby`, `.lobby-chip`, `.chip-traits`, `.hint`, `.pill` styles and the lobby media-query rows; `.board.frozen` keeps its own pointer-events rule; cleaned the focus-visible + reduced-motion selectors.
- `src/main.ts` — removed `renderLobby()`, lobby element refs, chip-drag `pointerdown` listener, right-click unseat handler, `lobbyEl` frozen toggle, and the static-copy lines for the hint/heading. Kept **board-token dragging (seat-to-seat swap)** and tap-to-seat.
- `src/ui/controller.ts` — removed `ViewSnapshot.lobby`, the `LOBBY_GUESTS` query from `refresh()`, and the now-dead `unseat()` method.
- `src/ui/copy.ts` — removed dead `HOW_TO_PLAY` and `LABELS.lobbyHeading`. Updated stale lobby comments in `schema.ts` and `portraits.ts`.
- **Kept** the engine-level `LOBBY_GUESTS` / `UNSEAT` queries and their headless tests (they test the graph layer + seating invariants, not the UI).
- `spike/browser-smoke.mjs` — rewrote the unseat/chip-drag section into seat-to-seat swap drag assertions: no lobby chips, right-click keeps everyone seated, drag a seated token to another seat swaps, a swap keeps all 8 seated, drag clears selection, first click after a swap selects without re-swapping. Retargeted the gold-text contrast check from `#lobby-count` to `#help-toggle`.

**Verification:** `make build`, `make check`, `make lint`, 166/166 headless, **105/105 browser** (+1 net), zero console errors. Screenshot confirms the board now dominates the width and "Guest personalities" sits under "Read the ribbons".

### Masthead subtitle (Dec 10)

**User's request:** the user was not happy with “You seat them. They take it personally.” and asked for a brainstorm in the Gwern style: twenty diverse candidates, each critiqued, revised and rated, then a top three.

**Process:**
1. GLM-5.4 produced twenty candidates with a brief drawn from `VISUAL_REVIEW.md` §0.2 (state the loop), the voice rules, and the pill's size. Recorded in `CANDIDATES.md` § Subtitle.
2. The user then argued for **descriptive over witty**: “This isn't a game jam!” Judges should understand quickly that this is a game, not an app. They proposed three lines of their own; GLM-5.4 critiqued them and offered five revisions. Recorded in `CANDIDATES.md` § “User — Subtitle”.
3. Before the pick, all thirteen lines were rendered at 1280, 900 and 420px in headless Chromium. The result reversed the working assumption: length was not the risk. See the open item on the masthead at tablet width.

**Decision:** **“A seating-chart game about exes, feuds, and favours.”** It says it is a game, names the genre, and names three of the seven ribbons in the ribbon key. The user preferred “Keep the peace. Or don't.” on wit and set it aside for clarity.

**Changed:** `src/ui/copy.ts` (`SUBTITLE`), the placeholder text in `public/index.html` (so the source reads right before the app boots), the subtitle assertion in `spike/browser-smoke.mjs`, `VISUAL_REVIEW.md` §0.2, `CANDIDATES.md`.

**Verification (run by GLM-5.4, Dec 10):** `make build`, `make check`, `make lint`, **166/166 headless, 105/105 browser**, zero console errors. The shipped line was then measured as built: one row at 1280px (masthead 135px); two rows at 900px (145px) and 420px (251px), with the logo on one line and the picker and both buttons on one row at every width. `spike/ui-screenshot.png` and `spike/cascade-screenshot.png` were refreshed by the smoke run and show the new subtitle.

**Caught after the fact (Dec 10):** the commit tool only takes files changed by `edit`/`write` calls or staged with `git`. The smoke test rewrites the two screenshots by *command*, so `5f598e3` went in without them, even though its message said they were refreshed. `d8872fb` adds them. **Rule for every agent: after any run of `spike/browser-smoke.mjs` or `spike/shots.mjs`, `git add` the screenshots before committing, and check `git status` is empty afterwards.**

**Spelling note:** “favours” is British, matching the ribbon label “Owes a favour”. The rest of the copy mixes “favour” with “favor” (`INCIDENT_COPY.owes`), which predates this change and was left alone.

### Portrait congruence (Dec 10)

**User's observation:** the first-name pool and the portraits both have gendered
elements (names; random beards/mustaches), with nothing keeping them congruent —
"a little funny and a little punk", but this isn't a punk game. Encode the
conflicts.

**Important nuance:** `side` is a **wedding-side / party-colour flag, not
gender** (`groom` → shirt/tie collar, `bride` → neckline/necklace). The tutorial
has `Dan` on the groom side and `Hope` on the bride side. So `side` must NOT be
used as a gender proxy; the cue comes from the NAME.

**Confirmed options:** classify the name pool; constrain **facial hair only**
(leave earrings, blush, long hairstyles, glasses, collars unisex).

**Implemented:**
- `src/gen.ts` — `FIRST_NAMES` exported; `GenderCue` (`fem`/`masc`/`neutral`)
  and `genderCue(name)` with the 40-name classification (19 fem / 16 masc /
  5 neutral: Jules, Kit, Quinn, Vic, Wren deliberately ambiguous). Explicitly
  documented as a cue about fictional characters, not the player or the
  bride/groom side.
- `src/ui/portraits.ts` — `portraitMarkup` reads `genderCue(seed)` (the seed IS
  the name, so no call-site changes were needed); `canBeard = cue !== 'fem'`
  gates `bearded`/`mustache`. The `facial = r()` call stays in place so no other
  portrait feature's RNG draw changes. Masculine AND neutral names still can get
  facial hair — the intentional small ambiguity survives where the name is
  genuinely ambiguous.
- `tests/run.ts` — 6 new headless assertions: full cue coverage, tutorial-name
  classification, feminine names NEVER get facial hair (across 1200+ samples of
  name × side × traits × last-name), masculine and neutral names still can, and
  determinism.

**Verification:** `make build`, `make check`, `make lint`, 172/172 headless,
105/105 Playwright browser, zero console errors. Also verified by sampling
`portraitMarkup` directly (0 feminine-with-facial-hair out of 1200 samples;
126 masculine + 36 neutral still got it) and per-guest on the mid level.

### Incident copy, second round (Dec 10)

**User's request:** review every incident message (for example “[A] and [B] shared a table, a bread basket, and absolutely no eye contact.”), with ten replacements for each: generate, critique, revise, rate, pick a top three. Keeping the existing message was allowed. A second round followed for the exes line (ten riffs on “[A] and [B] thought they had moved on.”) and for the grapevine (takes on the game of telephone).

**Evidence first.** Before writing any candidate, GLM-5.4 ran `spike/probe-evidence.mjs`: every level seeded on the real WASM engine, the cascade run on its starting seating, and the graph queried for what each caption can honestly claim. Findings that shaped the copy:
- **Debt direction is not available to a caption.** The graph stores who owes whom, but the incident stores the pair in id order. In the one real debt incident (easy-1) the graph says Bea Ivy owes Greta Reed and the pair is stored (Greta, Bea). Every candidate therefore avoids naming a debtor.
- **The grapevine is not a chain of tellings.** Each wave-3 incident has one carrier (a Correspondent at the source table, not a party) and one listener two tables away. No count of tellings is recorded, so “third-hand” was an unsupported claim.
- **Spillover and grapevine incidents carry no trait flags.** `WAVE2` and `WAVE3` never write `heated` or `dampened`, so no trait suffix can appear on those waves. The early `return` in `incidentCaption()` is not hiding anything.
- **The trait suffixes used names the legend no longer shows** (“a hothead”, “a peacemaker”), and “Add a hothead and watch it fizz.” read as an instruction to the player, with a drink metaphor in a game that has an alcohol rule.

**Decisions (the user's):**

| Message | Was | Now |
| --- | --- | --- |
| Feud | “A and B agreed on one thing: the chair between them was missing.” | **kept** |
| Exes | “shared a table, a bread basket, and absolutely no eye contact.” | “A and B had moved on. To adjacent seats, as it happens.” |
| Debt | “The favor between A and B has been promoted…” | **kept**, “favor” → “favour” |
| Generic fallback | “At Table, A and B have been seated side by side. A remarkably formal hello follows.” | “A and B have history and, as of tonight, adjacent chairs.” |
| Taking sides | “At Table, A took a side and turned the argument into a group project.” | “A has decided this is their business now.” |
| Spillover | “The argument next door picked up A.” | **kept** |
| Grapevine | “Two tables over, A knew everything third-hand, and in great detail.” | “A was two tables away and minding their own business. That has been corrected.” |
| Hothead suffix | “Add a hothead and watch it fizz.” | “A Hothead has turned this up a notch.” |
| Peacemaker suffix | “A peacemaker in the next chair kept it from becoming an occasion.” | “A Peacemaker in the next chair took the edge off it.” |
| Wave 0 | “The First Icy Toast” | **kept** |
| Wave 1 | “An Interested Party” | **kept** |
| Wave 2 | “By Dessert, Everyone Knows” | “The Next Table Notices” |
| Wave 3 | “The Grapevine Works Overtime” | “Two Tables Over” |

The user chose “Two Tables Over” over “The Correspondents Are Busy” because it is mechanically clear; it matches the Correspondent's mechanic text in the legend word for word. For the subtitle the user chose descriptive over witty; for the incident lines they chose wit, since the masthead now carries the explanation.

**Changed:** `src/ui/copy.ts` (`WAVE_LABELS`, `INCIDENT_COPY`); `src/ui/cascade.ts` (the `adjacent` and `takingSides` templates no longer take a table, so the unused parameter was removed from the templates and both call sites); `tests/run.ts` (three assertions quote caption text verbatim and were updated to the new strings, keeping each one's purpose); `CANDIDATES.md` (both rounds recorded under “GLM-5.4” in each section, a new Exes section, and every section's “Current” line corrected).

**Not changed, and logged as open:** debt has no rule in `SCORING_RULES`, so a player gets no warning in Planner's notes when two people with a debt sit together; it surfaces only as a reception spark. Feuds and exes each have an “apart” rule.

**Verification (run by GLM-5.4, Dec 10, on top of `7c00ad6`):** `make build`, `make check`, `make lint`, **310/310 headless, 105/105 browser**, zero console errors. The browser test asserts no caption text, so it needed no change. Every caption the shipped build produces was printed for the tutorial's five incidents and read; `spike/cascade-screenshot.png` was refreshed by the smoke run and shows the feud line with both new suffixes.

### Hint: "Who should swap?" (Dec 10)

**Context.** An earlier session planned this (GAMEPLAN bet 2) and the user made three decisions there, which were kept: rank candidates in JS and confirm with the engine; mode-aware; suggest only, the player applies the swap. That session wrote no code. This implementation started from its decisions and measured everything on the real engine before choosing a shape.

**What was measured, and what it decided:**
- A full score costs 6–10 ms. The showpiece has 780 possible swaps, so scoring each one in Cypher would take about 8 seconds. Exhaustive Cypher ranking is out.
- A Cypher query to narrow the candidates was built and measured, then **removed**: 140 ms for the query plus ranking, against 30 ms to score all 780 swaps in TypeScript, with the same winner on every level.
- Verifying the winner by writing, scoring and un-writing round-trips cleanly (100/100) but was also dropped: the mirror is proven equal to the engine, so a temporary write would guard against a failure that does not occur, inside the serialized queue, with a crash window.

**What shipped:**
- `src/ui/hint.ts`: a TypeScript mirror of the seven scoring rules, pure, over a snapshot the controller already holds. `bestSwap()` ranks every swap of two seated guests for the current mode. Ties break on fewest changed rule instances, then guest ids, so it is deterministic. Returns null at a local optimum.
- `GameController.askHint()`: enqueued like a move, discarded by the revision token if the player moves first, refused during the reception. Any move, mode switch or level change retires the hint. `hintEvidence()` runs the drawer's query through the same queue.
- `HINT_EVIDENCE` (`queries.ts`): read-only Cypher returning every relationship the proposed pair is part of, with same-table and neighbouring flags. This is the engine's own account, for the drawer.
- UI: a **Who should swap?** button at the top of Planner's notes; a sky-blue card (advice, not a verdict) naming the two guests as tappable buttons that select them on the board; the changes spelled out in the planner's voice (at most three per sentence, the rest counted); how to apply it; **Never mind**. Calm leads with what the swap mends, burn with what it breaks. Asking opens the engine room so the Cypher is inspectable, but does not scroll away from the board; the card points down to it. **Hint used** appears on the results screen, as a note and not a penalty.
- Copy in `copy.ts` under `HINT`. The card never mentions reception drama: the hint ranks by seating score only, and the cascade is not evaluated.

**The stuck case is real.** On the tutorial's starting seating in Let It Burn no single swap lowers satisfaction, because that seating is deliberately bad for calm. The card says so and suggests moving two guests, rather than inventing a suggestion.

**Proof the mirror is safe** (`tests/run.ts`): per level, the mirror's match set equals the engine's on the starting seating and on random swaps (269 swaps when written; 750 more in a one-off probe), the chosen swap is optimal against brute force in both modes, ranking is deterministic, gains minus losses equal the delta, and a new rule without a mirror throws. Any rule change that is not mirrored fails the build.

**Found while building, and fixed:** a `display:flex` class was overriding the HTML `hidden` attribute, so the card showed before it was asked for (the stylesheet's `[hidden]` rule now covers it); in burn mode the card named the swap but not what it broke; the engine room was closed, so the drawer's evidence was unreachable.

**Verification:** `make build`, `make check`, `make lint`, **357/357 headless, 115/115 browser**, zero console errors. Eleven browser assertions cover: hidden until asked, the optimal tutorial swap (Cleo and Eve), the explanation, no promise about drama, suggest-only, click-to-select, the drawer evidence, applying the swap clears the hint, the burn answer, and dismissal. Also checked by hand at 1280px and 420px: the card fits, and the name buttons meet 24px.

**Not done, by choice:** no hints per level, no cascade evaluation, no hint during the reception, no auto-apply. "Best possible score" per level (the rest of the game plan's bet 2) is still open.

---

### The trailer (Dec 11)

**User's request:** the rules make a video mandatory (≤2 min). To stand out among 1500+ submissions: an animated intro in the style of a game trailer, then gameplay. The user asked for the full trailer to be built here rather than by a smaller local model.

**How it is made:** as code, with the `game-trailer` skill (`.agents/skills/game-trailer/`), so it re-renders after any change. The skill was written from scratch for this repo. Its architecture follows 9r4n4y's `hand-drawn-canvas-animation` (a pure `drawFrame(i)` exported from a canvas, encoded offline); that skill carries no licence, so no code was taken from it. The skill's own `SKILL.md` records this.

**The piece that was not obvious:** recording real gameplay at an exact frame rate. The page is frozen with Chromium's virtual time and granted 1/24 s per frame, so JS timers, rAF and `performance.now()` advance one frame at a time (verified: the cascade's 1300 ms beat fired at frames 31, 62, 93). CSS animations do not follow virtual time, so they are paused and seeked by hand. `page.screenshot()` hangs after the first frame while time is paused, so frames are captured through raw CDP, with a 1 ms nudge if a Worker round-trip stalls it. Result: 576 frames (24 s) of the real game in about 105 s, zero page errors.

**The cut** (`.agents/skills/game-trailer/examples/table-for-trouble/edit.mjs` is the single description of it):

| At | Length | Scene |
| --- | --- | --- |
| 0.00 | 3.0 s | Title card: the name, the game's own subtitle, the wax seal (the favicon's two rings, interlocked) |
| 3.00 | 12.2 s | Ribbons: three true relationships from the tutorial wedding, in the game's exact ribbon styles, with an arrowhead on the debt; "Every place card has connections." |
| 15.21 | 8.0 s | The hint: "Who should swap?", "You can figure it out.", and the engine's real answer, imported from the game's `HINT` copy |
| 23.21 | 24.0 s | Gameplay: the hint used, the swap, the reception, the results, a push-in on the Cypher drawer |
| 47.21 | 6.5 s | End card: "Powered by Relate", with the music's credit at its foot |

**Decisions, with reasons:**
- **53.7 s, not 60+.** Short enough that a judge watches to the end, and well inside the limit.
- **Three cuts dissolve, one cuts hard.** Scenes that animate in from an empty frame flash blank at a hard cut (found by extracting the first frame after every cut from the encoded file). Dissolves hold the previous scene's last frame and borrow no time, so cues keep their place.
- **"Every place card has connections." appears once.** The user's wording, over my "has a past": it names the social kind and the graph's edges at once. The user then asked for the game's subtitle on the title card instead, with the wax seal as decoration.
- **"You can figure it out."** (the user's wording) replaces "The chart knows." under the hint's question.
- **The Cypher drawer is a push-in.** Its type is 12 px on screen, unreadable in video; the recorder scales the page 1.75× for that shot.

**The score.** What ships is Kevin MacLeod's "Starting Out Waltz Vivace" (incompetech.com, CC BY 4.0), its 7–60.7 s passage, in stereo, normalised to −16.1 LUFS and faded over the last 3 s. The user chose it with another agent, over a Blue Danube cut and then MacLeod's slower Allegretto. My synthesised waltz (the game's own sound recipes, the cascade's four plucks as its melody) remains in `score.mjs` as a fallback and is not in the shipped file. Nobody in this loop can listen, so the level is aimed by meter, ffmpeg's `ebur128`: −16.1 LUFS integrated, loudness range 2.5 LU.

**The music's credit is on screen.** CC BY 4.0 requires attribution wherever the work is used, and the uploaded video is used outside this repo, where a README cannot be seen. The end card carries "Music: “Starting Out Waltz Vivace” Kevin MacLeod (incompetech.com), CC BY 4.0" at its foot.

**A recipe has to reproduce its own result.** The music step in `trailer/README.md` was a one-line ffmpeg command that produced −19.3 LUFS while claiming −16. Two causes, both found by measuring. The waltz is a wide stereo recording (mean phase correlation 0.73), so summing it to mono loses about 3 dB, and the command measured in stereo but downmixed AFTER the gain. And ffmpeg's `loudnorm` in a single pass only measures when the needed gain exceeds the true-peak ceiling, which this quiet recording's does, so `linear=true` was silently ignored. It is now `scripts/music.mjs`: convert first, measure in a first pass, apply in a second, fade, then measure the RESULT with the reference meter and exit non-zero if it is off target. Its own guard then caught two more bugs of mine: a default that trimmed from the silence before the music starts, and a meter that read `ebur128`'s first 100 ms window instead of its summary.

**One change to the game:** the drawer's evidence rows name guests (`Bea — EX_OF — Dan`) instead of printing ids (`g2 — EX_OF — g4`). A player benefits too.

**Verification (run by GLM-5.4, Dec 11, on the shipped file):** 1920×1080, 24 fps, 1,289 frames, H.264 + AAC 48 kHz stereo, decodes end to end; −16.1 LUFS; the fade lands over the end card; all four cuts inspected as frames and none lands on a blank; the final frame carries the credit. The game itself: `make check`, `make lint`, **357/357 headless, 115/115 browser**, zero console errors.

**Not verified:** nobody in this loop can watch motion or hear sound. The user reviewed the ribbons scene and approved the look. **The full trailer should be watched once by a human before it is uploaded.**

**Where it is:** `trailer/table-for-trouble-trailer.mp4` (not committed: about 6 MB, and it rebuilds), with `trailer/README.md` as the recipe and `trailer/table-for-trouble-trailer.json` as the assembler's report.

**A note on this section.** An earlier attempt to record it reported success but never reached a commit, and a later commit message claimed the correction had been made when it had not. This is the first version that is actually in the ledger.

### GitHub Pages (Dec 11)

**User's request:** make the game playable on GitHub Pages, then push to GitHub. The user will enable Pages in the repo settings.

**What it took: no change to the game.** The site under `public/` was already shaped for a static host, by earlier decisions rather than for this one: every URL is relative (`./style.css`, `./app/main.js`), the worker is found through `document.baseURI`, and the engine locates its WASM and `snippets/` relative to its own module via `import.meta.url`. There is no runtime `fetch()` of data (the browser seeds its graph into memory, DESIGN.md Q1), no service worker, no route, and nothing that needs COOP/COEP. The only MIME sensitivity is a warning and a slower load if `.wasm` is not `application/wasm`, which Pages serves correctly.

**What was added:**
- `.github/workflows/pages.yml`: on a push to `main` (or by hand), `npm ci` → `make build` → two guards → upload `public/` → deploy. `public/app/` and `public/relate/` are git-ignored build output, so they must be built in the workflow.
- The guards fail the deploy instead of publishing a broken site: one checks the nine files a browser loads exist, the other that no root-absolute URL has appeared, since `/app/main.js` works locally and 404s under the Pages sub-path.
- `scripts/serve.js` gained an optional `BASE` prefix, so the site can be served from a sub-path locally the way Pages serves it. With no `BASE` it behaves exactly as before. Under a `BASE` the bare root 404s, as on Pages, so a root-absolute path cannot slip through unnoticed.
- `README.md`: a "Play it" link at the top, and a "Deploying" section.

**A decision worth recording: the workflow pins Node 24, not 22.** I first wrote 22 out of habit ("LTS"). But the project's types are `@types/node` ^24 and development is on 24, so 22 would make the published build a different Node from the one the code is written against. The pin is the project's own major.

**Verification (run by GLM-5.4, Dec 11):**
- The game's real browser suite (115 checks), with the only changes being the URL and the server's `BASE`, run against the site served from `/table-for-trouble/`: **115/115**, engine ready in the worker, no console errors.
- A clean-room rehearsal of the workflow in a fresh clone in `/tmp`: no `node_modules`, no build output → `npm ci` (13 packages from the lockfile) → `make build` (37 files) → both guards pass → that freshly built site served from a sub-path → **115/115** again.
- The same clean build on two Node 24 patch releases, 24.16.0 and 24.21.0: **357/357** headless on each.
- With the change, at the normal root: `make check`, `make lint`, **357/357** headless, **115/115** browser.

**Not verified, and why:** the workflow itself has not run on GitHub Actions; this sandbox cannot run Actions, has no SSH key for GitHub, and could not download Node 22 (no route to nodejs.org). Its steps were rehearsed by hand, one for one. The first real run is the user's first push.

**The remote, as found:** `git@github.com:AvenueValley/table-for-trouble.git` exists and is public, and GitHub reports "This repository is empty." So the first push creates `main`. One thing only the user can see: the repo's default branch must be `main` (it is only a setting on an empty repo). If it is `master`, the push would create `main` and leave the default pointing at a branch that does not exist.

### Shuffled starts: no level begins already won (Dec 12)

**User's report (post-publication playtest):** levels 3 and 4 "start out already won" — pressing *Begin the reception* from the starting position gives three stars in calm mode. **Confirmed, and worse than reported.** Measured per level with the real cascade (`spike/probe-starts-unsettled.mjs`: seed each level, run all waves, sum severity): before this change *every* generated level started near-won — tutorial 16 (hand-planted, by design), easy-1 **1**, easy-2 **0**, mid **0**, showpiece **5**. Calm stars give 3 for drama 0 and 2 for ≤ goal, so easy-1 and easy-2 handed out 2–3 free stars without a move; mid and showpiece too, once their incidents settled below goal. The cause is structural: `generateWedding` deals the starting seating with one blind Fisher–Yates pass, and a random deal of these small boards often lands on a near-solved arrangement.

**Fix (in the generator, so every generated level benefits — not two re-chosen seeds).** `src/gen.ts` re-deals the board until the seating is genuinely unsettled: at least one negative edge (feud / ex / debt) whose two guests sit at the same table on adjacent seats — exactly the condition wave 0 fires on. Details:

- The check (`startsUnsettled`) is pure JS over the level data, because the generator cannot run the WASM cascade; adjacency uses the layout's own `NEXT_TO` edges and `seatAt` map, so it tracks the engine's definition rather than restating it.
- Bounded at 24 re-deals (`MAX_REDEALS`) so a stubborn seed terminates; every shipped seed settles within a few passes (easy-2 re-seeds itself differently — its name/bio/gender-cue fields are unchanged, only the seating moves).
- Still fully deterministic: the re-deals draw from the same seeded PRNG, so `generateWedding` remains reproducible (asserted by the existing determinism test).

After the change: tutorial 16, easy-1 1, easy-2 5, mid 30, showpiece 5 — no level starts won, and every level still has a reachable zero-drama arrangement (greedy swap search finds 0 on all five). Rebuilt the committed `.rl` stores (`make stores`; byte-level churn expected, handoff note §4).

**Tests:** the old assertion ("easy levels start gentle, d0 ≤ 1") encoded the bug as intent and was replaced by **"initial seating starts unsettled" (d0 > 0) asserted for ALL five levels**. `tests/run.ts` now runs 360 checks (+3). `spike/browser-smoke.mjs` untouched and green. Verification: `make build`, `make check`, `make lint`, **360/360 headless, 115/115 browser**, zero console errors.

**Notes:** `LEVEL_DEFS` doc comment records the contract. A star-goal follow-up was considered and NOT done (out of scope of the request): with starts now at 5–30 drama, the calm goals (≤8 guests: 4, ≤16: 6, else 10) mean "keep it under N" puzzles rather than "fix everything"; if that reads badly in playtesting, the targets in `src/ui/goals.ts` are the knob. `OWES` still has no scoring rule (TODO below) — unaffected by this change since the shuffle only touches seating.

## Rules & requirements — VERIFIED from downloaded pages

The user downloaded the Devpost **Overview** and **Rules** pages to
`attic/relate.devpost.com/` (`overview.html`, `rules.html`). Automated webfetch
of live Devpost returns 403, but these local copies give the authoritative
text. Extracted and read in full (Sections 1–12 + Overview). This **closes
concern #1** — no manual re-check needed.

Confirmed vs. Fable's transcript (everything in DESIGN.md §10 is correct):
- **Deadline:** 6:00 PM PST Fri Dec 11, 2026 = **Dec 12, 2:00am UTC** (the UTC
  conversion on the pages). Judging Dec 12–16, winners Dec 17. "4 more days" as
  of the download.
- **Judging (100 pts):** Relate & connected context 30, functionality 25,
  usefulness 20, docs/reproducibility 15, creativity 10. The 30-pt criterion
  explicitly includes "how easily judges can follow the instructions, run the
  project, and explore it" → zero-friction setup is scored, not just nice.
- **Submission checklist:** project description (use case + what connects to
  what); public GitHub repo + README; **`relate` topic tag (required)**,
  `relate-neo4j-hackathon` recommended; **persistent Relate store (directory or
  single file) judges can inspect**; working code with Relate actually running;
  **demo video 1–2 min** (≤2 min in Rules §4); statement of Product
  capabilities, third-party tools, and AI tools.
- **README template (prescribed):** must answer "how are you using Relate, and
  why?" — with sections: `# Project name`, one-line pitch, `## Use case`,
  `## How it uses Relate` (Mode: in memory | directory | single file; why this
  mode; what the graph models), `## Setup and run`, `## Where the data lives`
  (path to the persistent store). → Our README MUST use this shape.
- **AI-assisted development:** allowed; "must describe any significant AI use
  in your submission." `LOG.md` doubles as that record. Reused earlier code /
  OSS libraries must be disclosed; only work during the Contest Period is
  judged; project must be **started on/after Nov 11, 2026** (ours is).
- **LLM/paid services:** judges supply their own API keys (Nov 27 amendment);
  setup must state provider + model + where a judge enters the key; never commit
  real keys. Our game needs **no key** — a plus.
- **Content standards (Section 10):** bars "obscene, offensive, violent,
  defamatory, disparaging, or illegal" content, content that "promotes alcohol,
  illegal drugs, or tobacco", harassment, and "projects designed to harm others,
  to attack or gain unauthorized access to systems". → **Fable's conduct
  concern is REAL and confirmed**: no murder mysteries, no heist/hacking-attack
  themes, no alcohol jokes. Our "kind humor" (walkouts, icy toasts, tearful
  speeches, fictional guests) is the right call.
- **Brand (Section 8):** Relate product is Apache-2.0; don't modify the Relate
  logo/mascot; don't imply Neo4j endorsement. We keep ownership; an open-source
  license is encouraged (add MIT/Apache-2.0).
- **"Good to know":** in-memory data disappears when the app stops so judges
  can't inspect it → **"Persist your graph. Include the store in your repo or
  show it in your demo."** Our committed `.rl` stores directly satisfy this.
  Entries that are only prompts / AI text with no running Relate integration
  won't be considered.

**Implication for us:** the 30-pt "connected context" criterion rewards easy
running/exploring, and docs/reproducibility is 15 — so the README (in the
prescribed template), the committed `.rl` stores, a one-command setup, and the
query drawer directly earn points. Our biggest remaining deliverable gaps are
the README, the ≤2-min video, the topic tag, and the actual playable game.

## Concerns & open questions

1. ~~Devpost 403 / re-verify requirements~~ → **RESOLVED** via the downloaded
   local pages (see "Rules & requirements — VERIFIED" above).
2. ~~Browser smoke test not yet run~~ → **DONE**, passes in real Chromium (see above). The `:memory:` path is proven. **Still untested in a real browser: OPFS (`RelateDb.open('opfs://…')`) and trap recovery** — lower priority; OPFS is optional.
3. **OPFS is Chrome-only per docs** (checked on Chrome 157). Judges' browsers may differ → the game must still work fully from `:memory:` seeding; treat OPFS as optional persistence, not a requirement.
4. **The "persistent store judges can open"** is a `.rl` file from the Node client, not the browser's OPFS store. Confirm a `.rl` produced by `@relate/relate@1.5.0` opens with the CLI the judges use (format forward-migration, no downgrade). *Build works; CLI round-trip not yet verified.*
5. **Legibility of the cascade** is the main *design* risk (Fable flagged it). Playtest that wave 1 is predictable; simplify before adding rules.
6. **Scope vs. deadline.** Started Dec 8 (3 days after Fable's assumed schedule). Foundation is done Dec 8; the actual game (seating UI, cascade, replay, planner, README, video) is still ahead.
7. **Content rules:** fictional guests only; incidents = walkouts / icy toasts / tearful speeches. No violence, no alcohol jokes. (Fable's guidance.)
8. `uuid()` doc discrepancy — resolved: works on 1.5.0 in Node; we avoid the call entirely anyway.
9. Distinguish from existing browser-WASM entries (Pikkujoulu-Rashomon has a similar "engine room"). Our differentiators: player **writes** to the graph, two overlaid graphs, consequences stored in the graph.
10. **One score-rule concern:** `stranded` currently matches 6 of 8 tutorial guests (−12) because the tutorial seeds few friendships. That's fine as a "bad seating" baseline but tune weights/levels during playtesting so a good arrangement can clearly win.
11. **`split-couple` rule** uses `OPTIONAL MATCH … WITH … WHERE t IS NULL`; verified it fires for g3/g6. Double-check semantics for couples seated at the same table but far apart (adjacent-only vs same-table) during playtest.
12. **Debt is scored nowhere.** `OWES` sparks a wave-0 incident but has no rule in `SCORING_RULES`, unlike feuds and exes. A debt seated side by side costs nothing in Seating score and shows no open note. Also: `WAVE2`/`WAVE3` never write `heated`/`dampened`, so the Hothead and Peacemaker suffixes can only appear on waves 0 and 1. Both found by `spike/probe-evidence.mjs` on Dec 10; neither blocks submission.

---

## TODO (living)

### Now — foundation / critical path — ALL DONE
- [x] Read the full transcript.
- [x] Verify Relate WASM/Cypher API against live docs + real engine (spike).
- [x] Decide stack (Make + tsc7 + Oxlint, no Vite). Answered the user's Vite question: Vite would hurt here (engine must stay out of the bundle; not installed).
- [x] `DESIGN.md` (tracked, evolving from Fable's v0, with all spike corrections).
- [x] `src/schema.ts` — typed schema + shared seed shape (single source of truth).
- [x] `src/rules.ts` — 9 named, weighted, verified Cypher rules + captions.
- [x] `src/db/` — full adapter (engine/node/worker/backend/apply/seed). Only code that touches Relate.
- [x] `scripts/build-store.ts` — committed `.rl` stores (3 produced + verified).
- [x] Seeded tutorial level (8 guests, planted traps) + deterministic generator.
- [x] `Makefile` + static server.
- [x] `index.html` + `src/main.ts` + worker — browser page. **Browser smoke test PASSED in real Chromium.**
- [x] `tests/run.ts` — 33 headless tests against real WASM; determinism verified.

### Then — the game (see `GAMEPLAN.md` for the full ambitious plan)
Build order (each step keeps tests green; no 2nd source of truth):
- [x] Seating UI (15/15 browser) + reception cascade (31/31 browser) — DONE.
- [x] **Bet 1: unified score — DONE (MiniMax)**. `unifiedScoreStatement()` derives one `CALL {…} UNION ALL` statement from `SCORING_RULES`; live Seating score = whole rule set. New `partners-adjacent` (+1). 13–27ms on all levels. Engine-tested.
- [x] **Bet 3: spatial NEAR — DONE (MiniMax)**. `roundTableLayout()` derives NEAR from real proximity (≤1.2×spacing), not a clique; 4 tables → ring, 8 → 12 edges. Engine-tested.
- [x] **Bet 4: traits in waves + goals/par/stars/win state — DONE (MiniMax)**. Dove/Tempest/Grapevine wired into waves (new WAVE3), evidence stored (`dampened`/`heated`), `goals.ts` with calm/burn goals + 0–3 stars in localStorage, win/lose verdict headline, mode toggle, confetti on win. Engine-tested. Targets are **starting values, not playtested** (HANDOFF_NOTES §1). Tension preview not built.
- [x] **Score calibration + two easy levels — DONE (Dec 9)**. Satisfaction points (0 floor, perfect = max), `stranded` removed, "Let It Burn" counts down from zero via `signedScore`, canonical `LEVEL_DEFS` with 5 levels. 92 headless + 78 browser tests green. See the calibration milestone above.
- [x] **Masthead subtitle — DONE (Dec 10)**. Replaced “You seat them. They take it personally.” with “A seating-chart game about exes, feuds, and favours.” The user liked “Keep the peace. Or don't.” more but chose to be descriptive: the judging brief is not a game jam, and judges should see at once that this is a game and what of. The full round (twenty GLM-5.4 candidates + the user's three with revisions) is in `CANDIDATES.md` § Subtitle. See the milestone below.
- [x] **Shuffled starts — DONE (Dec 12, post-publication).** User playtest found levels starting already won (three free stars from the starting position). Confirmed for every generated level; `generateWedding` now re-deals deterministically until an adjacent negative pair exists. New all-levels assertion in `tests/run.ts`; `.rl` stores rebuilt. See the "Shuffled starts" milestone. Note: calm goals may now read as "keep it under N" puzzles — playtest before tuning `src/ui/goals.ts`.
- [ ] **Debt has no scoring rule (found Dec 10, not fixed).** `OWES` is not in `SCORING_RULES`, so Planner's notes never warn that two people with a debt are seated together; it surfaces only as a wave-0 spark at the reception. Feuds and exes each have an “apart” rule. Adding one means a new rule with both halves (`statement` + `openStatement`), a weight, and a place in the partition tests. Note the incident stores the pair in id order, so any “A owes B” caption would need the debtor's id stored on the incident first.
- [ ] **Masthead at tablet width (found Dec 10, not fixed).** The masthead's logo column shrinks to fit a short subtitle, so with a short line (roughly 40 characters or fewer, the old one included) the logo wraps to two lines and the `?` button drops onto its own row: 183px tall at 900px instead of 145px. The new subtitle is long enough to hide this, but the cause is still in the CSS. It will come back if the subtitle is ever shortened or translated. Fix in the masthead CSS (a minimum width for the logo column, or `white-space: nowrap` on the logo), not in the choice of subtitle.
- [x] **Bet 2: hint ("who should swap?") — DONE (Dec 10)**. A TypeScript mirror of the scoring rules ranks every swap; the engine confirms the proposed pair's relationships in Cypher for the drawer. Mode-aware, suggest-only, honest when stuck. The mirror is proven equal to the engine in `tests/run.ts`. 357 headless + 115 browser. See the hint milestone. Still open from the original plan: a "best possible score" per level.
- [ ] **Bet 5: planner mode** — CSV import, auto-seat (reuse hint query), export chart + `.rl` store. The 20-pt usefulness story.
- [ ] Daily seeded wedding + progress map (localStorage — `tft-progress` already exists, so a map is cheap) + gossip column.
- [x] **Planner's notes show the unmet half too — DONE (Dec 9)**. Every rule gained an `openStatement`/`openCaption` (the unmet half of the same constraint); red, dashed notes lead the panel, green ones follow. The two halves partition each rule's satisfiable set (asserted per rule), and the open half never enters the score. 104 browser.
- [x] **Open halves are true complements — DONE (Dec 10)**. Five rules wrote their open half as "same table"/"different tables", which are complements only when both guests are seated; an unseated party fell into neither half and vanished from the score *and* the notes. Now each open half is the logical complement (new `NOT_SAME_TABLE` / `NOT_ADJACENT`), and the partition suite runs every level fully seated and with 1 and 3 guests unseated. `has-company` stays scoped to satisfiable guests. 310 headless + 105 browser. See the open-notes milestone's Dec 10 correction.
- [x] **Lobby panel removed — DONE (Dec 9)**. The "Awaiting seats" tray was unused (relations only appear once guests are placed; using it would be busywork). Removed the panel, chips, chip-drag, right-click unseat, and how-to-play hint; board now takes the full width (2-column grid); "Guest personalities" legend moved into Planner's notes below "Read the ribbons". Seat-to-seat swap drag + tap-to-seat carry the game. 166 headless + 105 browser. See the lobby-removal milestone.
- [ ] **Fix the review's open concerns** (HANDOFF_NOTES §3): 40-guest@420px hit targets (text seat picker), confetti over controls, `patchTokenMood()` no-op, per-guest relationship text list, query drawer showing the unified statement. None blocking.
- [x] **FULL visual identity + voice — DONE (39/39 browser)**. Implemented `VISUAL_IDENTITY.md`: palette, self-hosted serif (TFT Serif, OFL), linen/place-card/ribbon SVG art, trait seals, redundant ribbon encoding, newspaper results, `data-goal` mode CSS (toggle UI is Bet 4), centralized microcopy (`copy.ts`), 3 reduced-motion-gated micro-interactions, dark mode, stable DOM nodes. See the "Visual identity milestone" section above + § "Deferred" for honesty-gated bits (results headlines, trait mechanics, stars) that belong to Bet 4.
- [x] `make dev` — user tried it, "good at a glance" (Dec 8). Default port **8000** (commit `5c3d09b`). Smoke test uses `PORT=8099` via env, never collides.
- [x] Consulted Sol + Kimi on visual identity + player-facing language (Dec 8). Full spec captured in `VISUAL_IDENTITY.md`, decisions D16–D18 in LOG. User answered Q1 (Cypher hint: yes), Q2 (minimise default + comedy mode: yes), Q3 (traits visible: yes — badge design in spec), Q4 (full visual identity: yes). Video-vs-demo left open, biased demo-first.

### Submission deliverables (from verified checklist) — DEFERRED TO TOMORROW (Dec 9)
*User: "No README or checklist yet... we can afford to defer submission polish until tomorrow. It'll save the effort of revising the README." Do not start these until the game plan above is further along.*
- [x] `README.md` in the **prescribed template** (§10) — added in `5572196`. It has use case, how it uses
      Relate (mode/why/graph model), setup and run, where the data lives.
- [ ] `relate` topic tag on the public repo (+ `relate-neo4j-hackathon`), repo public.
- [ ] **Push, then switch Pages on.** The remote is public and empty; the first push
      creates `main`. Before pushing, check the repo's default branch is `main`
      (Settings → Branches). Then Settings → Pages → Source: "GitHub Actions".
      The workflow (`.github/workflows/pages.yml`) runs on that push; watch the
      Actions tab, then open <https://avenuevalley.github.io/table-for-trouble/>.
      It was rehearsed locally (clean clone, sub-path, 115/115) but has never run
      on Actions: if it fails, its log is the place to look.
- [x] Add an open-source license — MIT (`LICENSE`, Copyright © 2026 Team Table for Trouble; `license` field in `package.json`).
- [ ] Statement of Relate capabilities / third-party tools / AI use (LOG.md + README).
- [x] ≤2-min demo video — MADE (Dec 11): `trailer/table-for-trouble-trailer.mp4`,
      53.7 s, 1080p24, stereo, −16.1 LUFS. See the trailer milestone. Rebuild:
      `trailer/README.md`.
- [ ] **Watch the trailer once, then upload it** somewhere accessible without
      login, and put the music credit in the video's description too (it is on
      the end card; CC BY 4.0 wants it wherever the work is used). Nobody in the
      build loop can watch motion or hear sound. Screenshots for the gallery:
      `spike/ui-screenshot.png` (seating), `spike/cascade-screenshot.png` (an
      active cascade beat), `trailer/poster.png` (the title card).
- [ ] Confirm `.rl` stores committed and documented as "where the data lives".
- [x] `playwright@1.56.1` installed pinned dev-only (D15), used by
      `spike/browser-smoke.mjs`.

### Cut order if late
LLM garnish → random weddings → wave 2 → auto-seat. **Never cut** three levels, cascade replay, README.

---

## How to run the spike
```
node spike/wasm-spike.mjs   # verifies queries + prints envelopes
node spike/probe.mjs        # probes uuid / CREATE-merge trap / atomic-wave fix
```
(`spike/` is throwaway research, not part of the app.)
