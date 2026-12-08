# Table for Trouble — design doc

**Status:** living spec. This is the tracked, evolving version of the v0 doc in
`attic/transcripts/neo4j-contest-ideas.md`. It has been **corrected against the
live Relate 1.5.0 WASM engine** (see `spike/` and `LOG.md`). Sections marked
*(fixed)* are the ones to keep; everything else is a default to tune or replace.
It is expected to change as we develop; when it and `LOG.md` disagree on a
decision, `LOG.md` records what was actually built.

## 1. What it is

A browser puzzle game. You seat wedding guests who have exes, feuds, debts and
crushes, then press **Start the reception** and watch what your seating causes.
The same engine has a planner mode that takes a real guest list.

**Thesis *(fixed)*:** direct conflicts are easy to see; the trouble comes from
relationships two hops away. The game exists to make the player feel that.

**Why it fits the contest:** the pun on *Relate* and "relationships that matter"
does half the marketing; graph pattern-matching across two overlaid graphs is
the mechanic, not just storage; planner mode answers the "real problem for an
intended user" criterion. Judging weights (from the hackathon overview):
Relate & connected context 30, functionality 25, usefulness 20, docs 15,
creativity 10 — so a game needs a usefulness story and the graph must *be* the
game state.

**Submission deadline:** December 11, 6pm PST.

## 2. Principles *(fixed)*

1. **The graph is the game state.** The UI renders from query results. Do not
   keep a parallel copy of guests or seating in JavaScript arrays. It is the
   easy route, and it would forfeit the 30 points for Relate use.
2. **Every rule is a Cypher pattern.** Scoring and cascade logic live in named
   queries in one place (`src/rules.ts`), readable by a judge.
3. **Zero friction.** Static site, no server, no API key needed to play. The
   LLM is an optional garnish (first to cut).
4. **Deterministic.** Seeded generation, generator-supplied string ids, ordered
   query results — tests, the video and a judge's run all match.
5. **Kind humor.** Fictional guests only. Incidents are walkouts, icy toasts and
   tearful speeches. No fights and no alcohol jokes (content rules).

## 3. Verified facts about Relate 1.5.0 (the spike's findings)

These replace the v0 doc's "unverified" caveats and its §11 open questions.

- **Package.** `@relate/relate-wasm@1.5.0` is published on npm. No source build.
  Files: `relate.js` (glue), `relate_bg.wasm` (engine), `snippets/` (OPFS helper
  imported *relative to the glue*), `trap.js`, `.d.ts`s.
- **Load it as static files, not through a bundler.** `relate.js` fetches
  `relate_bg.wasm` from beside itself and imports `snippets/` the same way;
  a bundler that renames/inlines them breaks it. Serve the four entries
  unchanged from one directory (`public/relate/`) and `import()` by URL at
  runtime. Serve `.wasm` with `Content-Type: application/wasm`.
- **Run it in a dedicated module Web Worker.** `new RelateDb()` (`:memory:`) also
  works on the page thread, but `RelateDb.open('opfs://<name>')` (durable OPFS)
  works **only in a dedicated worker**, and a worker can be `terminate()`-ed to
  bound a statement (the WASM build has **no statement timeout**).
- **Q1 — the store (decided).** The WASM build opens **only** `:memory:` and
  `opfs://<name>`. It **cannot** open a committed `.rl`/directory store or a
  URL. So:
  - the **browser** seeds from a script into `:memory:` (and optionally mirrors
    into `opfs://` so a reload keeps the graph);
  - the **committed store judges can open** is a `.rl` file produced by a
    Node-side build script using `@relate/relate` (`Database.open("./x.rl")`).
  Both paths seed from the *same* schema + seed source (`src/schema.ts`).
- **Q2 — Cypher (verified).** All the v0 doc's query forms run on WASM 1.5.0:
  undirected `NEXT_TO`/`FEUDS_WITH` adjacency, `OPTIONAL MATCH … DELETE` +
  `CREATE` (guest move), the jealousy triangle, `MATCH p =
  (root)-[:TRIGGERED*0..3]->(i)` variable-length "why" chains, quantified path
  patterns `((a)-[:R]->(b)){1,3}`, `COUNT { … }`, `LET`/`CASE`. Cypher 25 is
  the default; label expressions and subquery expressions too.
