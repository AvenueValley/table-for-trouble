# Front-end & visual design — handoff note

**Purpose:** a self-contained brief for other agents reviewing the visuals. The
user's read: the UI is now properly *themed* ("not just corporate white") but
**looks fairly serious and not very game-like — "like a real wedding planner."**
They want ideas for making it feel like a GAME. They explicitly floated
**thicker lines** as one possible move. Scope: **front end and visual design
decisions only.** Do not change the graph model, the cascade logic, the rules,
the controller, or the build.

**State at handoff:** HEAD `178d529` (Dec 8). Working tree clean. Everything
green: `make build`, `make check`, `make lint`, `make test` (63/63 headless WASM
tests), `node spike/browser-smoke.mjs` (39/39 Playwright browser tests). Two
screenshots of the CURRENT look: `spike/ui-screenshot.png` (seating, 16 guests)
and `spike/cascade-screenshot.png` (an active reception beat, 8 guests). Look at
those first — they are the thing being reviewed.

---

## 1. The diagnosis to work from

The current identity is **deliberately restrained wedding stationery**: serif
type, hairline rules, a muted evergreen/gold/mulberry palette, fine ribbons
(~2.6–3.4px), small place cards, tiny trait seals (~9–14px), and mostly static,
low-contrast micro-interactions. That restraint is exactly what reads "serious /
real planner tool" rather than "game". The whole design came from two consultants
(Sol + Kimi) who optimized for *tasteful stationery* + accessibility + "the
graph is the wedding object". The user now wants a second opinion that biases
toward **playfulness, chunkiness, clarity, and game feel** — while keeping the
wedding theme. These are not contradictory: think cozy wedding *game* (think
`Overcooked`, `Wedding Dash`, a cozy puzzle, a board game come to life), not a
stationery catalogue.

The single most useful lever the user named: **thicker lines** (ribbons, table
rims, seat rings, place-card outlines). Other levers worth considering: bigger
tokens and type, higher saturation / warmer palette, chunkier rounded shapes,
stronger depth (shadows, layered paper, drop shadows), playful illustration
(florals, confetti-of-paper, bunting, cake, a mascot), more emphatic
micro-interactions (squash/stretch, a satisfying "clink", a score that pops),
and a clearly game-like HUD (big score, goals, stars, level map). Consultants'
advice to *avoid* (still valid): no true-crime corkboard, no violence/fire
imagery, no alcohol, no colour-alone encoding, no breaking the no-network /
no-CDN / reduced-motion / stable-DOM rules.

**Key tension to resolve honestly:** thicker/bolder lines must NOT destroy the
**redundant ribbon encoding** (7 relationship types distinguished by BOTH colour
AND dash/width/marker/arrow) — that is an accessibility requirement AND the
Relate showcase. If you thicken ribbons, keep (or strengthen) the dash patterns
and arrowheads; at 40 guests the web of lines must stay legible, not become
soup. Propose concrete trade-offs, don't just say "make it bolder".

---

## 2. What the front end is (architecture — do not break)

- **Stack:** vanilla TypeScript (no framework, no bundler), `tsc 7` (NodeNext)
  emits plain ESM `.js` into `build/`; GNU Make copies them to `public/app/`;
  the browser loads them as static ES modules. Oxlint for lint. Relate itself
  runs as WebAssembly in a dedicated **module Web Worker**, loaded at runtime
  from untouched static files in `public/relate/` — a bundler MUST NOT touch
  those (their relative imports break). See `DESIGN.md` §3/§7, `LOG.md` D1/D8/D9.
- **The graph is the ONLY game state.** The UI renders from query results; there
  is no parallel JS copy of guests/seating. `src/ui/controller.ts` is the single
  place that mutates state (a serialized action queue + revision token + a
  cancellable replay controller). `src/ui/queries.ts` + `src/ui/cascade.ts` hold
  all Cypher. **Don't add a second source of truth.**
