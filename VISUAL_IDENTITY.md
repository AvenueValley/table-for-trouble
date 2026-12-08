# Table for Trouble — visual identity & voice spec

**Status:** decided design from the Sol + Kimi consult (Dec 8), to implement as
part of the full visual identity. `GAMEPLAN.md` is the game plan; this is the
art-direction + microcopy spec. Living document.

## The one decision both consultants agreed on (and I accept)

**Reject the corkboard / red-string detective motif.** It reads true-crime and
conspiracy, which fights the kind/cozy tone and the contest's no-violence rule.
The signature visual idea instead: **a linen seating chart where the graph IS
the wedding object** — folded place cards pinned with wax seals, tables as linen
+ charger plates, and relationships as embroidered **ribbons** running between
the place cards. During the reception the chart dims and the responsible ribbon
(and its two-hop chain) becomes a society-columnist's "paper trail".

- Sol's phrasing: "ribbons on a linen plan"; "The Ribbon Chart".
- Kimi's phrasing: "a living linen seating chart"; "The Place Card Post" for the
  results newspaper.
- Both: keep the tested 3-column grid (room dominant), NO full-bleed overlays
  (they break seat hit-testing/drag/keyboard), NO innerHTML of the board (stable
  SVG nodes, patched not rebuilt), all decor in SVG `<defs>` + child nodes with
  `pointer-events: none`.

## Player-facing language (Sol is the authority here; Kimi corroborated)

**Voice:** an unflappable wedding planner who also writes a discreet society
column. Wit in the observations, not the buttons. Laugh at social choreography
(careful hellos, long silences, unscheduled speeches), never at guests. Plain
about rules. One joke per caption, then stop. Concrete wedding nouns: place
cards, ribbons, bread baskets, dessert, napkins, cake.

**Two things both flagged as critical:**
1. **Keep "Seating score" (signed, live arrangement read) SEPARATE from
   "Reception drama" (nonnegative total from the cascade, judged vs the goal).**
   Never conflate them; never write "−4 drama". Positive seating points stay
   good in BOTH modes.
2. **Keep "let it burn"** for the comedy mode name. Both consultants advised
   replacing it as fire/violence-adjacent, but the USER overruled (Dec 8):
   "'worth a headline' is weak compared to 'let it burn'... nobody is going to
   flag 'let it burn' for violence if we don't show actual violence." Decision:
   **use "Let It Burn"**, and honor the consultants' underlying concern by
   showing NO fire, flames, or violent imagery anywhere — it is purely a
   metaphor for "seat for maximum gossip". Still replace the generic
   "Sparks fly"/"Live sparks"/"It spreads" wave/side-panel labels (fire/epidemic/
   generic, weak), but the MODE name stays. Toggle: "Let It Burn" /
   "Return to Happily Ever After".

**Terms to AVOID in all other copy/content:** enemy/enemies, kill, shots, target,
destroy, and ALL alcohol (champagne, wine, bar, drunk, hangover). No violent
or defamatory content, no actual fire/flame imagery (see trait badge icons —
both consultants rejected a flame for that reason). "Toast" is fine — it's the
speech, not the drink. "Let It Burn" is the sanctioned exception: a metaphor,
never depicted.

### Exact strings (consolidated; Sol primary, Kimi where richer)

| Where | String |
| --- | --- |
| Title | **Table for Trouble** |
| Subtitle | **Every place card has a past.** (Kimi) — alt Sol: "Seat the guests. Mind the history." |
| How to play | "Pick a guest, then a seat — or drag their place card. Follow the ribbons to see who has history." |
| Level picker | "Choose a wedding" |
| Levels | "The Intimate Wedding · 8" / "The Complicated Cousins · 16" / "The Society Wedding · 40" (Kimi) — alt Sol: "The Family / Garden / Grand Reception". Pick Kimi's (more character). |
| Lobby heading | "Awaiting seats" / "{count} unseated"; empty: "Everyone has a seat." |
| Room heading | "The seating chart" |
| Side panel | "Planner's notes" (Kimi) / "Seating notes" (Sol). Pick **"Planner's notes"**. |
| Relationship legend | "Read the ribbons" |
| Trait legend | "Guest personalities" |
| Live number | "Seating score" (signed, e.g. "+12" / "−4") |
 | Rule row | "−4 · Old feud — Ada and Cleo are side by side at Table 1." |