- **Q3 — transactions (decided).** There is **no transaction API**: `BEGIN` is
  a syntax error, every `execute()` commits on its own, and only *one
  statement's* writes are atomic. `executeScript` is **not** a transaction (it
  stops at the first error; earlier statements stay committed). Therefore
  **each cascade wave is authored as one Cypher statement**, and the seed is a
  sequence of per-group statements.
- **Trap: property maps in `CREATE` do not match.** `CREATE (i:Incident …),
  (i)-[:INVOLVES]->(:Guest {id:'g1'})` creates a **new** Guest (duplicate `g1`),
  it does not find the existing one. To attach an incident to existing guests:
  `MATCH (g:Guest {id:…}), (i:Incident {id:…}) CREATE (i)-[:INVOLVES]->(g)` —
  or `MERGE`/`MATCH`-first. Verified in `spike/probe.mjs`.
- **Trap: chained `UNWIND … CREATE` with `WITH 1 AS guard` cross-joins lists**
  (2 guests × 2 seats × 1 table produced 4 Seats, 4 Tables). Seed one group per
  statement. Verified in `spike/unwind.mjs`.
- **Parameters.** `execute(query, paramsJson)` returns **JSON text** (always
  `JSON.parse` it); rows are column-keyed objects. Engine errors arrive in the
  envelope's `error` string, they do not throw. A successful write returns no
  rows; counters are in `stats`.
- **`uuid()`/`randomUUID()` work on 1.5.0 in Node** (the docs' "panic on WASM"
  warning is stale), but we still use deterministic generator-supplied ids.
- **No `LOAD CSV` from files** on WASM — planner import reads CSV in JS and
  binds rows via parameters.
- Vector/full-text `SEARCH` exist (relevant to the "Similar ≠ Related" fallback
  idea, not to this game).

## 4. Player experience

1. **Seat.** Drag guests from the lobby onto seats at round tables. Selecting a
   guest draws their relationships as colored strings.
2. **Live sparks.** Direct conflicts and good pairings show immediately, with a
   running score.
3. **Reception.** The cascade plays one incident at a time, with the responsible
   string lit and a one-line caption.
4. **Morning after.** A score, a gossip column, and a clickable "why did this
   happen?" on every incident that shows the chain behind it.
5. **Retry or hint.** "Who should swap?" proposes one improving swap.

Levels: a tutorial with 8 guests, a mid level with 16, a showpiece with 40,
plus seeded random weddings.

## 5. Graph model *(fixed schema)*

See `src/schema.ts` for the authoritative, typed definition and the seed data
shape. All ids are deterministic strings (`g1`, `s3`, `t2`, `i0`).

| Node | Key properties |
| --- | --- |
| `Guest` | `id`, `name`, `side`, `traits` (peacemaker, gossip, hothead), `bio` |
| `Seat` | `id`, `index` |
| `Table` | `id`, `name`, `x`, `y` |
| `Incident` | `id`, `wave`, `kind`, `severity`, `text` |

| Layer | Relationships |
| --- | --- |
| Social | `EX_OF`, `FEUDS_WITH`, `FRIENDS_WITH`, `FAMILY_OF`, `PARTNER_OF` (stored once, matched undirected); `OWES`, `CRUSH_ON` (directed) |
| Spatial | `(Seat)-[:NEXT_TO]->(Seat)`, `(Seat)-[:AT]->(Table)`, `(Table)-[:NEAR]->(Table)` |
| Seating | `(Guest)-[:SITS_IN]->(Seat)`, the only edge the player moves |
| Outcome | `(Incident)-[:INVOLVES]->(Guest)`, `(Incident)-[:TRIGGERED]->(Incident)` |

Undirected relationships are stored as a single directed edge and always
matched without an arrow (`-[:FEUDS_WITH]-`). The cascade is written back into
the graph, so the store a judge inspects contains the causal chain as well as
the seating.

## 6. Rules v0

Weights are placeholders for playtesting. Each rule is a named Cypher query in
`src/rules.ts` with a weight and a caption template. The verified "feud
adjacent" query (spike) is the template for the adjacency rules:

