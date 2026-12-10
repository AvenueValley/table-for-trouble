# Table for Trouble — game plan

**Status:** living plan, deliberately NOT the README (submission polish is
deferred to tomorrow per the user). This is the design for the *game itself*:
what makes it fun, a real puzzle, and a strong Relate showcase. Written Dec 8;
expected to evolve. `DESIGN.md` is the technical spec, `LOG.md` the ledger.

## What we have (Dec 8 baseline)

A working, browser-verified core loop: a static site with Relate running in a
module worker; an SVG room with round tables and radial seats; a social graph
overlaid on a spatial graph; tap-to-seat + Pointer Events drag; a live
adjacency score; a level picker (tutorial 8 / mid 16 / showpiece 40, seeded and
deterministic); and a three-wave reception cascade written back into the graph
with step-through replay, evidence-driven captions, a spotlight, why-chains,
and a "morning after" results screen. 63 headless + 31 browser tests green.

The graph is the only state. Every rule is a Cypher pattern. Zero friction,
deterministic, no API key.

## The thesis to protect

> Direct conflicts are easy to see; the trouble comes from relationships two
> hops away.

Right now the *scoring* only sees adjacency (`SCORE_ROWS`), so a player can
optimise the live number without ever feeling the two-hop idea. The cascade
*shows* two-hop trouble, but it is a cutscene at the end, not a puzzle the
player solves. The whole plan below is aimed at closing that gap: make the
two-hop structure the thing you reason about while you seat people.

## The five big bets

### 1. One unified, honest score (the bug that matters most)
Make the live score use the **full rule set** (`SCORING_RULES` in `rules.ts`,
9 rules), not just adjacency. Today `SCORE_ROWS` returns adjacent pairs and
`scoreFromRows` only knows 5 of them; split-couple, jealousy, stranded,
same-table feuds/exes, and crushes are invisible until the cascade.

Approach: stop computing score from a single clever query. Run the named
`SCORING_RULES` (they are the documentation judges read anyway) and union their
rows into one deterministic breakdown. Options, in order of preference:
- **(a)** one `CALL { … } RETURN … UNION ALL …` subquery statement that returns
  `ruleId, a, b, c, tbl, weight` for every rule (single round-trip, atomic read,
  showcases Cypher 25 subqueries — a Relate strength). Validate on WASM.
- **(b)** N statements in `Promise.all`, folded in TS. Simpler, more latency,
  still fine.

Then `scoreFromRows` becomes a fold over `ruleId` rows, captions come from the
rule definitions, and the live sparks panel shows **all** the drama. This is
the single biggest gameplay-quality win and directly feeds the 30-pt
"Relate and connected context" criterion.

### 2. The hint ("who should swap?") — DONE Dec 10, with one change of shape
The original plan was a parameterised Cypher query over candidate swaps. It
was measured on the real engine before being built: a score costs 6–10 ms and
the showpiece has 780 swaps, so exhaustive Cypher takes about 8 seconds, and a
Cypher query to narrow the candidates (140 ms) was slower than not bothering.

**What shipped instead, keeping both design constraints:** a TypeScript mirror
of the scoring rules (`src/ui/hint.ts`) ranks every swap, and the mirror is
*proven equal to the engine* by the test suite, per level, on random swaps, so
it uses the same rules by construction rather than by promise. The engine still
reasons with the player: `HINT_EVIDENCE` is read-only Cypher that returns every
relationship the proposed pair is part of, shown in the query drawer, and asking
for a hint opens that drawer. That is the honest Relate showcase: the graph
supplies the seating, the social edges and the evidence; the ranking is a pure
function over a snapshot, because that is what the measurements said to do.

Decisions kept from the planning session: rank in JS, mode-aware, suggest only.
Added by measurement: no temporary write to verify (the mirror's equality is
tested instead). Still open from this bet: a "best possible score" per level.

### 3. Fix the spatial layer so the cascade reads spatially
`roundTableLayout()` currently makes every table `NEAR` every other, so wave-2
"spillover to a neighbouring table" is meaningless on the 40-guest showpiece.
Make `NEAR` reflect **actual proximity** (distance threshold in the room's
x/y layout) — a real graph relationship derived from geometry. Then wave 2 is
a genuine spatial reveal: trouble crosses the room to the next table. Bonus:
the room has a head table and the spatial graph is no longer a clique, which
makes graph traversals more interesting to show judges. Verify the wave-2
query still produces incidents with the new topology.

