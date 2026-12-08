# Table for Trouble — work log

Tracks completed work, decisions, concerns/open questions, and the TODO list.
Evolving document; the design doc (`DESIGN.md`) is the spec, this is the ledger.

## Context

- **Project:** "Table for Trouble" — a wedding-seating puzzle for the [Relate by Neo4j hackathon](https://relate.devpost.com/). Guests have exes/feuds/debts/crushes; a social graph overlays a spatial one (seats/tables); press *Start the reception* and watch a drama cascade. Planner mode (import a real guest list) is the usefulness story.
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
| D10 | Browser smoke test via **CDP** (`spike/browser-smoke.mjs`), not `--dump-dom`. | `--dump-dom` snapshots before the async worker/WASM init resolves; driving real headless Chromium over the DevTools Protocol with wall-clock polling gives a reliable result. The snap chromium is broken; used Playwright's cached `headless_shell` directly. |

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
- `make build`, `make test` (33/33), `make lint`, `make check`, `node build/scripts/build-store.js`, browser smoke test — all green.

---

## Concerns & open questions

1. **Devpost `/rules` and the judging-clarification forum topic return HTTP 403 to automated fetch.** The requirements in `DESIGN.md` §10 come from Fable's transcript; re-verify manually before submission (topic tag `relate`, persistent store, ≤2-min video, AI-use statement, third-party tools). *(Unchanged — needs a human.)*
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

### Then — the game (re-cut after spike review)
- [ ] Seating UI (SVG room, drag from lobby), live sparks, running score.
- [ ] Reception cascade (waves as single atomic statements, written to graph), replay, "why" chains.
- [ ] Hint ("who should swap?"), three levels, seeded generator.
- [ ] Planner mode: CSV import, auto-seat, export (usefulness story).
- [ ] Query drawer, README, ≤2-min video, AI-use log, `relate` topic tag.

### Cut order if late
LLM garnish → random weddings → wave 2 → auto-seat. **Never cut** three levels, cascade replay, README.

---

## How to run the spike
```
node spike/wasm-spike.mjs   # verifies queries + prints envelopes
node spike/probe.mjs        # probes uuid / CREATE-merge trap / atomic-wave fix
```
(`spike/` is throwaway research, not part of the app.)