```cypher
MATCH (a:Guest)-[:SITS_IN]->(:Seat)-[:NEXT_TO]-(:Seat)<-[:SITS_IN]-(b:Guest)
MATCH (a)-[:FEUDS_WITH]-(b)
WHERE a.id < b.id
RETURN a.id AS a, b.id AS b
ORDER BY a, b
```

| Rule | Pattern | Score |
| --- | --- | --- |
| Feud | `FEUDS_WITH`, adjacent / same table | −4 / −2 |
| Ex | `EX_OF`, adjacent / same table | −3 / −1 |
| Cornered | debtor adjacent to creditor (`OWES`) | −2 |
| Split couple | `PARTNER_OF`, not adjacent | −5 |
| Jealousy | A crushes on B, B's partner at the same table | −3 |
| Stranded | guest with no friend or family at their table | −2 |
| Good company | `FRIENDS_WITH`, adjacent | +1 |
| Spark of hope | `CRUSH_ON`, adjacent, target single | +2 |

**Cascade**, capped at three waves. *Each wave is one atomic Cypher statement*
that `MATCH`es existing nodes and `CREATE`s new `Incident` nodes + their
`INVOLVES`/`TRIGGERED` edges (see §3's traps).

- **Wave 0, sparks:** each negative rule match creates an `Incident`.
- **Wave 1, taking sides:** a guest at the same table who is friend or family to
  exactly one party joins, adding 1 severity. A peacemaker seated between the
  parties subtracts 1; a hothead adds 1.
- **Wave 2, spillover:** an incident at severity 3 or more pulls in friends or
  family at `NEAR` tables. A gossip carries it one table further.

Legibility is the main design risk. If playtesters cannot predict wave 1 after
two rounds, simplify the rules before adding anything.

**Why did this happen** (verified):
```cypher
MATCH p = (root:Incident {wave: 0})-[:TRIGGERED*0..3]->(i:Incident {id: $id})
RETURN [n IN nodes(p) | n.id] AS chain
```

**Move a guest** (verified — `OPTIONAL MATCH` handles the unseated case):
```cypher
MATCH (g:Guest {id: $guest}), (s:Seat {id: $seat})
OPTIONAL MATCH (g)-[old:SITS_IN]->()
DELETE old
CREATE (g)-[:SITS_IN]->(s)
```

## 7. Architecture

**Stack *(fixed)*:** TypeScript (NodeNext, `tsc` 7.0.2), GNU Make, Oxlint,
SVG for the room. **No Vite / no bundler** — see §3 and `LOG.md` D1. Static site
hosted on GitHub Pages; Node 24 runs `.ts` natively for scripts/tests.

| Module | Responsibility |
| --- | --- |
| `db/` | The only code that touches Relate: open, seed, query, write, export |
| `db/worker` | WASM worker entry: owns the `RelateDb`, answers `{id, statement, params}` |
| `db/backend` | Page-side transport: promise-based `run()` over `postMessage`, trap handling |
| `db/seed` | Builds the ordered seed statements from a `Wedding` (one group per statement) |
| `db/node` | Node backend using `@relate/relate`; builds the committed `.rl` stores |
| `rules/` | Named Cypher queries with weights and caption templates |
| `sim/` | Runs the waves and writes `Incident` nodes |
| `gen/` | Seeded wedding generator, including planted traps |
| `ui/` | Room, lobby, strings, replay, query drawer |
| `planner/` | CSV import, auto-seat, export |
| `stores/` | Committed `.rl` store files for the three levels |

`db/` + the schema come first; they are the critical path.

**Query drawer:** a panel showing the query behind each score line.
Pikkujoulu-Rashomon has a similar "engine room", so this supports the README
but is not what sets us apart. What does is that the player writes to the graph
and the consequences are stored in it.

## 8. Planner mode

This is the usefulness story.

- Import a CSV of guests and a CSV of pairs with a relationship type (parsed in
  JS; rows bound via parameters — WASM has no `LOAD CSV`).
- Auto-seat by greedy placement plus swap search, scored by the same rules.
- Export the chart as CSV or a printable page.

## 9. Optional LLM

Guest bios and the gossip column, generated from the incident chain. Templates
are the default, so the game is complete without a key. This is the first thing
to cut.

## 10. Submission requirements — VERIFIED

*Confirmed against the downloaded Devpost Overview and Rules pages in
`attic/relate.devpost.com/` (Sections 1–12). Live Devpost returns 403 to
automated fetch; these local copies are authoritative. See `LOG.md` for the
full extraction.*

- **Deadline:** 6:00 PM PST Fri Dec 11, 2026 (= Dec 12, 2:00am UTC). Judging
  Dec 12–16, winners Dec 17.
- **Judging (100):** Relate & connected context 30 (explicitly includes *how
  easily judges can follow instructions, run, and explore*), functionality 25,
  usefulness 20, documentation & reproducibility 15, creativity 10.
- **Checklist:** project description (use case + what connects to what); public
  GitHub repo + README; **`relate` topic tag (required)**,
  `relate-neo4j-hackathon` recommended; **persistent store (directory or single
  file) judges can inspect** — in-memory data disappears, so "include the store
  in your repo or show it in your demo"; working code with Relate running;
  **demo video 1–2 minutes** (≤ 2 min in Rules §4); a statement of Product
  capabilities, third-party tools, and AI tools.
- **README must follow the prescribed template** and answer "how are you using
  Relate, and why?": `# Project name` + one-line pitch, `## Use case`,
  `## How it uses Relate` (Mode: in memory | directory | single file; why;
  what the graph models), `## Setup and run`, `## Where the data lives` (path to
  the persistent store).
- **AI-assisted development:** allowed; significant AI use must be described
  (`LOG.md` doubles as that record). Project must be started on/after Nov 11,
  2026; reused code/libraries must be disclosed; an open-source license is
  encouraged (add Apache-2.0/MIT).
- **LLM/paid services:** judges supply their own keys; state provider + model +
  where a judge enters the key; never commit keys. Our game needs **no key**.
- **Content standards (Rules §10):** no obscene/offensive/**violent**/
  defamatory/disparaging/illegal content, nothing that **promotes alcohol**,
  illegal drugs, or tobacco, no harassment, no projects designed to harm or
  attack systems. → Confirms the "kind humor" principle (§2.5): fictional
  guests, walkouts/icy toasts/tearful speeches, no murder/heist/alcohol.
- **Brand (Rules §8):** Relate is Apache-2.0; don't modify the logo/mascot;
  don't imply Neo4j endorsement. We keep ownership of our code.

The 30-pt and 15-pt criteria reward easy running/exploring and a clear README —
so the committed `.rl` stores, one-command setup, query drawer, and a README in
the template above directly earn points.

## 11. Schedule (re-cut from a Dec 8 start)

| When | Goal |
| --- | --- |
| Dec 8 | Spike (done), foundation: design doc, schema, db adapter, seed, Makefile, browser smoke test |
| Dec 9 | Seating UI, live sparks, all wave 0 rules |
| Dec 10 | Cascade, replay, "why" chains; README, video, freeze |
| Dec 11 | Buffer and submit |

**Cut order if late:** LLM, random weddings, wave 2, auto-seat. Never cut the
three levels, the cascade replay, or the README. The model-only fallback
("Talk Me Through It") is only viable if abandoned very early.

## 12. Open questions

1. Does the worker + static-file + `init()` path load in a real browser (the
   spike ran the engine in Node)? Browser smoke test with Chromium is pending.
2. Does a `.rl` from `@relate/relate@1.5.0` open with the judges' CLI (format
   forward-migration, no downgrade)?
3. Is OPFS (Chrome-only per docs) safe to rely on? Treat it as optional; the
   `:memory:` path must be fully playable.
4. Round tables only, or a head table with a line of seats?
5. How many relationship types can a player hold in their head? Seven may be
   two too many.
6. ~~Confirm judging criteria weights and submission checklist~~ → **Resolved**
   from the downloaded Devpost pages (see §10). Remaining submission work:
   README in the prescribed template, ≤2-min video, `relate` topic tag,
   AI-use statement, open-source license.