| Score badge | "Seating score +12" |

**7 ribbons** (short label + one-line description; direction matters for OWES/CRUSH_ON):

| Type | Label | Description |
| --- | --- | --- |
| FEUDS_WITH | Old feud | "{a} and {b} have an old disagreement and would prefer a little space." |
| EX_OF | Former couple | "{a} and {b} used to be together. They now make separate plans." |
| FRIENDS_WITH | Friends | "{a} and {b} are glad to see a familiar face." |
| FAMILY_OF | Family | "Shared history, whether they asked for it or not." |
| PARTNER_OF | Partners | "They arrived together and would prefer adjacent chairs." |
| OWES | Owes a favour | "{a} owes {b}. This may not be the evening to bring it up." (directed) |
| CRUSH_ON | Quiet crush | "{a} has a soft spot for {b}. Whether {b} knows is another matter." (directed) |

**3 traits** — both agreed to RENAME with wedding-voiced nouns, keep schema enums:

| Enum | Player name (Kimi) | Sol alt | Mechanic (only show once implemented) |
| --- | --- | --- | --- |
| peacemaker | **The Dove** | Diplomat | "Softens drama when seated between two guests in a feud." |
| gossip | **The Grapevine** | Correspondent | "Carries one incident to an extra nearby table." |
| hothead | **The Tempest** | Live Wire | "Adds drama to an incident they help trigger." |

Pick Kimi's names (more character, all avoid fire). **Important honesty rule
from both:** do NOT show mechanic descriptions or trait-aware captions until the
traits are actually wired into the wave queries and tested (Bet 4). Ship the
names/legend first; gate the mechanic lines behind implementation.

**3 waves** — pick Kimi's (more wedding-specific, no fire):
- Wave 0: **The First Icy Toast** (Sol alt: "At the Place Cards")
- Wave 1: **The Tables Take Sides** (Sol alt: "Across the Tables")
- Wave 2: **By Dessert, Everyone Knows** (Sol alt: "By the Farewells")

**Caption templates** (template registry keyed by incident kind; wave is a
heading; only reference evidence actually in the row — never invent allies or
traits):
- Wave 0 feud: "At Table {t}, {a} and {b} turned one careful hello into a very long silence." (Kimi)
- Wave 0 exes: "{a} and {b} shared a table, a bread basket, and absolutely no eye contact."
- Wave 0 split couple: "{a} is at {tA}; {b} is at {tB}. The partners had rather hoped to sit together." (Sol)
- Wave 1: "Word of {shortPrior} reached {c}, who took notice." — only "took {ally}'s side" if the row names an ally. `{shortPrior}` is a short phrase (e.g. "Imani's remark"), NEVER a pasted prior caption (Sol).
- Wave 2: "By dessert, the seating at {t} was still the subject of conversation." (Kimi/Sol merged)
- Keep the mechanical line SEPARATE: "+3 drama · Incident 2 of 6 · Table 4" (Kimi).

**Results** — pick Kimi's newspaper identity, Sol's labels:
- Masthead: **THE PLACE CARD POST** / "THE MORNING AFTER · FINAL EDITION" / "*All the seating that's fit to print.*" (Kimi). Sol alt: "The Morning Edition".
- Labels: "Incidents reported", "Reception drama", "Seating score", "Goal", per-wave counts ("The First Icy Toast · {n}", etc.), "Brief met." / "Brief not met.", "Stars: {n} of 3", goal gap.
- Default win: "Hardly a Raised Eyebrow" / lose: "The Place Cards Have Some Explaining to Do" (Kimi). Sol win: "A beautifully uneventful evening."
- Comedy win: "Tomorrow's Column Writes Itself" / lose: "A Lovely Day, but a Very Thin Column" (Kimi).
- Zero incidents: "Not so much as a raised eyebrow. A triumph of place-card diplomacy."
- Stars: "3 of 3 — Place-card perfection" / "2 of 3 — Goal met" / "1 of 3 — A lively reception" / "0 of 3 — Back to the seating chart". Decorative stars `aria-hidden`, textual rating for SR.
- Help text: "Seating score is signed and evaluates the arrangement. Reception drama starts at zero and counts what happened after the reception began."

