# Table for Trouble — visual identity review ("make it a game")

**Author:** external visual review (Dec 8, 2026), at the user's request.
**Status:** proposals + decision. This document supersedes the art direction in
`VISUAL_IDENTITY.md` where the two disagree; the voice rules in that document
stand. `FRONTEND_HANDOFF.md` is the brief this answers.

**Brief:** the UI is themed but "fairly serious and not very game-like — like a
real wedding planner". The user named **thicker lines** as one lever, gave three
style references (**The Sims** series, **Worms World Party** menus, **Angry
Birds** menus), and asked for a brainstorm that avoids mode collapse: at least
five variants per design element, each critiqued, revised where needed, rated
1–5★, with the best picked. Scope: the front end, plus whatever Bet 4+ game
features serve the visual goals.

---

## 0. Addendum (Dec 8, after the first implementation): portraits, sound, confetti, subtitle

### 0.1 Character portraits

**Should they be generated at runtime, Picrew-style?** Yes, for three reasons:
the game has no asset pipeline and must stay a static, offline site; every
guest is generated data, so a hand-drawn cast could never cover the seeded
weddings; and a face is the strongest "these are people, not tokens" cue a
game has. The risk is the Picrew look itself: a wall of samey faces that read
as clip-art. The fix is to give the generator a point of view and let it carry
information.

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | **Monogram seals** (the first pass). | Clean, but a letter is not a character. | Superseded. | ★★ |
| B | **Random Picrew-style busts**: a part library (skin, face, hair, eyes, mouth, glasses, beard, hat), drawn as SVG, every guest gets a combination. | This is the right *mechanism*. Undirected, though: 40 random faces are noise, and a guest's face says nothing about the rules. | Keep the mechanism; add meaning (C). | ★★★★ |
| C | **B + the trait shows in the face**: The Tempest has angry brows and a frown, The Dove soft brows and a smile, The Grapevine a raised brow and a smirk. Party colour on the collar. | The portrait becomes a readable game piece: you can see who is volatile without reading a badge. | Shipped. | ★★★★★ |
| D | **Full-body figurines** standing on the plates. | More character, far more drawing; at 40 guests the bodies overlap. | Rejected. | ★★ |
| E | **Photos / imported images**. | Needs files, licences, a real guest list; breaks "no external assets". | Rejected. | ★ |
| F | **Emoji-style faces**. | Platform-dependent, off-style. | Rejected. | ★ |

**Pick: C, "toy busts".** Round framed busts in the same ink-outline style as
the board: 6 skin tones, 11 hairstyles in 8 hair colours (plus 3 dyed), 3 face
shapes, 2 eye styles, 5 mouths, glasses, beards and moustaches, earrings, a
hair flower or a beanie, and a collar, tie or necklace in the party's colour.
Seeded by the guest's **name**, so Ada is the same person on every level and
the same face shows in the lobby chip, the board plate, the drag ghost and the
beat card. On the board the portrait is a circle as wide as the seat it stands
on, sitting on top of a narrow name plate (the plate tucks 5 units behind it,
like a pedestal). The table's number roundel moved from the rim to the centre
of the table, because the top seat's name plate now hangs over the rim. `portraitMarkup()` is a pure function; theme colours are CSS
classes so dark mode and Let It Burn follow. No images, no network.

### 0.2 Subtitle

"Every place card has a past." is a good line and the wrong job: it hints at
backstory but never says what the player does or what the game is.