- **Stable DOM nodes.** `src/ui/render.ts` `buildRoom()` builds the SVG room
  ONCE per level; `patchRoom()` / `patchReception()` only patch attributes and
  classes. NEVER `innerHTML` the board — it destroys pointer capture, animation
  targets, and is an injection hazard. All decor lives in shared `<defs>` or as
  child nodes with `pointer-events:none`; the outer `g.seat[data-seat-id]` and
  `g.guest-token[data-guest-id]` groups are the interactive hit targets (each
  token has an explicit transparent `.token-hit` rect so it wins over the seat
  circle beneath — this was a real bug we fixed; don't regress it).
- **Input:** Pointer Events drag (ghost in `#drag-layer`, outside the rendered
  tree; `setPointerCapture` only after a movement threshold, NOT on
  `pointerdown`, because capturing early retargets the click to `<body>`), plus
  tap-to-seat, keyboard (Enter/Space/Esc), right-click to unseat. All handled by
  delegation on stable containers in `src/main.ts`. **Seating is frozen during
  the reception** (`seatingLocked()`); freeze keyboard as well as pointer.
- **Self-hosted font:** `public/fonts/tft-serif-{regular,bold,italic}.woff2` are
  subsetted Source Serif 4 renamed "TFT Serif" (OFL compliance — the Reserved
  Font Name "Source" must NOT reappear in the family name). `OFL.txt` is
  committed. `@font-face` in `public/style.css` with Georgia fallback.
  `scripts/serve.js` serves `.woff2` as `font/woff2`. No webfonts, no CDN, no
  network after load. If you swap the display face, keep it self-hosted + OFL
  (or use an installed-font stack) and commit the license.
- **Voice/microcopy:** centralized in `src/ui/copy.ts`. Voice = "a wedding
  planner who writes a discreet society column". **Keep "Seating score" (signed,
  live) separate from "Reception drama" (nonnegative, judged vs a goal).**
  "Let It Burn" is the comedy mode name (a metaphor — NEVER depict fire).
  Terms to avoid: enemy, kill, target, destroy, all alcohol. Metaphors for
  verbal conflict are fine as long as clearly metaphorical (user's rule).
  If you propose game-ier copy, keep it in this voice and put it in `copy.ts`.

### Files a visual redesign will touch
- `public/style.css` — the entire visual system (palette tokens, `@font-face`,
  textures, all component styles, dark mode, `data-goal` mode shift, reduced
  motion, responsive grid). ONE file.
- `src/ui/render.ts` — SVG art: `buildDefs()` (linen `<pattern>`, arrow markers,
  trait-seal `<symbol>`s), `buildToken()` (folded place card, wax seal, trait
  badge), `sprig()` (table centrepiece), table/seat/ribbon/halo geometry.
  Constants at top: `SEAT_R=20`, `TABLE_R=66`, `RING=96`, `CARD_W=44`,
  `CARD_H=24`. **These are the "thicker lines / chunkier shapes" levers.**
- `public/index.html` — masthead, legends, reception panel, full-width "Behind
  the chart" drawer.
- `src/ui/copy.ts` — all strings (if the game-feel needs new HUD labels).
- `src/main.ts` — `applyStaticCopy()`, `buildLegends()` (SVG ribbon samples),
  `renderReception()` (newspaper results), status strings.

### Files NOT to touch for a visual review
`src/db/*`, `src/rules.ts`, `src/schema.ts`, `src/levels.ts`, `src/gen.ts`,
`src/ui/queries.ts`, `src/ui/controller.ts`, `src/ui/cascade.ts` (except
possibly caption tone, but that's voice, not visuals), `Makefile`,
`scripts/serve.js` (unless adding a MIME type), `tests/*`.

---

## 3. The exact current visual values (so proposals are concrete)

Palette (light / dark), `public/style.css`:
- bg `#F2E9DA` / `#121A17`; panel `#FFFCF5` / `#222B27`; linen `#F4E7D2` / `#2A332C`;
  ink `#292D29` / `#F3EDDF`; muted `#69675F` / `#B8B1A4`; line `#CDBD9F` / `#5B6259`.
- venue evergreen `#183F39`→`#254F45`; accent `#315E53` / dark `#8FB8A5`;
  gold `#A5762A`, gold-light `#D8BC78`, gold-ink `#765019`.
- drama `#A33B2E`, joy `#256C55`, bride mulberry `#92536F`, groom slate `#426A8C`.
- 7 ribbon inks: feud `#A33B2E`, ex `#B56224`, friends `#24705A`, family `#1D6678`,
  partner `#704B83`, owes `#806019`, crush `#92527B` (dark variants at line ~104).
- `data-goal="let-it-burn"` swaps only editorial furniture (`--editorial:
  #743F63`, trim `#B06936`); relationship colours NEVER change.

Stroke weights / geometry (the "serious" part):
- ribbons `.string` base `stroke-width: 2.6`, per-type 2.2–3.4px, dashes
  `10 5` / `2 4` / `8 4 1 4` / `1 5`, `vector-effect: non-scaling-stroke`.
- tables `stroke-width: 2.5`, hem 1px dashed; `near-link` 1.2px `2 7` at
  opacity .35; seats outer 1.5px, inner rim 1px; place-card outline 1px;
  wax seal 1px; spotlight lit ribbon 5px + a 7px halo.
- Type: title `clamp(1.7rem,3.4vw,2.6rem)`, h2 `1.25rem`, `.token-label` **9px**,
  `.table-label` **11px**, `.seat-label` 9px, caption `1.12rem` italic.
- Shapes: `.panel` radius `.6rem`; lobby chips radius `.35rem`; buttons `.35rem`.
  Everything is small, fine, and quiet.

Cascade spotlight dimming (keep the lit ribbon readable if you change it):
tables `.3` / active-table 1, seats `.32`, tokens `.32` / beat-guest 1,
strings `.1` / beat-string 1, near `.12`; active token ring 3.5px drama red.
`.board.frozen { opacity: 1 }` — the frozen board must not dim the spotlight.

Micro-interactions (all `@media (prefers-reduced-motion: no-preference)` gated):
chip lifts 1px, `.token-art` lifts 2px on select, active ribbon fade 150ms,
new beat card fades/rises 3px (`.beat-card.is-new`, toggled ONLY on beat change).
No loops, no confetti, no dash animation, no number counting.

---

## 4. The constraints any proposal must satisfy (hard)

1. **Static offline site.** No CDN, no Google Fonts, no external images (all
   SVG/CSS drawn in-code), no network after load, works in a judge's browser.
   Deterministic (seeded levels, ordered query results) — needed for the demo
   video/screenshots.
2. **No bundler / no framework.** Plain `tsc`→ESM + Make. (A vendored lib is
   possible but must be committed as static ESM + license; prefer CSS/SVG.)
3. **Stable DOM nodes.** Patch, never `innerHTML` the board; keep the outer
   `g.seat[...]` / `g.guest-token[...]` groups as hit targets, decor
   `pointer-events:none`, ghost outside the render tree, nested `.token-art` for
   transforms (a CSS transform on the outer positioned `<g>` overrides its
   placement transform — a bug we already hit).
4. **Accessible / not colour-alone.** Keep the redundant ribbon encoding
   (colour + dash/width/marker/arrow), a visible "Read the ribbons" legend,
   meaningful focus states, `prefers-reduced-motion`, `prefers-color-scheme`
   dark tokens (replace hardcoded fills if you retokenize). Hit targets ≥ ~24px
   where interactive; at 40 guests / phone size keep seats selectable (a text
   seat picker is an acceptable fallback).
5. **Content rules.** No violence, no fire depiction, no alcohol, no
   defamation. Fictional guests. "Kind humor": walkouts, icy toasts, tearful
   speeches. The "Let It Burn" name is a sanctioned metaphor only.
6. **Keep the copy system.** All strings in `src/ui/copy.ts`; keep
   score/drama separate.
7. **Keep the tested interaction surface.** The 39 Playwright assertions use
   these selectors — they must stay valid (or the test must be updated
   alongside): `#game-title`, `#game-subtitle`, `.crest-mark`, `#status`,
   `g.seat[data-seat-id]`, `g.seat[data-seat-id="s5"] .seat-circle`,
   `.guest-token[data-guest-id="g1"]`, `.guest-token[data-seat-id="s3"]`,
   `.guest-token.seated`, `.guest-token.beat-guest`, `.lobby-chip`,
   `.string-layer .string`, `.trait-badge`, `#linen`,
   `#ribbon-legend-rows .legend-row` (expects exactly 7),
   `#trait-legend-rows .trait-legend-row` (expects exactly 3),
   `#room-title`, `#total-score`, `#reception-controls`, `#start-reception`,
   `#beat .beat-card`, `#beat .beat-count`, `#why-panel .why-node`,
   `#results .stat`, `svg.room.reception-active`, `#level-select`.
   Also: `document.fonts.check('16px "TFT Serif"')` must stay true.
8. **Verification after ANY change:** `make build && make check && make lint &&
   make test` (63/63) and `node spike/browser-smoke.mjs` (39/39, zero console
   errors). `make dev` serves at `http://localhost:8000` (user changed the
   default from 8080). Screenshot at a consistent viewport after
   `document.fonts.ready`.

---

## 5. Decisions already made (context, not up for re-litigation unless you argue)

- Front-end stack = vanilla TS + SVG + Pointer Events, no framework/bundler
  (Sol + Kimi consult; `LOG.md` D13/D14). Kimi's concern (hand-patching panels
  could grow into a hand-rolled renderer) is the accepted trade-off; switching
  to Preact+htm is possible but out of scope for a *visual* review.
- Motif = **"The Ribbon Chart"** (rejected the corkboard/red-string detective
  look). Relationships as ribbons between place cards; the graph IS the wedding
  object. If you think a different motif is more game-like, argue it — but keep
  the two overlaid graphs legible (it's the 30-pt Relate criterion).
- Palette = Kimi's evergreen/gold/mulberry (over Sol's "stationery & brass");
  self-hosted serif (over Sol's installed-stacks-only). These are exactly the
  choices that produced the "serious" look — a more saturated / warmer / higher-
  contrast palette is a legitimate thing to propose.
- Trait badges = 12px silhouettes + written names (both consultants rejected
  an 8px heraldic pip), icon+hue never colour-alone. Names: The Dove /
  The Grapevine / The Tempest. Mechanic descriptions are **hidden until the
  traits are wired into the waves** (Bet 4) — don't show unimplemented promises.
- Results = "The Place Card Post" newspaper; win/lose headlines, stars, and
  the "Let It Burn" toggle UI are **deferred to Bet 4** (need goals/par).
- Judges' material: user is undecided video vs screenshots + playable demo;
  both consultants recommended demo-link + screenshots first. 4–6 frame
  screenshot set in `VISUAL_IDENTITY.md`.

---

## 6. What we want back from the review

Concrete, opinionated proposals for making it **feel like a game**, e.g.:
- A specific "chunky" direction with real numbers: ribbon widths, table rims,
  seat/token radii, place-card size, type scale, corner radii, shadow depths.
- Palette shifts (more saturation? warmer? higher contrast? a playful accent?)
  with exact hexes and dark-mode counterparts — without losing the redundant
  ribbon encoding or dark mode.
- Playful illustration / motif ideas that stay wedding-themed and cheap to draw
  for up to 40 guests (florals, bunting, string lights, cake, a mascot, paper
  confetti, a board-game board). Which layers do they go in?
- Micro-interaction / game-feel ideas (squash-stretch, a satisfying clink,
  score pop, confetti-on-win, hover states) that still honour reduced-motion and
  stay deterministic for screenshots.
- A clearly game-like HUD (big score, goal/brief, stars, level map) that fits
  the existing grid without covering seats.
- Explicitly: **what to keep** (so we don't lose the theme or the Relate
  showcase) and **what to change first** (highest impact for lowest risk).
- Any accessibility / legibility risks introduced by thicker lines, especially
  at the 40-guest showpiece and in the dimmed cascade spotlight.

Where the existing docs are: `DESIGN.md` (technical spec), `VISUAL_IDENTITY.md`
(art-direction + voice spec from the consult), `GAMEPLAN.md` (game plan),
`LOG.md` (decisions D1–D18 + milestones + TODO), `FRONTEND_HANDOFF.md` (this).