### 4. Make the cascade a puzzle you can win, not just a cutscene
Right now you press Start and watch. Add stakes and agency:
- **A goal / par.** Each level states a target: "keep total drama ≤ N" or
  "no spillover". The morning-after screen says whether you won and shows the
  gap to par. Give a star rating (0–3) that feeds a level-select progress map.
- **Traits that matter.** `peacemaker` / `gossip` / `hothead` are already in
  the schema but ignored. Wire them into the wave queries: a peacemaker seated
  between feuding parties dampens severity; a gossip extends spillover; a
  hothead raises it. This is the "relationships two hops away" thesis made
  mechanical, and it gives the player a reason to care who sits *between* whom,
  not just who is adjacent.
- **Reception as a planning tool.** Let the player preview "tension" on the
  strings before committing (a faint heat overlay from the rule matches), so
  the cascade is predictable — the #1 design risk Fable flagged. Predictability
  is what makes it a puzzle.
- **Morning-after gossip column** generated from the incident chain (templates
  first; LLM optional and last-to-cut). Each incident's "why" is clickable and
  shows the `TRIGGERED` chain, already built.

### 5. Planner mode — the usefulness story (20 pts)
The contest asks for "a real problem for an intended user". Planner mode makes
the toy a tool:
- **CSV import** of a real guest list + relationships (parsed in JS, bound via
  parameters; WASM has no `LOAD CSV`). Two files: `guests.csv` (id,name,side,
  traits,bio) and `pairs.csv` (a,b,type). This directly reuses `Wedding`.
- **Auto-seat** (greedy + swap search) scored by the same rules — reuse the
  hint's candidate-swap query so auto-seat and hint share one brain.
- **Export** the chart as CSV / a printable seating plan, and **export the
  Relate store** (`.rl` or a Cypher seed script) so a real planner can keep the
  graph. This is where "what connects to what" becomes genuinely useful.
- Keep it clearly separated from the game: a mode toggle, not a hidden feature.
  The README (tomorrow) will lead with it.

## Levels / progression

Three hand-tuned or seeded weddings, escalating the thesis:
1. **Tutorial (8)** — one obvious feud, one obvious fix. Teaches tap-to-seat
   and shows one two-hop cascade (already planted).
2. **Mid (16)** — several conflicts, a split couple, a jealousy triangle, a
   peacemaker who must be placed *between* two rivals. Goal: zero spillover.
3. **Showpiece (40)** — a dense graph where greedy local fixes lose; the
   player needs the hint + tension preview. Goal: drama under par.

Plus a **daily seeded wedding** (seed = date) with a shareable seed code —
cheap to build (generator already deterministic), high replay value, fits
"deterministic" and gives the video a fresh hook.