**Goal modes:**
- Default: **Happily Ever After** — "Finish with reception drama at or below {goal}. A quiet room is a triumph." Goal: "{goal} drama or less."
- Comedy: **Let It Burn** — "Seat for more drama. Give tomorrow's column something to print." (User keeps the punchier name; metaphor only, no fire depicted.) Goal: "at least {goal} drama."
- Toggle: "Let It Burn" / "Return to Happily Ever After". Label the group "Reception brief".
- Use separate progress keys per mode so a "Let It Burn" run can't earn quiet-reception progress.

**General voice rule (user, Dec 8):** *metaphors for human verbal conflict are
fine as long as it's clear they are metaphors.* So "let it burn", "sparks",
"icy toasts", "a very long silence", "the room froze" etc. are all acceptable
AS LANGUAGE. What stays off-limits is DEPICTING violence/fire (flame icons,
scorch effects, actual injury) and anything that reads as a literal threat.
The contest rule bars violent CONTENT, not figurative speech. Keep the tone
clearly playful/figurative so no reasonable reader sees a literal threat.

**Controls** (consolidated, prefer Kimi's warmth + Sol's precision):
- "Begin the reception" / "Open the reception" → pick **"Begin the reception"**
- "Play" / "Pause" (Sol) — keep these plain; Sol: wit in observations, not buttons
- "Next incident ›" / "Read the morning after ››"
- "Trace this incident" (Kimi) / "Why this happened" (Sol) → pick **"Trace this incident"**, panel heading "The paper trail" / "How it happened" → pick **"The paper trail"**
- "← Adjust the place cards" (Kimi) / "← Back to seating" (Sol) → pick **"← Adjust the place cards"**
- Hint: **"Ask the planner"** (Kimi), result "Try swapping {a} and {b}. Seating score: {before} → {after}." (must be improving for the criterion it claims; don't advertise reception projection until the evaluator supports it — Sol)
- Query drawer: **"Behind the chart · Cypher & timings"**, intro "The Cypher queries Relate runs for this seating chart.", groups "Seating rules"/"Swap suggestion"/"Reception queries", detail "Cypher"/"Result rows"/"Query time: {ms} ms"
- Planner: **"Planner's desk"**, intro "Bring your own guest list and connections. Leave with a seating chart.", actions "Import guest list (CSV)", "Import relationships (CSV)", "Suggest a seating plan", "Download seating chart (CSV)", "Print seating chart", "Export Relate graph"

**Status/empty/error** (both, in-voice): "Unfolding the seating chart…", "Laying the place cards…", "Consulting the guest list…", "The venue is ready. {n} guests are waiting in the lobby.", "The seating chart hit a snag. Try this wedding again.", "The graph engine could not open the venue. Reload the page to try again.", "No seating notes yet…", "No ribbons to show between seated guests yet.", "None of the swaps checked improved the seating score.", "Seat at least two guests to ask for a swap." Keep real error detail in the technical drawer, not the witty status line.

**Move the technical line** "The graph is the game state" OUT of the player subtitle into the query drawer (Kimi). Judges find it in the engine room.

## Visual identity (consolidated)

### Palette — two strong proposals, pick ONE

**Sol: "stationery & brass"** — cream linen, ink-blue type, brass trim. Rejects
pink/purple. Outer #F1E8D9, panel #FFF9EE, linen #F4E7D2, ink #263644,
muted #655B51, line #CBB99C, brass accent #805B25, foil #C49A55,
drama #963A44, joy #356349, bride #9F506B, groom #416581. Dark: bg #201C19,
panel #2B2521, ink #F6EBDD, accent #E1B976, etc.

**Kimi: "evergreen, linen, antique gold, mulberry"** — evergreen primary
#315E53 / venue #183F39, gold #A5762A, drama #A33B2E, joy #256C55,
bride mulberry #92536F, groom slate #426A8C, bg #F2E9DA, panel #FFFCF5,
ink #292D29. Full dark tokens. Evergreen masthead with gold-foil title.

**Decision: Kimi's evergreen+gold+mulberry palette**, with Sol's brass/foil
values folded in for trim. Reason: evergreen reads "wedding/reception" (garden
wedding, foliage) far more than "generic dashboard" or "Valentine's"; the
evergreen masthead is a stronger, more memorable first impression than Sol's
plain ink title; and it has a complete dark-mode token set. Sol's "no pink/purple
primary" wisdom is honored (rose is one accent, not the theme). Replace ALL
hardcoded light fills (#eee7dc, #fbf8f4, #f6f1e9, etc.) with semantic tokens
or dark mode stays broken (both flagged this).

### Relationship ribbons — redundant encoding (colorblind + spotlight safe)
Both gave a 7-type table with color + dash/width/marker. Consolidate (exact
values from Sol, structure from Kimi): use `vector-effect="non-scaling-stroke"`,
arrow markers in one shared `<defs>`, midpoint marks via `<use>`, open arrow for
OWES (toward the owed), filled arrow for CRUSH_ON (toward the admired), dashes
per type. A visible "Read the ribbons" legend repeats every pattern. `NEAR` is
NOT a social relationship — render as a faint pencil sightline (Kimi: #B9AB90,
1.2px, `2 7` dash, opacity .35), emphasized only during spatial spillover.
Selecting a guest reveals a TEXT list of their relationships (accessibility:
never color/dash alone). 40 guests: no per-edge text labels.

### Objects (map onto existing SVG layers, keep stable nodes)
- `.table`: linen circle (keep r), inset circle at r−5 with dashed hem `2 3`,
  ivory→linen fill, one tiny 3-leaf sprig, table number in serif small-caps
  ("TABLE TWO"). Shared `<defs>` pattern (Kimi's `<pattern id="linen">` 6×6),
  NO per-table turbulence filters (Kimi: slow, looks dirty).
- `.seat`: charger plate — outer ring at r, inner ring at ~.72r (Kim: r=15 outer,
  r=11 inner), gold rim, dashed rim + centered `+` when empty/valid, keyboard
  focus ring 3px. Keep the existing 44px hit target — don't shrink to the paint.
- `.guest-token`: folded place card (~50×22 or Kimi's 44×24 rect, rx=3) with a
  3-unit fold band + brass pin dot; reuse the existing circle as a wax seal;
  first name, fall back to 2-letter monogram at 40 guests; full name in `<title>`
  + selection text + lobby. Selected lift applies to a NESTED `.token-art`, not
  the outer positioned `<g>` (Kimi's important catch: CSS transform on the outer
  node would override its placement transform).
- `.string`: embroidered ribbon — subtle deterministic curve, gold pin dots at
  endpoints, typed dash/marker encoding. Offset coincident opposite directed
  edges deterministically. Active ribbon gets a halo (7px paper under-stroke)
  + drop-shadow, never reparented (Sol's "persistent pointer-inert active-ribbon
  overlay" if needed).
- Header/heraldry: evergreen masthead + gold-foil title (Kimi's `background-clip:
  text` gradient), a fine brass rule under the title (Sol's `::after`), a small
  monogram crest, bunting/string-lights as light decor in the masthead only
  (NOT behind the dense graph), favicon = a wax seal / interlocking rings.

### Trait badges — BOTH rejected my "8px heraldic pip" as too small
- On board tokens: **12 CSS px** (not 8) with a 1.5px paper outline; **16px** on
  lobby chips/captions; **20–24px** in the legend. Simple filled silhouettes,
  not heraldic shields. Always include the WRITTEN trait name in lobby + legend,
  and in a caption only if the trait affected that incident.
- Icons: **The Dove** = simplified dove + olive leaf (sage #52745E / dark
  #9AC5A4); **The Grapevine** = speech bubble with three dots (mulberry #92566F
  / dark #D7A0B5) — Kimi rejects the quill (reads as a leaf/scratch at small
  size); **The Tempest** = cloud + wind strokes (terracotta #A55337 / dark
  #E5A080) — both reject the flame (fire imagery). Badges `pointer-events: none`
  unless interactive (then ≥24px hit area).
- My "icon + hue, never color alone" rule: KEPT and corroborated.

### Typography — disagreement: self-host or not?
- **Sol: NO `@font-face`.** Use installed-font stacks — `--serif: "Source Serif 4",
  Georgia, "Noto Serif", "DejaVu Serif", serif`, `--column: "IBM Plex Serif",
  ...`, `--ui: system-ui`. Reason: installed fonts on the build machine don't
  guarantee the same face on a judge's device; a shipped display face isn't
  needed for the deadline. Matte ink title + fine brass rule, NOT a full gold
  gradient (harder to read, "screams template").
- **Kimi: YES, self-host Source Serif 4** (OFL, 2 variable WOFF2 files + license
  committed, no network) — place cards and the newspaper are central to the
  identity; `font-display: swap`; wait for `document.fonts.ready` for
  deterministic screenshots.
- **Decision: Kimi's self-host**, with Sol's readability caution. Commit OFL
  license + 2 WOFF2 files under `public/fonts/`, `@font-face` family "TFT Serif",
  fallback stacks exactly as Sol specified so it degrades gracefully. Use a
  restrained foil treatment (gradient `background-clip: text` on the masthead
  title only, Kimi; a brass rule rather than full-title gradient if it hurts
  legibility — test both). Fonts: display/headings/place-cards/gossip all serif
  (Source Serif 4 / IBM Plex Serif italic for gossip headlines), UI = system-ui.
  Never skew a serif to fake calligraphy (Kimi).
- Sizes/weights from Sol+ Kimi: title `650 clamp(1.55rem,2.4vw,2rem)` (or Sol's
  bigger `clamp(2rem,5vw,3.6rem)` — pick based on masthead), h2 `650 1.25rem`,
  token-label `650 10px` serif, beat-caption italic `500 1.18rem` column,
  results h3 `750 clamp(1.8rem,4vw,2.7rem)`, tabular-nums on score/stat.

### Concrete CSS (both gave real snippets — implement from these)
- CSS-only linen/paper texture via two `repeating-linear-gradient`s (0deg + 90deg)
  over the panel/board (Sol) + Kimi's radial vignette on body.
- Panel: 1px line border + inset white highlight + soft drop shadow (Kimi).
- Gold-foil/emboss: Kimi's `background-clip: text` gradient on `.topbar h1` with
  evergreen masthead `linear-gradient(135deg,#173B35,#254F45)` + double gold
  bottom border; Sol's `text-shadow` emboss as fallback; brass `::after` rule.
- Cascade spotlight: **replace the current near-erasure opacities.** Kimi:
  tables .24, seats .28, tokens .30, strings .09; active table/token/string 1;
  active string stroke-width 5 + `drop-shadow(0 0 2px var(--panel))`; active
  token ring 3.5px. Sol: slightly gentler (.50/.58/.42/.13) + a 7px paper
  under-stroke halo. **Pick Kimi's stronger contrast but add Sol's halo** so the
  lit ribbon's dash/arrow stays visible. Active ribbon's dash + arrow must remain
  readable; avoid a red ring on every beat including good ones (Sol).
- `.board.frozen { opacity: 1; }` (Sol's catch — the frozen board must not dim
  the spotlight).
- Micro-interactions (reduced-motion gated, no pulsing loops/confetti/animated
  dash): chip lifts 1–2px on hover (on nested art), active ribbon fades to
  emphasis over 150ms (no endpoint movement), new beat text rises 3px / fades in
  160ms (`.is-new` only on beat change). Score-badge color transition.
- Results as newspaper: double gold masthead rule, `columns: 2` gossip column,
  incidents as an ordered list, `.results h3` serif, stat grid with gold left
  border. Real HTML masthead (not pseudo-content).
- Goal-mode visual shift: change EDITORIAL furniture (masthead, brief badge,
  primary button, results rule) via a `data-goal` attribute on `:root` —
  `happily-ever-after` (calm evergreen) vs `let-it-burn` (plum/tabloid,
  Kimi `#743F63` / Sol `#922F3F`). NEVER recolor the relationship classes
  (players must not relearn the graph). Keep the mode name visible so the palette
  isn't the only signal. **No flame/scorch/fire imagery** in `let-it-burn` mode —
  the name is a metaphor only (user rule); shift editorial framing, not the data
  encoding. Tabloid red/gold furniture + a cheekier masthead is enough.

### Layout (both agree — keep the tested grid)
Keep `grid-template-areas: "lobby room notes"`, room dominant
(`minmax(0,3.3fr)`), ≤66rem → `"lobby room" / "notes notes"`, ≤44rem → single
column. Move the long Cypher drawer OUT of the narrow side panel into a
full-width "Behind the chart" section BELOW the reception (Kimi's `.engine-room`),
with `pre { max-height: 22rem; overflow:auto }`. Planner's desk in the left
column under the lobby (wide) / below the room (narrow), never floating over the
board. Keep lobby→room→notes DOM order. **Freeze keyboard** as well as pointer
during reception (Sol: `pointer-events:none` doesn't stop keyboard). Bound the
lobby height on narrow screens but keep it scrollable (chips' `touch-action:none`
can block scroll — prefer tap-to-seat on touch). At 40 guests / phone size, if
seats get too small, provide a text seat picker.

## Judges' material — video vs demo (both agree: DEMO + SCREENSHOTS FIRST)

**Recommendation: produce the working demo link + screenshots first, add a short
video only after that path is reliable.** Relate's query inspection is the
differentiator and judges can verify it themselves; don't spend a day editing a
video that hides a difficult first run. Both suggest ~75–90s video IF time and
rules permit, captured from the SAME deterministic build.

- Playable demo: hosted static link (GitHub Pages) + exact one-command local
  run + a named wedding with a reproducible move sequence + an obvious path to
  the query drawer. Commit the WASM/store assets or a build step, document tool
  versions. (Tomorrow's README territory, but the game must be demo-ready.)
- Screenshots (4–6, both gave near-identical sets — consolidate):
  1. **The hero wedding** — 16-guest, linen tables, place cards, wax seals, trait
     badges, ribbon legend, evergreen masthead, signed Seating score. Store/
     thumbnail image.
  2. **One move matters** — selected guest + open seat + the affected note naming
     people and signed contribution (or a before/after pair); Kimi adds "Ask the
     planner" swap with its Cypher.
  3. **The graph payoff (PRIMARY contest image)** — a Wave-II beat crossing a
     visible `NEAR` sightline to a neighbouring table, responsible ribbon lit,
     "The paper trail" showing A→B→C, query drawer open with actual Cypher +
     `elapsed_ms`. Spatial graph + social graph + one readable consequence.
  4. **The Morning After** — The Place Card Post with a real goal, actual Drama,
     earned headline, per-wave counts, stars, **Seating score and Reception
     drama side by side** (the distinction).
  5. **Behind the chart** — result rows + real Cypher for that beat/score, with
     chart context visible.
  6. (Optional) **Planner's desk / 40-guest showpiece** — only if complete; don't
     show a half-finished planner for breadth.
  Capture at a consistent viewport, fonts loaded, deterministic seeds, no cursor
  over art, no empty debug panels, `document.fonts.ready`.

## Two-day cut order (both converged)
Day 1: centralized copy + palette + texture + serif + ribbon legend + redundant
ribbon styles + mode terminology + score/drama separation.
Day 2: charger plates + place-card/wax-seal art + trait icons + cascade contrast
+ newspaper results + screenshots/demo.
Cut first: audio, elaborate florals, animated ribbons, script-font imitation,
complex filters, full-bleed overlays, multiple font families. Do NOT hold the
visual identity for planner mode, hint search, or a font download (Sol).

## Honesty / implementation gates (both insisted)
- Don't show trait MECHANIC lines or trait-aware captions until traits are wired
  into waves + tested.
- Don't show stars/goals with invented thresholds before levels are tested
  against them.
- Don't advertise a full reception preview or "best possible seating" until the
  evaluator supports it.
- Don't advertise seat SWAPPING in copy until `MOVE_OR_SWAP` is confirmed working
  (it IS — but keep copy honest to what's shipped).
- Keep "Seating score" vs "Reception drama" separate everywhere.
- Wait for the actual incident result shape (wave queries) to finalize caption
  role mappings; ship wave labels independently.

## Concrete CSS questions the consult answered (for the implementer)
1. Linen texture without images → two repeating-linear-gradients + radial vignette. YES.
2. Gold foil/embossed title → evergreen masthead + `background-clip:text` gradient (@supports) + text-shadow emboss + brass `::after` rule. YES.
3. Spotlight dimming that keeps the lit string readable → Kimi's opacities + Sol's 7px halo + `vector-effect:non-scaling-stroke` + keep dash/arrow. YES.
4. Micro-interactions honoring reduced-motion → 3 restrained ones, all `@media (prefers-reduced-motion: no-preference)` gated. YES.
5. Results as a wedding newspaper → double-rule masthead + 2-column gossip + ordered incident list. YES.
6. Dark mode → complete token set (Kimi) + replace hardcoded fills. Do NOT advertise dark mode until hardcoded fills are retokenized (Sol).
7. Stable DOM nodes → all decor as child nodes/defs created once, patched thereafter; `pointer-events:none` on decor; nested `.token-art` for transforms. YES.