| # | Candidate | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | "Every place card has a past." (current) | Atmospheric; says nothing about the game. | — | ★★ |
| B | "Seat the guests. Mind the history." (Sol's alt) | Clear, but "mind" is a chore. | — | ★★★ |
| C | "Who sits next to whom? Everything." | Funny, a little glib. | — | ★★★ |
| D | "You seat them. The room reacts." | Says the verb, the agency and the cascade in six words. A touch mechanical: "reacts" is flat. | Try "You seat them. The room does the rest." — but that hides the cascade, which is the payoff. Keep "reacts". | ★★★★★ |
| E | "A seating puzzle where the trouble is two hops away." | The thesis, but long and abstract for a subtitle. | Belongs in the README. | ★★★ |
| F | "Seat everyone. Start the reception. Duck." | Three beats, comedic, but "duck" undercuts the kind tone. | — | ★★★ |
| G | "Forty guests. One chart. Zero chill." | Punchy; wrong for 8 guests, "chill" dates it. | — | ★★ |
| H | **Nothing** (drop the subtitle) | The logo and the HUD already say "game"; the space is useful. But the subtitle is the one place for the pitch, and the how-to-play hint is two panels away. | A subtitle earns its place only if it states the loop. | ★★ |

**Original pick: D, "You seat them. The room reacts."** A was retired.

**Current subtitle: "A seating-chart game about exes, feuds, and favours."** (user's
pick, Dec 10). The judging brief is not a game jam, so the subtitle errs on the
descriptive side: it says this is a game, names the genre, and names three of
the ribbons. The user preferred "Keep the peace. Or don't." on wit, and set it
aside for clarity. The full round of candidates, with layout measurements, is in
`CANDIDATES.md` § Subtitle.

**Earlier: "You seat them. They take it personally."** It kept the player's
action up front and made the guests' reaction the joke, but it did not say what
kind of thing this is.

### 0.3 Sound and confetti

The user overrode the earlier "confetti-free" / "audio cut-first" decisions:
sound **off by default** with a visible toggle in the masthead (remembered in
localStorage), **no music**, and confetti **on the results only**, when the
goal is met. Sound is synthesized with the Web Audio API (14 one-shot recipes,
no audio files); the browser test renders each recipe offline and checks it is
audible and does not clip. Confetti is a seeded canvas animation that never
takes pointer input; under reduced motion it is a still scatter.

---

## 1. What the references actually teach

I looked at real screenshots, not memory.

**Worms World Party menus** (main menu, mode select, in-game HUD):
- A flat, saturated **sunburst** backdrop; no photographic texture anywhere.
- The logo is **3D, outlined, multi-colour**, with a hard drop shadow.
- Menu items are **framed pictures**, not text buttons; a chunky red **X** sits
  in a corner as "back".
- In-game name tags are **dark rounded plates with a light border and a bold
  white name**, with the number in its own smaller plate underneath.
- Everything is a **toy you could pick up**: fat shapes, zero hairlines.

**The Sims 1 / 2 HUD:**
- A **rounded, bevelled control cluster** in one corner; every control is a
  chunky button with an icon; the selected one is lit.
- **Meters** (needs, skills) are segmented bars: green fill, arrows for level.
- A **portrait** in a round frame; green ring for the selected character.
- Floating **+ / −** symbols over heads for relationship change.

**Angry Birds:**
- "No thin line survives": every shape has a **heavy warm-dark outline**.
- **Three-tone shading** on a simple shape (base, light band, shadow).
- Pill buttons with a **glossy top highlight** and a **thick bottom lip**.
- A **dotted arc** for the trajectory (prediction made visible).

**What all three share, and what the current UI lacks:** heavy outlines, hard
(offset) shadows instead of soft blur, saturated flat colour, large type, big
hit targets, a HUD that is a *thing* (a console, a plate, a button) rather than
a document. The current UI is a document: hairline rules, small serif type,
1px borders, soft 18px-blur shadows.

**What I must NOT copy:** The Sims' Comic Sans (the 2000s look, not the game
feel); Angry Birds' primary-candy palette (reads "generic mobile game"); the
Worms landscape. The wedding has to stay a wedding.

---

## 2. Brainstorm by element (≥5 variants each, critique, revision, rating)

### 2.1 Overall direction (the "big idea")

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | **"Chunkier stationery"** — keep The Ribbon Chart, double every stroke, enlarge tokens. | Thicker lines on a linen page is still a stationery catalogue. Fixes the symptom the user named and nothing else. | — | ★★ |
| B | **"Paper-craft board game"** — everything is cut paper: layered card with offset shadows, tokens as thick cardboard discs. | Strong game feel, cheap in SVG (a hard offset shadow is one `filter`/`rect`). Risk: looks like a scrapbook, and the ribbons become yarn. | Ribbons stay ribbons but become *satin bands* (thick, with a darker edge). | ★★★★ |
| C | **"Toy diorama"** — The Sims meets a dollhouse: thick ink outlines, three-tone shading, glossy highlights. | Closest to all three references. Risk: generic "AI mobile game" look if the palette is candy; outlines on 40 guests + ribbons could turn to soup. | Outline everything in ONE warm dark plum-brown; restrict gloss to buttons and the score gem. | ★★★★★ |
| D | **"Tabloid newspaper"** — push the society-column voice into every panel: blackletter masthead, columns, headlines. | Very on-theme and funny, but it doubles down on *document*. Not game-like. | Keep for the results screen only (already is). | ★★ |
| E | **"Wedding-cake tiers"** — panels as cake tiers, guests as figurines on top. | Charming, but a literal cake with 40 figurines is a drawing project, and the tiers fight the 3-column grid. | Rejected. | ★ |
| F | **"Worms HUD"** — sunburst background, dark plates with light borders for every label, picture buttons. | Great for the HUD and logo; the sunburst behind a dense graph would be noise. | Use the sunburst only in the masthead and results; plates for tokens and badges. | ★★★★ |