Add a lightweight **progress map** on the level picker (stars per level, stored
in `localStorage` — this is legitimately *not* game state, just session
metadata, so it doesn't violate "the graph is the only state").

## Fun / first impressions (the game *is* a game)

- **Wedding-reception theming** (user request): palette (ivory, blush, gold),
  serif display type, table linens, place-card name labels instead of initials,
  confetti-free but warm. Relationship strings as coloured ribbons. The
  reception overlay (a toast, a string quartet) rather than a debug panel.
  **Superseded Dec 8 by `VISUAL_REVIEW.md`** ("The Toy Reception"): the palette,
  type and line language changed, place cards carry generated portraits, and the
  user overrode "confetti-free" — confetti fires on the results when the goal is
  met, and synthesized sound effects (off by default, no music) were added.
- **Micro-interactions**: a soft "clink" on a good pairing, a string that
  *tightens* when drama rises, the cascade caption as a gossip headline,
  a gentle score ticker. All honour `prefers-reduced-motion`.
  **Shipped:** the clink and its companions are synthesized (Web Audio), the
  score pops, tokens drop, and floating +/− chips show each move's effect.
- **A two-minute video** that shows: drag a feuding pair apart → live score
  recovers → Start the reception → one crisp two-hop "why" moment → win.
  (Video is submission polish — tomorrow — but the game must be video-ready by
  then.)

## Relate showcase (the 30-pt criterion)

Deliberate, judge-visible uses of the graph, all in the query drawer:
- Two **overlaid graphs** (social + spatial) matched in one pattern — the core
  mechanic, not just storage.
- **Variable-length / quantified paths** for why-chains (already used).
- **Subquery expressions** (`CALL { … }`, `COLLECT`, `COUNT {}`) for the unified
  score and the hint.
- **Writing consequences back into the graph** (Incidents, TRIGGERED,
  INVOLVES roles) and letting the player *write* to it (SITS_IN).
- **A persistent `.rl` store** committed (already built) + an export path.
- A **"query drawer"** that shows the actual Cypher behind every score line,
  hint, and wave, with timings from the envelope (`elapsed_ms`) — a live
  engine-room that is earned, not decorative.

## Build order (ambitious but coherent — one agent, fast)

1. **Unified score** (bet 1) + tests. Highest impact, unblocks everything.
2. **Spatial NEAR fix** (bet 3) + wave-2 re-verification.
3. **Traits in the waves + tension preview** (bet 4) — the thesis mechanic.
4. **Goals / par / stars / win state** (bet 4) — makes it a game.
5. **Hint as a Cypher query** (bet 2) — shares the score's brain.
6. **Planner mode** (bet 5) — the usefulness story.
7. **Daily seed + progress map + gossip column** — replay value.
8. **Theming + micro-interactions** — fun, first impressions.
9. *(Tomorrow)* README, topic tag, license, AI-use statement, video, final
   `.rl` stores, submission.

Each step keeps: one serialized controller, revision tokens, stable DOM nodes,
headless WASM tests + Playwright browser tests green. No step is allowed to
introduce a second source of truth or a nondeterministic result.

## Explicitly out of scope (per Fable's cut order, still valid)

LLM-generated bios/gossip beyond templates; a backend/server; a bundler; a
framework; OPFS as a requirement; the model-only fallback game "Talk Me
Through It"; anything requiring an API key.

## Resolved decisions (user + Sol/Kimi consult, Dec 8)

1. **Hint shows its Cypher** — the "Ask the planner" swap suggestion is an
   inspectable query sharing the score's brain. (User: "Cypher hint sounds good.")
2. **Goal framing: MINIMISE drama is the sensible default**, plus a comedy
   "maximise drama" mode. (User: "Fun idea! Minimize should be the sensible
   default, but 'let it burn' is worth including.") Modes: default
   **"Happily Ever After"**, comedy **"Let It Burn"**. Consultants suggested a
   tamer comedy name on violence-adjacency grounds; **user overruled** — "let it
   burn" stays, with the rule that it is a clear METAPHOR and we depict NO
   fire/violence. See `VISUAL_IDENTITY.md`.
3. **Traits VISIBLE as place-card seals/badges** (user agreed visible). Design
   critiqued by both consultants: NOT 8px heraldic pips (too small at 40
   guests) but 12px silhouettes + written names, icon+hue never color-alone.
   See `VISUAL_IDENTITY.md` § Trait badges.
4. **FULL visual identity** (user: "Full visual identity"). Complete art
   direction + microcopy from Sol + Kimi is in `VISUAL_IDENTITY.md`: "The
   Ribbon Chart" — linen seating chart, place cards + wax seals, embroidered
   ribbons as the social graph, evergreen/gold/mulberry palette, The Place Card
   Post results newspaper, two-day cut order.

**Judges' material (user is undecided video vs screenshots + playable demo):**
both consultants independently recommended **working demo link + screenshots
FIRST, add a short ~75–90s video only after that path is reliable** (Relate's
query inspection is the differentiator and judges can verify it themselves).
Consolidated 6-frame screenshot set in `VISUAL_IDENTITY.md`. Not yet a final
decision from the user — leave the option open, but bias toward demo-first.

## Open questions for the user (remaining)

1. Final call on **video vs demo+screenshots** — leaning demo-first per both
   consultants, with a short video if time permits and the rules allow both.
2. Palette: I picked **Kimi's evergreen/gold/mulberry** over Sol's
   "stationery & brass" (both are in `VISUAL_IDENTITY.md`). Easy to swap if you
   prefer the brass/ink look.
3. Typography: I picked **self-hosting Source Serif 4** (OFL, committed, no
   network) over Sol's "use installed-font stacks only". Confirm that committing
   two WOFF2 files is acceptable.

**Voice principle (user, Dec 8):** *metaphors for human verbal conflict are fine
as long as it's clear they are metaphors.* "Let It Burn", "sparks", "icy toasts",
"the room froze" are fine as language; what's off-limits is depicting
violence/fire or a literal threat. The contest rule bars violent CONTENT, not
figurative speech. This is the standing rule for all microcopy.