**Pick: C as the base, with B's hard offset shadows, F's plates and sunburst,
D's newspaper for results.** One sentence: *a toy wedding reception you look
down on, drawn like a board game you can pick up.* Call it **"The Toy
Reception"**.

### 2.2 Line and shape language

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Double all stroke widths (ribbons 5px, rims 5px). | Better, but uniform thickness is still "a diagram, scaled". | — | ★★ |
| B | One **outline weight per object class**: tokens/tables 3.5–4px ink outline, ribbons 4–5px, decor 2px. | Gives a drawn look with hierarchy. Ink outline colour must differ from the ribbon inks or the ribbons vanish. | Ink = warm plum-brown `#3B2330`, never one of the seven ribbon hues. | ★★★★★ |
| C | Everything 6px+. | At 40 guests the ribbons merge into a mat. | — | ★★ |
| D | No outlines; depth by hard shadows only. | Softer, "flat design 2013"; loses the Angry Birds/Sims bite. | — | ★★★ |
| E | Variable-width "brush" outlines via SVG filters. | Slow at 40 guests, nondeterministic across browsers. Rejected (also banned by the old spec for perf). | — | ★ |

**Pick: B.** Concrete numbers in §3.

### 2.3 Palette

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Keep evergreen/gold/mulberry, raise saturation ~20%. | Still "garden wedding stationery". The evergreen masthead is the most serious element on screen. | — | ★★ |
| B | **"Party linen"** — warm cream ground, a deep teal-green as the dark, **raspberry** as the primary action, marigold as the reward, sky blue as the calm. | Reads festive, not corporate; raspberry button on cream is unmistakably a game. Risk: becomes Valentine's. | Keep the deep green for the masthead/plates (keeps "wedding"), raspberry only for actions and drama, marigold for score/stars. | ★★★★★ |
| C | Full candy primaries (Angry Birds). | Generic mobile game. Rejected. | — | ★ |
| D | Pastel "blush & sage" (the GAMEPLAN's first instinct). | Sweet, but low contrast; pastel + thin lines = the current problem, worse. | — | ★★ |
| E | Dark mode default (Sims-1 blue UI). | The board is the hero and a light board reads better for a seating chart; dark stays as a supported scheme. | Keep light default, re-token dark. | ★★★ |

**Pick: B.** Hexes in §3. Relationship hues are re-picked for the cream ground
but keep their relative identity (feud = red, ex = orange, friends = green,
family = teal-blue, partner = purple, owes = ochre, crush = pink) so nothing has
to be relearned, and they keep the dash/width/marker redundancy.

### 2.4 Typography

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Keep Source Serif 4, go bolder/larger. | A bold serif is a *newspaper*. It is the single loudest "serious" signal. | — | ★★ |
| B | A fat didone (Abril Fatface / Playfair 900) for display. | Loud and editorial — great for a tabloid, too "fashion magazine" for a cozy game. | — | ★★★ |
| C | A rounded heavy sans (Titan One / Lilita One) for display. | The Worms/Angry Birds logo voice. Risk: childish, and it would make the *voice* (a discreet society columnist) feel like a kids' party. | — | ★★★ |
| D | **Fat didone logo + rounded sans UI + handwritten column**: logo in Abril Fatface (fat, high-contrast, "wedding invitation" *and* "Worms logo" at once), UI in Grandstander (rounded, friendly, legible), gossip captions in a hand (Mali). | Three families is one more than the old spec allowed, but each has a job: invitation, console, columnist's notebook. Cost: ~55 KB of WOFF2. | Logo only gets the fat face; headings use the UI face at 800. | ★★★★★ |
| E | One family for everything (Grandstander). | Cheapest, coherent, but the logo loses its "wedding" signal. | Fallback if font budget is a concern. | ★★★★ |

**Pick: D.** Rendered a comparison sheet of 14 display and 12 UI faces before
choosing; the fat didone with an ink outline and a raspberry drop shadow was the
only one that read as both "wedding" and "game logo". All three are OFL,
self-hosted, subsetted, renamed to "TFT Display" / "TFT Round" / "TFT Hand"
(Reserved Font Name compliance) with licences committed. No network.

### 2.5 The board (tables, seats, tokens)

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Bigger everything, same art. | More presence, same stationery. | — | ★★ |
| B | **Tables as tablecloths with a scalloped hem and a big number roundel**; seats as plates with thick rims; tokens as **name-tag plates** (Worms style: dark fill, light border, bold name). | Toy-like, readable, and the name plate is the strongest "game piece" cue of the three references. The roundel number replaces the tiny "TABLE ONE" caption that currently collides with tokens. | Plates are cream with ink outline for seated guests (so the seven ribbon hues pop against them) and the *selected* one flips to the dark plate. | ★★★★★ |
| C | Tokens as round "peg people" with faces. | Cute, but 40 faces is noise, and the name is the gameplay information. | Avatar monogram in the lobby only. | ★★★ |
| D | Isometric room (Sims camera). | A real redesign of the layout and hit-testing; out of scope for a visual pass. | — | ★ |
| E | Keep the linen fill and add outline + shadow. | Half-measure; the linen texture is invisible at this scale anyway. | — | ★★★ |

**Pick: B.** Also: **use the space.** Today the 16-guest board occupies about a
third of its panel. The board's aspect ratio and margins are recomputed so the
tables fill it (see §3).

### 2.6 Ribbons (the 30-point Relate showcase)

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Thicken to 5px, keep colours. | Reads better. But at 40 guests 64 five-pixel lines cross the tables. | — | ★★★ |
| B | **"Satin band"**: 4.5px coloured stroke over a 6.5px ink under-stroke, so every ribbon has an outline like everything else; dashes scale up; arrowheads become big solid triangles. | The ink edge separates crossing ribbons so they stay legible, and it is exactly the Angry Birds rule ("no thin line survives"). Cost: two lines per ribbon (already the halo layer's job). | The existing halo line becomes the ink under-stroke (always on), and the paper halo only appears in the spotlight. | ★★★★★ |
| C | Curved ribbons (quadratic arcs). | Pretty; coincident pairs and crossing tables make curves ambiguous. The old spec already says "subtle deterministic curve" and the code draws straight lines. | Keep straight; add a slight offset for the two directed types so `OWES`/`CRUSH_ON` arrows are visible. | ★★★ |
| D | Show only the selected guest's ribbons by default; all on hover/hold. | Cleanest board; but "the graph IS the wedding object" is the showcase and judges must see it at a glance. | All ribbons on by default at 16 guests; at 40 guests dim non-selected to 35% and let the player toggle. | ★★★★ |
| E | Ribbons as yarn/wool with texture. | Off-theme. | — | ★ |

**Pick: B + D's 40-guest rule.** Redundant encoding is kept and strengthened:
colour + dash pattern + width + arrowhead shape, plus the visible legend.

### 2.7 HUD / game furniture

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Leave the three panels as they are, restyle. | A planner's tool with a new coat of paint. The *labels* ("Planner's notes", "Total from adjacency") are the problem. | — | ★★ |
| B | **A game HUD bar** at the top of the room: big score gem, a drama meter against the goal, star slots, and the level name as a "stage" title; the lobby becomes a "guest list" tray; notes become "Seating notes" cards with +/− chips. | Reads as a game within one second. Needs a goal to show a meter — which is Bet 4 and the user allowed it. | Meter fill = drama so far / goal; in "Let It Burn" the meter fills *toward* a minimum instead. | ★★★★★ |
| C | Sims-style bottom-left console with fold-outs. | Great feel, wrong for a wide board: it would cover seats (the old spec bans full-bleed overlays). | Borrow the *meter* and the *round portrait*, not the placement. | ★★★ |
| D | Floating HUD over the board. | Covers seats; breaks the tested hit-testing. Rejected. | — | ★ |
| E | Only a bigger score badge. | Not enough. | — | ★★ |

**Pick: B.** This is where Bet 4 features are pulled in: a **goal per level**,
**stars**, a **win/lose headline**, and a **level select with stars** — because
"game-like" is mostly *stakes*, and a HUD without a goal is a dashboard.

### 2.8 Game feel (motion, feedback)

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Bouncy easing everywhere, squash and stretch on tokens. | Fun for a day, annoying for 40 guests; the old spec's "no loops" rule is right. | One-shot only, on the beat and on drop. | ★★★ |
| B | **"Toy" feedback set**: a token *drops* onto a seat (scale 1.15→1 + shadow), the score gem *pops* and rolls to its new number, a bad pairing shows a floating **−4** chip over the pair that rises and fades, the lit ribbon *draws on* during a beat. | This is the Sims' floating +/− and Angry Birds' dotted-arc idea: make the consequence visible where it happens. All one-shot, all `prefers-reduced-motion` gated, all class/attribute driven on stable nodes. | Floating chips live in a dedicated layer, not in the token group, so they can't affect hit-testing. | ★★★★★ |
| C | Confetti on win. | "Confetti-free" was a user rule in GAMEPLAN. Skip (the old spec also banned it). | Paper streamers? No — skip. | ★ |
| D | Sound ("clink"). | No audio assets, no network; out of scope. | — | ★ |
| E | Animated dashes flowing along ribbons. | Loops; distracting; reduced-motion headache. Rejected. | — | ★ |

**Pick: B.**

### 2.9 Results screen

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Keep the newspaper. | On-voice and already built; but with a goal it must also read as a *result* (win/lose, stars). | Keep the masthead, add a headline verdict, a star row, and the goal line. | ★★★★ |
| B | A "report card" with a big stamp. | Clear, less charming. | — | ★★★ |
| C | A game-over screen with big type. | Generic. | — | ★★ |
| D | A tiered wedding cake that fills with stars. | Fun, costly, off the information design. | — | ★★ |
| E | A tabloid front page in "Let It Burn". | The `data-goal` shift already exists; make it bolder (plum masthead, red headline). | Keep. | ★★★★ |

**Pick: A + E**, with a verdict headline, stars, and the score/drama split kept
side by side (the standing rule).

### 2.10 Illustration / motif

| # | Variant | Critique | Revision | ★ |
| --- | --- | --- | --- | --- |
| A | Bunting across the masthead (Worms' party feel, wedding-appropriate). | Cheap, festive, and it *replaces* the serious evergreen bar. | Only in the masthead, never behind the graph. | ★★★★★ |
| B | A mascot (a pigeon in a bow tie? a cat wedding planner?). | Memorable, but it is a character-design project and risks twee. | Skip the mascot; the crest becomes a roundel with interlocking rings. | ★★ |
| C | Florals. | The old spec deferred "elaborate florals". A simple 5-petal flower per table centre is enough. | Yes, one flower instead of the sprig. | ★★★★ |
| D | String lights. | Cute; in SVG, 40 bulbs is cheap, but they compete with ribbons. | Only in the masthead, with bunting. | ★★★ |
| E | Sunburst ground behind the tables. | Noise behind the graph. Rejected. | Masthead only. | ★ |

**Pick: A + C**, D optional.

---

## 3. The chosen system, in numbers

**Palette (light).** Ground `#F7EBD3`; panel `#FFFCF3`; ink `#3B2330` (outline
and text); muted `#7A6A62`; deep green `#1F5C4D` (masthead, plates); raspberry
`#D43D6B` (primary action, drama); marigold `#F2B632` (score, stars); sky
`#4AA8DD` (calm/info); leaf `#2E9E6B` (joy/good). Tablecloth `#FFFDF6` with
`#F3D9E2` hem. Dark scheme is fully re-tokenised (ground `#1B2A27`, panel
`#24332F`, ink `#FBF1DC`, outline `#0F1A17`).

**Seven ribbon inks** (colour + dash + width + marker): feud `#D7263D` solid
5px; ex `#F0782C` long dash `14 7`; friends `#1F9D6B` solid 4px; family
`#1B86A8` dotted `1 7` round caps, 6px; partner `#8B4FC9` solid 5.5px; owes
`#B98A12` dash-dot `12 6 2 6` + open arrow; crush `#E0559B` dotted `1 6`, 6px +
solid heart-ish arrow. Each over a 2px ink under-stroke (total ≈ 7–8px).

**Geometry.** Table radius 66 → 78 with a 4px ink outline; seat (plate) radius
20 → 24, 3px ink rim; token plate 44×24 → 70×30, 3px ink outline, name 12.5px
800 (was 9px), 10.5px for names over five letters; ring 96 → 116; viewBox
margin 170 → 168; table spacing 220 → 340 so neighbouring tables' plates do not
overlap.

**Type.** Logo: TFT Display, clamp(2rem, 4.2vw, 3.1rem), 7px ink outline,
raspberry hard shadow. Headings: TFT Round 800, 1.3rem. UI: TFT Round 600–800,
base .95rem (was 13–14px). Captions: TFT Hand 1.3rem. Numbers: tabular.

**Depth.** No blur shadows on UI chrome: a 4–5px hard offset shadow in ink at
~28% (`box-shadow: 0 5px 0`), panels with a 3px ink border and 16px radius;
buttons are pills with a 4px lip that depresses 3px on `:active`.

**HUD.** Room header becomes: level name (stage title) · score gem · drama
meter with goal tick · three star slots.

---

## 4. What to keep (do not lose)

- The Ribbon Chart idea: the graph *is* the wedding object. Ribbons between
  place cards stay.
- Redundant ribbon encoding and the visible legend (accessibility + showcase).
- Stable SVG nodes, patch-only rendering, hit targets, drag ghost outside the
  tree, the 39 browser-test selectors.
- Self-hosted OFL fonts, no network, deterministic.
- Voice and copy rules: Seating score vs Reception drama; "Let It Burn" as a
  metaphor with no fire; no alcohol, no violence; kind humour.
- The Place Card Post results newspaper.
- Light default, dark supported, reduced motion honoured.

## 5. What changes first (highest impact, lowest risk)

1. Palette + type + outline/shadow language (pure CSS tokens, one file).
2. Board geometry: bigger tables/plates/tokens, fill the panel.
3. HUD bar with goal, meter and stars (needs Bet 4 goals — included).
4. Satin ribbons with ink under-stroke.
5. Toy feedback (drop, score pop, floating +/−).
6. Results verdict + stars; level select with stars.

## 6. Risks and mitigations

- **40 guests.** Thicker ribbons → soup. Mitigation: ink under-stroke to
  separate crossings, dim non-selected ribbons at 40 guests, and a "ribbons:
  all / selected" toggle.
- **Dimmed cascade spotlight.** More ink = more to dim. Mitigation: the
  spotlight now dims *toward the ground colour* (opacity .22) and the lit
  ribbon keeps its ink edge and gains a paper halo; involved tokens flip to the
  dark plate.
- **Contrast.** Raspberry on cream and the ribbon inks on cream were checked
  for ≥ 3:1 (graphics) and text uses ink, not the hues, for body copy.
- **Reduced motion.** Every animation is one-shot and gated.
- **Scope.** Bet 4 goals/stars are computed in the browser from the graph
  results (drama total vs a per-level goal constant); no new graph model, no
  second source of truth. Traits are *displayed* with their mechanic text only
  if wired into the waves (they are — see §7).

## 7. Bet 3/4 features included in this pass

- **Goals and stars** per level (Happily Ever After: keep drama ≤ goal; Let It
  Burn: reach ≥ goal), a win/lose headline, stars on the level select, stored
  in `localStorage` (session metadata, not game state).
- **Unified live score**: one `CALL { … } UNION ALL` statement returns every
  rule match (verified on the engine: 13–27 ms on all three levels), so the
  notes panel and the HUD show the *whole* rule set, not just adjacency.
- **Traits in the waves**: the Peacemaker takes 1 off an incident when seated next
  to one of the parties; the Hothead adds 1 when they are a party to it or join
  it; the Correspondent carries an incident to a table two hops away (wave 3).
  With that, the mechanic text is un-gated. *(Trait names here were updated on
  Dec 10 to match the legend. Wave labels as of Dec 10: "The First Icy Toast",
  "An Interested Party", "The Next Table Notices", "Two Tables Over". The
  incident captions and their second review are in `CANDIDATES.md`.)*
- **Spatial `NEAR`** is derived from real table proximity instead of a clique
  (GAMEPLAN bet 3), so the sightlines on the board are the spatial graph.
- **The generator deals unique first names**, so no two plates read the same.
- **Mode toggle** UI ("Let It Burn" / "Happily Ever After") with the existing
  `data-goal` palette shift.
