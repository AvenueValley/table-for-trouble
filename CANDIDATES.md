# Table for Trouble — incident copy candidates

The seven replay lines from the copy review, grouped by what they replace. Each section has five initial suggestions, then ten each from Kimi, MiMo, and Qwen4, with their original draft, critique, revision, rating, and rankings. The ratings are the respective models’ judgments, not acceptance decisions. Some drafts intentionally repeat the current line for comparison. To pick a line, give its section, source, and number (e.g. “Debt, Qwen4 #3”).

**Dec 10, second round (GLM-5.4).** The user asked for a fresh review of every incident message, ten candidates each. Its results are recorded under each section as “GLM-5.4 — <name>”, and the user's picks from that round are what is shipped now; each section's “Current” line was updated to match. The trait names in the suffixes now match the legend (Hothead, Peacemaker, Correspondent).

A later section covers the [masthead subtitle](#subtitle) (Dec 10).

[Feud](#feud) · [Exes](#exes) · [Generic fallback](#generic-fallback) · [Debt](#debt) · [Taking sides](#taking-sides) · [Spillover](#spillover) · [Grapevine](#grapevine) · [Tempest](#tempest) · [Dove](#dove) · [Wave heading](#wave-heading) · [Subtitle](#subtitle)

**Implementation notes:** `[Table]` and `[T]` are table labels. `[J]` and `[L]` are the joiner and listener; some drafts use `[A]` for either. `[Carrier]` / `[C]` needs a query/renderer change. The debt row doesn’t say who owes whom, and the taking-sides row doesn’t identify the ally. Both trait suffixes can apply to the same spark. *(When this was written, the renderer showed only one and omitted the Tempest suffix when a guest joined. Since Dec 9 it shows both, and shows the Hothead when a hothead takes a side.)* Treat dialogue, timing, eyewitness claims, and physical gestures in drafts as narration, not facts supplied by the engine. Kimi’s † marks narrated staging; ‡ means the draft needs the carrier’s name.

**What a caption may claim (checked against the engine, Dec 10):** `spike/probe-evidence.mjs` ran every level on the real WASM engine and reported what the graph stores.
- **Debt direction is not available to the caption.** The graph stores who owes whom, but the incident stores the pair in id order, so a caption must never say “A owes B”.
- **The ally in a taking-sides incident is always exactly one party**, but the caption is given only the joiner's name.
- **Spillover and grapevine incidents carry no trait flags.** `WAVE2`/`WAVE3` never write `heated` or `dampened`, so no trait suffix can appear on waves 2 and 3.
- **The grapevine is not a chain of tellings.** Each wave-3 incident has exactly one carrier (a Correspondent at the source table, not a party) and one listener. No count of tellings is recorded.
- **“Two tables over” is true wherever the wave fires.** It needs a table that is not `NEAR` the source, which exists on mid (4 tables, a ring) and the showpiece (8 tables) and nowhere else.

## Feud

**Current:** “[A] and [B] agreed on one thing: the chair between them was missing.” *(from this round, Qwen4-style pick; kept by the user on Dec 10)*

**Replace.** “Careful hello” and “very long silence” ask the reader to supply the whole scene. It also ends on the same kind of awkward avoidance the exes line already does better. Give the feud its own joke: one chair too close to an old disagreement.

**Follow-up shortlist:** “[A] and [B] were seated side by side. The place cards had made a bold diplomatic choice.” Also shortlisted: Qwen4 #2, “The disagreement stood up.”

### Initial review — Feud

1. **The seating chart made [A] and [B] neighbours. It did not make them neighbourly.**
2. [A] and [B] agreed on one thing: the chair between them was missing.
3. [A] and [B] had an old disagreement. The seating chart gave it a second hearing.
4. [A] and [B] were seated side by side, an arrangement neither cared to endorse.
5. [Table] had room for [A] and [B]. It had rather less room for their disagreement.

### Kimi — Feud

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “At [Table], [A] and [B] turned one careful hello into a very long silence.” | Elegant but slow; its silence-and-avoidance beat sits closest to the exes benchmark. | “At [Table], [A] and [B] gave neighbourliness its most formal possible reading.” | ★★★★☆ |
| 2 | “At [Table], [A] and [B] were seated together. The place cards regretted the ambiguity.” | “Regretted” is generic planner-blame; the seating choice itself is a better target. | “At [Table], [A] and [B] were seated together. The place cards had made a bold diplomatic choice.” | ★★★★★ |
| 3 | “At [Table], [A] and [B] discussed the flowers with unusual commitment.” † | Concrete, but shared evasive conversation drifts toward the exes’ avoidance joke. | “At [Table], [A] and [B] gave the table number more attention than it had expected all evening.” † | ★★★☆☆ |
| 4 | “At [Table], [A] and [B] were extremely courteous about the whole thing.” | Accurate tone, insufficiently specific to repay a replay. | “At [Table], [A] and [B] put every available courtesy through its paces.” | ★★★★☆ |
| 5 | “At [Table], [A] and [B] treated two adjacent chairs as separate jurisdictions.” | Excellent social geometry, but “jurisdictions” is drier than the toy reception. | “At [Table], [A] and [B] established two very small, very formal governments.” | ★★★★☆ |
| 6 | “At [Table], [A] and [B] made small talk of exceptional smallness.” | Good rhythm, but the joke could describe any dull conversation rather than this history. | “At [Table], [A] and [B] limited themselves to topics with no known history.” | ★★★★★ |
| 7 | “At [Table], [A] and [B] were the picture of civility, assuming the picture had been hung very straight.” | The image is overworked; the shorter version has a cleaner payoff. | “At [Table], [A] and [B] gave ‘civil’ a thorough rehearsal.” | ★★★★☆ |
| 8 | “At [Table], [A] and [B] proved that an old feud can be seated without being settled.” | Clean distinction, but initially more aphorism than caption. | “At [Table], [A] and [B] proved that an old feud can take a seat without taking the evening off.” | ★★★★☆ |
| 9 | “At [Table], the seating chart put [A] and [B] together and stepped back to admire its work.” | Planner-personification works; the physical pose and self-admiration do not. | “At [Table], the seating chart seated [A] and [B] together and called it character-building.” | ★★★★☆ |
| 10 | “At [Table], [A] and [B] exchanged greetings suitable for rival minor royals.” † | Immediate and playable, though royalty imports a different comic register. | “At [Table], [A] and [B] exchanged greetings of almost architectural politeness.” † | ★★★★☆ |

**Top three:**  
1. **#6** — shortest complete joke, unmistakably feud-specific, and well clear of the exes line.  
2. **#2** — best use of the place cards as comic actors; slightly longer.  
3. **#8** — strong replay aphorism with an explicit old-feud payoff.

**Recommendation: #6.** “At [Table], [A] and [B] limited themselves to topics with no known history.”

### MiMo — Feud

1. **"At [Table], [A] and [B] are being faultlessly civil. They have split the silence between them."** Kind, symmetric, in-voice; "split the silence" implies a collaboration they never agreed to. **Keep.** ★★★★½
2. **"The seating plan placed [A] and [B] within arm's reach at [Table]. Neither has reached."** Tight double meaning, zero invented motive; bare "reached" can parse as "reached the table". → **"The seating plan put [A] and [B] within arm's reach at [Table]. So far, no reaching."** ★★★★½
3. **"…conducting peace talks in the voice everyone reserves for the weather."** Specific and funny, but "peace talks" imports a conflict frame heavier than this voice wants. → **"At [Table], [A] and [B] are negotiating in the voice everyone reserves for the weather."** ★★★★
4. **"Old feud, new table: at [Table], [A] and [B] are speaking only to the cutlery."** Names the ribbon plainly, physical, kind; slight absurdism (fine in voice). **Keep.** ★★★★
5. **"At [Table], [A] and [B] laugh at each other's jokes a half-second late. It is going beautifully."** Great timing, but drops the feud evidence — any awkward pair fits. → **"At [Table], [A] and [B] laugh a half-second late at each other's jokes. Such a civil old feud."** ★★★★
6. **"At [Table], [A] and [B] have found a shared interest in the far wall."** Light, but under-evidenced: no history stated, so the row explains nothing. → **"At [Table], [A] and [B], who have history, have found a shared interest in the far wall."** ★★★½
7. **"…waiting for the other to speak first since the place cards went down."** Best timeline joke in the set (grounded in seating), but asserts a standoff the evidence doesn't support. → **"At [Table], [A] and [B] have not spoken since the place cards went down, and neither seems to mind."** — still the most invented-behaviour candidate here; narration only, no mechanic claim. ★★★★
8. **"At [Table], an old disagreement sits between [A] and [B] like an uninvited guest."** Good wedding noun, symmetric; "uninvited guest" is a familiar simile. **Keep.** ★★★★
9. **"The rest of [Table] has gone quiet to listen, though [A] and [B] have said nothing at all."** Funniest staging here and kind — but it assumes other guests exist at the table (needs tables seating ≥3, unconfirmed from these files) and invents bystander behaviour. → **"There is a hush at [Table], though [A] and [B] have said nothing at all."** — same assumption, mitigated. ★★★½
10. **"…conducting the evening's most careful conversation, entirely with their eyebrows."** Physical and kind, but echoes the default's "careful hello" and "eyebrows" is twee. → **"Seated side by side at [Table], [A] and [B] have replaced conversation with eyebrows."** ★★★½

**Rank:** 1) #2 2) #1 3) #4 → **Winner: #2** ("So far, no reaching.") — crispest, funniest double meaning, perfectly symmetric, invents nothing.

### Qwen4 — Feud

1. **"At [T], [A] and [B] turned one careful hello into a very long silence."** — The shipped line, and the best structural joke in the set: concrete wedding beat, dry, kind, no fire. Weakness: nothing table-*specific*; it could be any feud. Keep. **★★★★★**
2. **"[A] and [B] sat down at [T]. The disagreement, obligingly, stood up."** — Personification lands, but "obligingly" is a hedge that dilutes the snap. → **"[A] and [B] sat down at [T]. The disagreement stood up."** **★★★★☆**
3. **"At [T], [A] and [B] are adjacent. Neither has agreed to be."** — The adjacent/agreed pun is doing the whole job; it rewards a player who reads the ribbon. Risk: pun-only, no wedding texture. → Add texture: *"At [T], [A] and [B] are adjacent. Neither has agreed to be, and the bread service has noticed."* **★★★★☆**
4. **"At [T], [A] and [B] spent forty minutes agreeing about the weather."** — Warm and true, but invents a duration the game doesn't simulate. → **"At [T], [A] and [B] have had a long and civil discussion about the weather."** **★★★★☆**
5. **"The ribbon between [A] and [B] is the only thing at [T] still holding."** — Nice judge-facing link to the visible encoding, but it's UI-speak inside a story caption. → **"[A] and [B]'s ribbon is drawn before either of them sits. At [T] it is now load-bearing."** **★★★☆☆**
6. **"[A] and [B] have an old disagreement. The seating chart is confident about it."** — "Confident" is vague; confident *in what*? → **"[A] and [B] have an old disagreement, and one table with room for only two moods."** **★★★☆☆**
7. **"At [T], [A] and [B] have begun a war of extremely polite gestures."** — Clearly figurative (honours the Dec-8 rule), and the politeness is the joke. Only risk: "war" is the nearest we come to violent content. Keep "war"; it survives the skim. **★★★★☆**
8. **"The bread arrived at [T]. Nobody broke it."** — Excellent deadpan and a real wedding noun, but it never names the pair, so it reads as an orphan line; and the exes caption already owns "bread basket", so the prop is a rerun. → **"[A] and [B] are adjacent at [T]. The bread arrived. Nobody broke it."** **★★★★☆**
9. **"At [T], [A] and [B] have discovered that adjacency is not agreement."** — Clean aphorism, columnist voice; low laugh but very safe and repeats the pun in #3's territory. → Sharpen: *"At [T], [A] and [B] have learned that a seat is not a settlement."* **★★★★☆**
10. **"Two place cards, one table, and a grievance neither party has scheduled for later."** — Good rhythm and a great last clause; "party" is slightly legalese for this voice. → **"[A] and [B], one table, and a grievance neither has scheduled for later."** **★★★★☆**

**Top 3:** 1) #1 the careful hello · 2) #8 "Nobody broke it." · 3) #3 "Neither has agreed to be."
**Winner: #1 — keep the shipped line.** It is the only one that stages an *action* (the careful hello) rather than describing a mood, and it costs the player nothing to read.

### GLM-5.4 — Feud (Dec 10, second round)

Ten more, as “draft / critique / final / rating”. **The user kept the shipped line.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line. | The best structural joke in the set: one shared opinion, and it's about furniture. Only weakness: nothing says *feud*; any awkward pair fits. | **keep** | ★★★★★ |
| 2 | “[A] and [B] have an old disagreement. Tonight it has a chair.” | Makes the history explicit and gives it a seat. “Tonight it has a chair” slightly implies the feud is a third guest. | “[A] and [B] brought an old disagreement, and it pulled up a chair.” | ★★★★ |
| 3 | “[A] and [B] sat down. The disagreement stayed standing.” | Punchy personification, no staging invented. | **keep** | ★★★★★ |
| 4 | “Seated side by side, [A] and [B] discovered a shared interest in the far wall.” | Funny, but it never mentions the feud; it describes any cold pair. | “Seated side by side, [A] and [B] found the one thing they agree on: the far wall.” | ★★★★ |
| 5 | “[A] and [B] were given one table and asked to share it. Both are sharing it with everyone else.” | True and kind, but the second sentence is a long walk for a small laugh. | “[A] and [B] are sharing a table. Just not with each other.” | ★★★★ |
| 6 | “The place cards put [A] and [B] together. The place cards have never met them.” | Blames the chart, which is the player. But the player *did* meet them; that's the joke of the whole game. | “The place cards put [A] and [B] side by side, on the strength of the alphabet.” | ★★★ |
| 7 | “[A] and [B] have not spoken all evening, and both consider this a triumph.” | Very funny; invents silence and a motive. A feud is a stored fact, the silence isn't. | “[A] and [B] have an old disagreement, and neither has updated it.” | ★★★ |
| 8 | “Nobody at the table remembers what [A] and [B] fell out about. Nobody is asking.” | Warm and true to how feuds work. “Nobody remembers” is a claim about other guests. | “Everyone has forgotten what [A] and [B] fell out about except [A] and [B].” | ★★★★ |
| 9 | “[A] and [B] are at the same table, being extremely polite about it.” | Accurate, mild, no specific image. | “[A] and [B] are at the same table and have decided to be legendary about it.” | ★★★ |
| 10 | “Old friends, old falling-out, same table.” | Too clipped; reads as a caption for a photo. | “An old falling-out, two new chairs.” | ★★★ |

**Top 3:** #1 (keep), #3, #2.


## Exes

**Current:** “[A] and [B] had moved on. To adjacent seats, as it happens.” *(GLM-5.4 round, Dec 10. It replaced “[A] and [B] shared a table, a bread basket, and absolutely no eye contact.”)*

The first review left the exes caption out. On Dec 10 the user asked for a review of every incident message, then for ten more riffs on “[A] and [B] thought they had moved on.”

### GLM-5.4 — Exes (Dec 10)

**First ten:**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line (“shared a table, a bread basket, and absolutely no eye contact”). | The rule of three lands, and “no eye contact” is the only item they didn't share. | **keep** | ★★★★★ |
| 2 | “[A] and [B] used to date. Now they share a tablecloth.” | Short and painful-sweet. “Used to date” is blunter than the rest of the voice. | “[A] and [B] once shared everything. Tonight, a tablecloth.” | ★★★★ |
| 3 | “[A] and [B] have history. The seating chart has a sense of humour.” | The chart as prankster is fun but repeats the feud's blame-the-chart move. | “[A] and [B] have history, and the seating chart has a sense of humour about it.” | ★★★ |
| 4 | “Everything between [A] and [B] is in the past, except the seating.” | Clean, aphoristic, slightly sad. | **keep** | ★★★★★ |
| 5 | “[A] and [B] agreed the wedding was beautiful. That was the whole conversation.” | Invents dialogue. Charming though. | “[A] and [B] managed one conversation about the flowers. It is not going well.” | ★★★ |
| 6 | “[A] and [B] were together for two years. They have been at this table for ten minutes.” | Invents a duration. | “However long [A] and [B] were together, this table feels longer.” | ★★★★ |
| 7 | “[A] and [B] arrived separately, sat together, and regretted the sitting.” | The triple is neat; “regretted” assigns a feeling. | “[A] and [B] arrived separately and are leaving at different times. The table is the only thing they share.” | ★★★ |
| 8 | “The bread basket between [A] and [B] has never been so interesting.” | Concrete and funny; relies on a prop the scene may not have. | **keep** | ★★★★ |
| 9 | “[A] and [B] have both moved on. Neither has moved chairs.” | The best turn in the set: “moved on” against “moved chairs”, and the player is the one who can move the chairs. | **keep** | ★★★★★ |
| 10 | “It's not awkward. Okay, it's a little awkward.” | Wrong voice entirely: the columnist never says “okay”. | “It is not awkward. It is, perhaps, a little awkward.” | ★★ |

**Top 3:** #9, #1 (keep), #4.

**Second ten, riffs on “[A] and [B] thought they had moved on.”** **The user picked #8.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | “[A] and [B] thought they had moved on. Then they were given the same table.” | Clean, but the second half is flat. | “[A] and [B] thought they had moved on. Then someone seated them together.” | ★★★★ |
| 2 | “[A] and [B] thought they had moved on. The seating chart had other ideas.” | The chart as a character, which the feud line already does. | “[A] and [B] thought they had moved on. The place cards disagreed.” | ★★★★ |
| 3 | “[A] and [B] thought they had moved on. They had merely moved tables.” | Best of the set: “moved” three ways, and it is literally what the player did to them. | **keep** | ★★★★★ |
| 4 | “[A] and [B] thought they had moved on. They had not moved far.” | Good; “not far” is vaguer than “tables”. | **keep** | ★★★★ |
| 5 | “[A] and [B] thought they had moved on. It turns out you can move on and still be seated next to it.” | True and funny, but long and clunky by the end. | “You can move on, [A] and [B] find, and still be seated beside it.” | ★★★ |
| 6 | “[A] and [B] thought they had moved on. Nobody told the seating chart.” | Same chart joke again. | “[A] and [B] thought they had moved on. Nobody told the venue.” | ★★★ |
| 7 | “[A] and [B] thought they had moved on. They are now one chair apart from their past.” | Poetic; overwrought for the voice. | “[A] and [B] thought they had moved on. Their past has the next chair.” | ★★★★ |
| 8 | “[A] and [B] thought they had moved on, and they had, to adjacent seats.” | The aside lands well; grammar slightly crooked. | “[A] and [B] had moved on. To adjacent seats, as it happens.” | ★★★★ |
| 9 | “[A] and [B] thought they had moved on. They are both being very mature about the bread.” | Funny callback to the old line's bread basket; “very mature” is a little smug. | “[A] and [B] thought they had moved on. Both are being extremely mature about the bread basket.” | ★★★★ |
| 10 | “[A] and [B] thought they had moved on. Moving on did not include a seating plan.” | Good logic, weaker rhythm. | “[A] and [B] thought they had moved on. It had not occurred to either of them that this involved chairs.” | ★★★ |

**Top 3:** #3, #1, #8. **Shipped: #8**, the user's pick, which drops the repetition of “thought they had”.

## Generic fallback

**Current:** “[A] and [B] have history and, as of tonight, adjacent chairs.” *(GLM-5.4 round, Dec 10, the user's pick. It replaced “At [Table], [A] and [B] have been seated side by side. A remarkably formal hello follows.”)*

Reached only for a relationship kind the captions don't name. Nothing reaches it today, so it is insurance.

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line. | Fine, but “remarkably formal” is doing a lot of work for a line that never shows. | **keep** | ★★★ |
| 2 | “[A] and [B] are side by side at [Table], and both are being very grown up about it.” | “Grown up” is warmer than “formal”. | **keep** | ★★★★ |
| 3 | “[A] and [B], side by side at [Table]. The table wishes them luck.” | Table-as-onlooker; fits, since every table has bystanders. | **keep** | ★★★★ |
| 4 | “[A] and [B] have history and, as of tonight, adjacent chairs.” | Clean, and true of any kind. | **keep** | ★★★★ |
| 5 | “[A] and [B] are seated together. We will know more by dessert.” | Columnist's tease; promises a later fact. | “[A] and [B] are seated together. Ask again by dessert.” | ★★★ |
| 6 | “[A] and [B]: one table, two histories, no comment.” | Newspaper-y but choppy. | “[A] and [B] share a table tonight. This column has no further comment.” | ★★★ |
| 7 | “Side by side at [Table], [A] and [B] are observing the strictest of truces.” | Good; “truce” edges toward conflict language the voice avoids. | “Side by side at [Table], [A] and [B] are observing a truce of impressive strictness.” | ★★★ |
| 8 | “[A] and [B] were seated side by side. Someone will be hearing about this.” | Vague threat; unkind. | “[A] and [B] were seated side by side. Someone will be hearing about this, and it may be this column.” | ★★★ |
| 9 | “[A] and [B] have a past, and now a table in common.” | Short, neutral, safe. | **keep** | ★★★★ |
| 10 | “At [Table], [A] and [B] said hello. It was a model hello. It will not be repeated.” | Rhythmic and funny. | **keep** | ★★★★ |

**Top 3:** #4, #9, #10. **Shipped: #4**, the user's pick.

## Debt

**Current:** “The favour between [A] and [B] has been promoted from ‘someday’ to ‘between courses.’” *(Qwen4 #3 from this round; kept by the user on Dec 10, with “favor” corrected to “favour” to match the ribbon label)*

**Replace.** This could describe any conflict, and the code orders the two guests by ID, not by who owes whom. The alternatives make the debt the joke without guessing its direction or assuming it’s money.

**Follow-up shortlist:** Kimi #2 (“one outstanding favour”) and Qwen4 #3 (“promoted from someday to between courses”) are the leading options. MiMo #2 (“within small-talk range”) is another strong contender.

### Initial review — Debt

1. **The seating chart put [A] and [B] next to each other. The outstanding debt came up without an invitation.**
2. [A] and [B] were neighbours for the evening. One of them was still owed a favour.
3. [A] and [B] had adjacent seats and unfinished business. Only the seats were assigned.
4. At [Table], a debt that could have waited was suddenly one chair away.
5. [A] and [B] had plenty to catch up on. One item, in particular, was overdue.

### Kimi — Debt

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “At [Table], [A] found [B] precisely the person they had hoped to avoid.” | Assigns avoidance to A and could describe any bad history; the favour vanishes. | “At [Table], [A] and [B] had an old favour for company. It was not on the guest list.” | ★★★★★ |
| 2 | “At [Table], [A], [B], and one outstanding favour took their seats.” | Efficient third-party joke; literally seating the favour is unnecessarily heavy staging. | “At [Table], [A] and [B] were joined by a third party: one outstanding favour.” | ★★★★★ |
| 3 | “At [Table], an old favour sat between [A] and [B].” | Compact, but “between” invents a physical position beyond adjacency. | “At [Table], an old favour attended alongside [A] and [B].” | ★★★★☆ |
| 4 | “At [Table], [A] and [B] discovered that some favours have excellent table-finding skills.” | Playful, but the anthropomorphism is a little broad. | “At [Table], [A] and [B] learned that an outstanding favour can always find its table.” | ★★★★☆ |
| 5 | “At [Table], [A] and [B] shared a table, a seating plan, and an unfinished favour.” | The three-item construction echoes the exes benchmark too closely. | “At [Table], the guest list named [A] and [B]; the margins mentioned an old favour.” | ★★★★★ |
| 6 | “At [Table], [A] and [B] had history for dessert. History had kept notes.” | The dessert aphorism is vague, and “notes” suggests evidence the game does not contain. | “At [Table], [A] and [B] had an old favour on the agenda, despite its absence from the printed one.” | ★★★★☆ |
| 7 | “At [Table], [A] and [B] were reminded that a favour can outlast its original seating arrangement.” | Accurate but explanatory rather than comic. | “At [Table], [A] and [B] found that an old favour had made the journey without needing directions.” | ★★★☆☆ |
| 8 | “At [Table], [A] and [B] made room for an old favour and its extremely good memory.” | The memory joke is serviceable but familiar; “made room” adds needless staging. | “At [Table], [A] and [B] were accompanied by an old favour with an excellent memory of its own.” | ★★★☆☆ |
| 9 | “At [Table], [A] and [B] had an old favour to consider. The centrepiece offered no guidance.” † | The toy-like cutaway is charming, but the centrepiece becomes an unnecessary invented prop. | “At [Table], [A] and [B] had an old favour to consider. The place cards had left that column blank.” | ★★★★☆ |
| 10 | “At [Table], [A] and [B] sat down; an old favour opened its notebook.” † | Strong columnist scene, but the notebook and literal action overclaim the staging. | “At [Table], [A] and [B] came with an old favour attached; the society column took note.” | ★★★★☆ |

**Top three:**  
1. **#2** — cleanest one-line joke; preserves the favour while assigning neither role nor motive.  
2. **#1** — warmer wedding imagery and an excellent guest-list payoff.  
3. **#5** — most distinctive society-column treatment, though more elliptical.

**Recommendation: #2.** “At [Table], [A] and [B] were joined by a third party: one outstanding favour.”

### MiMo — Debt

1. **"At [Table], an unmentioned favour sits between [A] and [B] like an extra place setting."** Direction-free, wedding noun, states the evidence; a place setting doesn't naturally sit *between* two guests and misses the game's own object. → **"At [Table], an unmentioned favour sits between [A] and [B] like a place card with no name on it."** ★★★★★
2. **"A favour is owed between [A] and [B], and the seating plan has placed it within small-talk range."** Clear, funny, direction-neutral; slight meta (blaming the plan — already established voice). **Keep.** ★★★★
3. **"…far too gracious to each other. There is a favour in the room and everyone can feel it."** "Far too gracious" is the joke, but "everyone can feel it" needs bystanders who may not exist. → **"At [Table], [A] and [B] are being far too gracious to each other — a favour is doing all the talking."** ★★★★
4. **"…someone is owed a favour and both are pretending it is a secret."** Direction-safe and funny, but the favour isn't a secret, just unmentioned — "pretending" invents conspiracy. → **"Between [A] and [B] at [Table], a favour is owed and both are treating it like a secret."** ★★★★
5. **"A favour is owed between [A] and [B]; both have decided tonight is not the evening. Both are correct."** Best rhythm and kindest punchline in the whole deliverable; elliptical ("not the evening" for what) and drops the table. → **"At [Table], a favour is owed between [A] and [B]; both have decided this is not the night to mention it. Both are correct."** ★★★★½
6. **"At [Table], [A] and [B] have made the favour the third guest neither will introduce."** Funny, direction-free, wedding-y; mild physical stretch (a third guest implies a spare chair). **Keep.** ★★★★
7. **"Owing a favour is one thing; being seated beside the ledger is another. [A] and [B] at [Table] know the difference."** "The ledger" is good, but clause two is unclear and "know the difference" asserts their view. → **"At [Table], [A] and [B] sit either side of a favour, and the ledger stays closed."** ★★★★
8. **"The seating plan did not know about the favour. [A] and [B] at [Table] have not forgotten it."** Charming, symmetric, in-world; slight character claim ("have not forgotten") but grounded in a stored ribbon. **Keep.** ★★★★
9. **"…each waiting for the other to bring up a favour that neither will bring up."** Comic loop works and is perfectly direction-neutral; 20+ words with "bring up" twice. → **"At [Table], [A] and [B] are each waiting for the other to mention the favour. Neither will."** ★★★★
10. **"Between [A] and [B], a favour is outstanding; at [Table], the dessert menu has become riveting."** Good wedding beat, but clause one reads like a ledger entry and "outstanding" is formal. → **"At [Table], [A] and [B] have both discovered the dessert menu. The favour can wait."** ★★★★

**Rank:** 1) #1 2) #5 3) #9 → **Winner: #1** ("…like a place card with no name on it.") — one image, evidence exact, direction never implied, and it rhymes with the game's core object.

### Qwen4 — Debt

1. **"At [T], [A] found [B] precisely the person they had hoped to avoid."** — Funny, but it's the *avoidance* joke: it duplicates the feud's emotional beat and hides the only evidence the row has (a favour). → Keep as a variant, prefer a favour-anchored line. **★★★☆☆**
2. **"At [T], [A] and [B] are adjacent, and one of them still owes the other something."** — Exactly the right honesty ("something", not money, not who), but it stops dead. → **"…and one of them owes the other a favour. Neither has mentioned it, which is how the whole table knows."** **★★★★☆**
3. **"The favour between [A] and [B] has been promoted from someday to between courses."** — The seating chart's *timing* is the joke, which is the game's actual premise. No quotes needed. Keep. **★★★★★**
4. **"At [T], [A] and [B] are seated together. The favour between them is not."** — Tight parallel pun; a great one-liner, but pun-only with no wedding texture. → Keep, or pair it with the mechanical line so the beat isn't carrying itself. **★★★★☆**
5. **"[A] and [B] at [T]: one favour outstanding, one table shared."** — Ledger/headline rhythm suits The Place Card Post, but it reads like a data row rather than prose. → **"[A] and [B] at [T]: one shared table, one favour still outstanding."** **★★★★☆**
6. **"Somebody owes somebody at [T], and the somebody now has a neighbour."** — Good comic scaffolding, but "the somebody" makes the *game* sound unsure. → **"At [T], the owing can at last be done at length, over courses."** **★★★☆☆**
7. **"At [T], the favour between [A] and [B] is within speaking distance and still unopened."** — "Unopened" is a concrete envelope image and it's honest about direction. Strong. → Keep; optionally "…and now within arm's reach." **★★★★★**
8. **"A favour owed is a favour owed, and at [T] it has a neighbour."** — The proverbial opening is filler. → **"At [T], the favour between [A] and [B] has a neighbour now."** **★★★☆☆**
9. **"[A] and [B] are next to each other at [T]. Neither mentions the favour; both are extremely aware of it."** — True social observation, but the second clause explains the joke instead of trusting it. → **"…Neither mentions the favour, which is how everyone at [T] knows about it."** **★★★★☆**
10. **"At [T], [A] and [B] have an unresolved favour, an empty seat between them, and dessert."** — Contradicts the graph: the query requires `NEXT_TO`, so there is no gap. → **"[A] and [B] are adjacent at [T]. Adjacent is not settled."** **★★★★☆**

**Top 3:** 1) #3 "promoted from someday to between courses" · 2) #7 "within speaking distance and still unopened" · 3) #4 "seated together. The favour is not."
**Winner: #3.** It names the mechanic (a favour, unresolved), assumes no roles, and the punchline *is* the game: the chart promoted a private debt to a public appointment.

### GLM-5.4 — Debt (Dec 10, second round)

**Constraint:** the direction is not available to the caption, so no candidate may say who owes whom. **The user kept the line, with “favor” corrected to “favour”.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line. | Sharp and direction-free. “Promoted” is boardroom vocabulary in a voice that otherwise says “favour” and “place cards”. | **keep** | ★★★★ |
| 2 | “[A] and [B] are joined at dinner by an old favour.” | Quietly funny third-guest joke, no direction. | “[A] and [B] are joined at dinner by one outstanding favour.” | ★★★★★ |
| 3 | “There is a favour between [A] and [B], and it has just been seated.” | The favour-as-guest joke again, more explicit. | “There is an unpaid favour between [A] and [B], and tonight it has a seat.” | ★★★★ |
| 4 | “[A] and [B] have something to discuss. Neither is discussing it.” | Perfectly direction-free, very true. | **keep** | ★★★★ |
| 5 | “One of [A] and [B] owes the other. The bread arrives first.” | Says “one of”, which is honest, and the bread line is good comic timing. | “One of them owes the other. The bread has arrived to give them something to do.” | ★★★★ |
| 6 | “A favour between [A] and [B] is now within reach of the starter course.” | Muddled distances. | “The favour between [A] and [B] has been moved up: it is now between the soup and the toast.” | ★★★ |
| 7 | “[A] and [B] are being exceptionally gracious to each other.” | Dry and true, but gives no hint of a debt. | “[A] and [B] are being exceptionally gracious to each other, which is how you can tell.” | ★★★★ |
| 8 | “Someday, [A] and [B] will settle up. Tonight they settle for neighbouring chairs.” | The settle / settle pun works. | **keep** | ★★★★ |
| 9 | “[A] and [B] have an arrangement. It is not the seating kind.” | Too cryptic. | “[A] and [B] have an understanding. It is not the seating kind.” | ★★★ |
| 10 | “The favour between [A] and [B] was due someday. Someday has a table number.” | Strong; the abstraction getting a table number is the game's own joke. | **keep** | ★★★★★ |

**Top 3:** #10, #2, #8.

**Not a copy problem, found during this round:** debt is not in the scoring rules. A player gets no warning in Planner's notes that two people with a debt are seated together; it surfaces only as a spark at the reception. Feuds and exes each have an “apart” rule. Logged in `LOG.md`.


## Taking sides

**Current:** “[A] has decided this is their business now.” *(GLM-5.4 round, Dec 10: replaced “At [Table], [A] took a side and turned the argument into a group project.”, which was Kimi #3 from this round)*

**Replace.** The joiner is already at this table, and the stored second name is not necessarily the ally. The fallback “who took notice” understates what happened. The five options avoid guessing which guest they backed.

**Follow-up shortlist:** Two edited options: “At [Table], [A] took a side, turning a seating problem into a group project.” Or: “At [Table], [A] took a side. So much for being a bystander.”

### Initial review — Taking sides

1. **[A] wasn’t part of the disagreement at [Table]. A friend or relative was, which turned out to be close enough.**
2. [A] came to [Table] as a guest and joined the discussion as an interested party.
3. [A] could have stayed out of it. That would have made for a much shorter conversation.
4. The disagreement at [Table] had two participants until [A] declined to remain a spectator.
5. [A] took a side at [Table]. The place cards had only asked them to take a seat.

### Kimi — Taking sides

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “Word of the trouble at [Table] reached [A], who took notice.” | “Took notice” loses the actual taking-sides mechanic. | “At [Table], [A] found that loyalty had saved them a place in the discussion.” | ★★★★★ |
| 2 | “At [Table], [A] joined in, bringing an opinion from home.” | “From home” falsely favours family over friendship and muddies the origin. | “At [Table], [A] joined the discussion with loyalty prepared and an opinion ready.” | ★★★★☆ |
| 3 | “At [Table], [A] took a side. The discussion became a group project.” | Good playable escalation; joining the two thoughts improves the cause-and-effect. | “At [Table], [A] took a side, neatly turning a seating problem into a group project.” | ★★★★★ |
| 4 | “At [Table], [A] offered support. The place cards called a committee meeting.” | The place-card committee overwhelms the joiner’s action. | “At [Table], [A] took a side; the place cards recognised a committee when they saw one.” | ★★★★☆ |
| 5 | “At [Table], [A] decided neutrality could manage perfectly well without them.” | Crisp, but it assumes A previously occupied a neutral position. | “At [Table], [A] declined the available post of neutral observer.” | ★★★★☆ |
| 6 | “At [Table], [A] put a loyal thumb on the conversational scales.” | Two idioms collide, and the physical thumb adds nothing. | “At [Table], [A] lent the discussion a loyal voice and a firmer sense of direction.” | ★★★☆☆ |
| 7 | “At [Table], [A] entered on a tide of loyalty. The argument made room.” | Overwritten and too grand for the reception’s toy scale. | “At [Table], [A] joined in; loyalty had evidently read the seating plan.” | ★★★★☆ |
| 8 | “At [Table], [A] took a side before anyone had finished defining the question.” | Brisk and funny, but the invented timing does too much of the work. | “At [Table], [A] took a side with the confidence of someone who had already reached the important part.” | ★★★☆☆ |
| 9 | “At [Table], [A] joined the discussion. A second place card seemed to lean in.” † | The concrete image is appealing, but “second place card” is spatially ambiguous. | “At [Table], [A] joined the discussion; one more place card acquired an editorial position.” | ★★★★☆ |
| 10 | “At [Table], [A] added a loyal opinion to a discussion that had been managing without one.” | The dry close works; “loyal opinion” is needlessly abstract. | “At [Table], [A] added some loyalty to a discussion that had been managing perfectly well without it.” | ★★★★☆ |

**Top three:**  
1. **#3** — clearest mechanical caption and the strongest self-contained escalation joke.  
2. **#1** — warmest expression of unnamed loyalty, with no overclaim about the prior exchange.  
3. **#5** — compact formal-appointment comedy, though less explicit about friendship/family.

**Recommendation: #3.** “At [Table], [A] took a side, neatly turning a seating problem into a group project.”

### MiMo — Taking sides

1. **"At [Table], [A] has taken a side — a friend's, and only a friend's."** States precisely the stored evidence (friend link, `partyCount = 1`), no ally name, dash gives snap. Slightly terse. **Keep.** ★★★★½
2. **"At [Table], [A] has joined the conversation as a plus-one."** Best wedding noun in the set, instantly funny — but doesn't say a side was taken or why. → **"At [Table], [A] has joined the conversation as a plus-one to a friend."** ★★★★
3. **"Word of the trouble at [Table] reached [A], who arrived already holding a position."** Good rhythm, funny turn — but both "reached" and "arrived" imply distance; `[A]` is seated at this very table. → **"The trouble at [Table] had barely begun before [A] had a position."** ★★★★
4. **"At [Table], [A] has stopped listening to both sides and started listening to one."** Sharp antithesis; invents prior attentiveness to both sides (narrated staging only, no mechanic). **Keep, flagged.** ★★★★
5. **"A friend of one party is all [A] needs: at [Table], the side has been chosen."** Precise evidence, but "the side has been chosen" is cliché and grand. → **"A friend in the trouble was all it took: at [Table], [A] now has a side."** ★★★★
6. **"The trouble at [Table] has acquired a spokesperson: [A], loyal to exactly one of the parties."** Funny, "exactly one" mirrors the rule, no ally name; "spokesperson" mildly formal. **Keep.** ★★★★
7. **"…picked a side with the serene certainty of someone who has always had one."** Voice-perfect adverb, but "always had one" invents a permanent character trait. → **"At [Table], [A] has picked a side with the serene certainty of someone with a friend in it."** ★★★★
8. **"At [Table], [A] has joined the disagreement in support of a friend."** Factually exact, zero joke — reads like a log line. → **"At [Table], [A] has joined the disagreement in support of a friend — politely, and completely."** ★★★½
9. **"Word of the trouble at [Table] reached [A], who took the only side they were ever going to take."** Great inevitability line, but same distance problem as #3 plus destiny flavour. → **"At [Table], [A] took the only side they were ever going to take — a friend was involved."** ★★★★
10. **"At [Table], [A] has become a rooting section of one."** Funny and precise (this incident's `INVOLVES` holds only `[A]`), but omits the friend link. → **"At [Table], [A] has become a rooting section of one — for a friend."** ★★★★

**Rank:** 1) #1 2) #6 3) #3 → **Winner: #1** ("…a friend's, and only a friend's.") — says exactly what the graph stores, uses no ally name, and the constraint *is* the joke.

### Qwen4 — Taking sides

1. **"Word of the trouble at [T] reached [J], who took a side without being asked."** — Honest, but "without being asked" is a judgement we don't simulate. → **"Word of the trouble at [T] reached [J], who has since taken a side and informed the table."** **★★★★☆**
2. **"[J] has joined the argument at [T] without hearing the beginning of it."** — Best honesty-in-a-joke in the whole deliverable: the joiner *only* ever hears the incident. Kind, funny, no ally needed. Keep. **★★★★★**
3. **"[J] did not cause the trouble at [T]. [J] is, however, extremely available about it."** — Very funny; the only worry is that the sarcasm aims at the guest rather than the choreography (the voice rule's line). It stays affectionate. Keep. **★★★★☆**
4. **"[J] has taken the side of someone at [T] and will not say which."** — Plays with the missing ally, but the ribbons are *drawn*, so the UI contradicts the line. → **"[J] has taken a side at [T]. The ribbons already show which."** **★★★☆☆**
5. **"At [T], [J] declared for somebody, at a volume the whole table could vote on."** — Great, and it quietly sets up wave 2. → Keep; "at a volume the table could vote on" over the flatter "loudly enough to be heard at the next table" (which presumes a NEAR table exists). **★★★★☆**
6. **"[J] took a side at [T] before dessert, which is early for anybody."** — Dry, kind, uses the reception's own timeline. Solid runner-up. **★★★★☆**
7. **"The table at [T] now has a defender, and the defender has opinions."** — "has opinions" is a worn internet beat. → **"The table at [T] has a defender now, and that defender has history."** **★★★☆☆**
8. **"Word reached [J] at [T], and [J] arranged the table accordingly."** — "Arranged the table accordingly" is superb understatement: it implies a whole social realignment in four words. → Keep. **★★★★★**
9. **"[J] has sided with someone at [T] and is now the table's most invested bystander."** — "Most invested bystander" is the funniest phrase here and it's honest (a bystander who is now involved). → Keep. **★★★★☆**
10. **"[A] and [B] had history. [J], who was seated at [T], now has a position."** — Deadpan enumeration is charming but clinical; it also assumes [A]/[B] are at [J]'s table (true in wave 1, but it doubles the cast in one line). → **"[J] had no history with anyone at [T]. [J] now has a position."** **★★★☆☆**

**Top 3:** 1) #2 "without hearing the beginning of it" · 2) #8 "arranged the table accordingly" · 3) #9 "most invested bystander"
**Winner: #2.** It turns the engine's limitation (the joiner only ever receives an incident) into the joke, and it's the one line that makes a *good* seating outcome still generate a beat.

### GLM-5.4 — Taking sides (Dec 10, second round)

**Constraint:** only the joiner's name is given; the ally must not be named or guessed. **The user picked #6.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line (“turned the argument into a group project”). | “Group project” is a strong, modern laugh. It may read as office/school slang beside “place cards”. | **keep** | ★★★★ |
| 2 | “[A] was not part of this. [A] is now part of this.” | Blunt and very funny. | “[A] was not in this conversation. [A] is now in this conversation.” | ★★★★★ |
| 3 | “[A] joined the argument without being asked, which is the fastest way to join.” | Good observation, long. | “[A] joined in uninvited, which is the traditional way.” | ★★★★ |
| 4 | “Loyalty has a seat at [Table], and today it's [A]'s.” | Elegant; names loyalty, the real mechanic (friend/family link). | **keep** | ★★★★ |
| 5 | “[A] heard both sides and picked one immediately.” | Good; “heard both sides” invents deliberation. | “[A] was given both sides and needed neither.” | ★★★★ |
| 6 | “[A] has decided this is their business now.” | The cleanest statement of the mechanic. | **keep** | ★★★★★ |
| 7 | “The argument at [Table] gained a member.” | Dry, a little flat. | “The disagreement at [Table] has taken on a member.” | ★★★ |
| 8 | “[A] came to [Table] for the canapés and stayed for the dispute.” | Funny; invents a motive and canapés. | “[A] came for the reception and stayed for the disagreement.” | ★★★ |
| 9 | “Blood is thicker than seating charts.” | Great proverb twist, but the link may be friendship, not family. | “Loyalty, it turns out, reads the seating chart differently.” | ★★★ |
| 10 | “[A] took a side with the confidence of someone who had always had one.” | Good beat. | **keep** | ★★★★ |

**Top 3:** #6, #2, #4.

**Shipped: #6.** It no longer names the table; the beat card shows the table in its footer, so nothing is lost on screen.


## Spillover

**Current:** “The argument next door picked up [A].” *(shipped before this review and kept by the user on Dec 10, after a second round of ten)*

**Replace.** “Still” makes it sound as if the same table kept talking. This is the moment the trouble **reaches another table** and pulls in a specific person. That’s the game’s premise paying off; the caption should make it visible.

**Follow-up shortlist:** Kimi #4 explains the connection; MiMo #4 lands the joke faster.

### Initial review — Spillover

1. **[A] was seated at [Table], a whole table away. That turned out not to be far enough.**
2. [A] had a seat at [Table]. The disagreement had started elsewhere, but it found them anyway.
3. The trouble gained a new table and, in [A], a new participant.
4. The place cards kept [A] at [Table]. They did no such thing for the conversation.
5. At [Table], [A] got drawn into a disagreement they hadn’t even been seated near enough to start.

### Kimi — Spillover

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “By dessert, the seating at [Table] was still the subject of conversation.” | Omits both the new participant and the reason this table became involved. | “By dessert, [A] at [Table] had acquired a neighbouring table’s concerns. Loyalty does not respect floor plans.” | ★★★★★ |
| 2 | “At [Table], [A] discovered that a seat at one table is no protection from loyalty to another.” | Strong spatial mechanic; “protection” is slightly severe for the cozy register. | “At [Table], [A] discovered that a seat at one table is no exemption from loyalty to another.” | ★★★★★ |
| 3 | “At [Table], [A] joined the proceedings. A neighbouring table had made the introduction.” | “Introduction” suggests an unidentified messenger. | “At [Table], [A] joined the neighbouring discussion by the shortest available route: a personal connection.” | ★★★★☆ |
| 4 | “At [Table], [A] picked up the thread from a nearby table. It was attached to someone they knew.” | Excellent ribbon logic, but “someone they knew” undersells the friend/family tie. | “At [Table], [A] picked up a thread from the next table; loyalty was holding the other end.” | ★★★★★ |
| 5 | “At [Table], [A] received an unsolicited briefing from the next table.” | “Briefing” is corporate and implies a specific messenger. | “At [Table], [A] received the neighbouring table’s news and an immediate interest in the outcome.” | ★★★★☆ |
| 6 | “At [Table], [A] became involved. The seating chart had drawn a line; the guest list had not.” | Strong spatial/social contrast, but the first sentence is merely functional. | “At [Table], [A] became involved. The floor plan said ‘nearby’; the guest list said ‘relevant’.” | ★★★★★ |
| 7 | “At [Table], [A] took up a neighbouring table’s cause. The reception had developed regional administration.” | “Cause” implies formal allegiance; “regional administration” is too dry. | “At [Table], [A] joined in. The reception had opened a branch office.” | ★★★★☆ |
| 8 | “At [Table], [A] found the next table’s conversation had followed them home.” | “Followed them home” gets the spatial direction and register wrong. | “At [Table], [A] found that the next table’s concerns travelled very well on a familiar connection.” | ★★★☆☆ |
| 9 | “At [Table], [A] joined in. Loyalty, it turns out, is quite happy to walk between tables.” | Direct and playful; the explanatory “it turns out” can go. | “At [Table], [A] joined in; loyalty had made the short trip between tables.” | ★★★★☆ |
| 10 | “By dessert, [A] at [Table] had become part of a story with a larger seating area.” | Fresh spatial escalation, but initially too abstract. | “By dessert, [A] at [Table] had joined the story, which had acquired a small dining district of its own.” | ★★★★☆ |

**Top three:**  
1. **#4** — best visual accompaniment to a lit ribbon and NEAR sightline; concise and fully grounded.  
2. **#1** — fullest explanation of participant, source proximity, and loyalty.  
3. **#6** — sharpest floor-plan/guest-list contrast, though slightly more aphoristic.

**Recommendation: #4.** “At [Table], [A] picked up a thread from the next table; loyalty was holding the other end.”

### MiMo — Spillover

1. **"At [Table], [A] is keeping one ear on their own table and the rest on the neighbour's."** Vivid, but reads as eavesdropping rather than recorded involvement and drops the friend link. → **"At [Table], [A] is keeping one ear on their own table and the rest on the neighbour's — a friend is over there."** ★★★★
2. **"Neighbouring tables share more than dessert: [A] at [Table] has a friend in the thick of it."** Wedding noun + exact evidence; setup and punchline don't quite click. → **"Neighbouring tables share more than dessert: [A] at [Table] has a friend in the trouble next door."** ★★★★
3. **"The next table's trouble has reached [A] at [Table], who happens to know at least one person in it."** Dry, honest, exactly the evidence (≥1 link, unnamed); a touch listless, no wedding texture. **Keep.** ★★★½
4. **"At [Table], [A] has been drafted into a disagreement they were not seated for."** Sharpest joke in the deliverable — "not seated for" is the game's whole thesis — but "drafted" is conscription-flavoured. → **"At [Table], [A] has been roped into a disagreement they were not seated for."** ★★★★★
5. **"By dessert, [A] at [Table] had an opinion about the next table's evening."** Timing beat is nice, but "an opinion" understates involvement and "by dessert" is already spent on the incumbent wave-2 line. → **"At [Table], [A] is following the neighbouring table's evening with the focus of a friend."** ★★★★
6. **"A seat away: [A] at [Table] has a friend in the trouble at the next table and a ringside view."** "Ringside" is boxing imagery (off-tone) and "a seat away" is spatially wrong — they're a table away. → **"A table away: [A] at [Table] has a friend in the trouble and a clear view of it."** ★★★★
7. **"At [Table], [A] has taken the neighbouring table's trouble personally, which is what friends are for."** Echoes the masthead, states the link obliquely, warm punchline; slight risk "personally" reads as offence taken against `[A]`. **Keep.** ★★★★
8. **"The trouble at the next table has found [A] at [Table], who knows someone in it and now has a stake in it."** Clear evidence chain; "stake" is businesslike. → **"The trouble next door has found [A] at [Table], who has a friend in it and therefore an interest."** ★★★★
9. **"At [Table], [A] has begun monitoring the next table's evening with the seriousness it deserves."** "Monitoring" is funny (bureaucratic, kind), but gives no reason `[A]` is involved. → **"At [Table], [A] has begun monitoring the next table's evening with the seriousness of a friend."** ★★★★
10. **"The seating plan's reach is longer than it looks: [A] at [Table] is in the next table's trouble, on a friend's account."** Good double meaning on "reach"; long, and "on a friend's account" flirts with OWES/ledger vocabulary. → **"The seating plan reaches further than it looks: [A] at [Table] is in the next table's trouble, thanks to a friend."** ★★★★

**Rank:** 1) #4 2) #7 3) #6 → **Winner: #4** ("…roped into a disagreement they were not seated for.") — the joke only this game can tell, no names needed, no link invented.

### Qwen4 — Spillover

1. **"By dessert, the seating at [T] was still the subject of conversation."** — Warm and in-voice, but silent about the sightline the player is watching light up. → **"By dessert, the conversation had crossed the sightline to [T], where it is still going."** **★★★★☆**
2. **"The near tables were a social mistake. [J] knows about it now."** — Self-aware and it blames the player lovingly; risk of reading as a scold. Keep. **★★★★☆**
3. **"[J] at [T] is now involved in an incident at a table [J] can see from here."** — Graph-true but flat; "can see from here" is the good half. → **"[J] at [T] is now involved in something happening one sightline away."** **★★★★☆**
4. **"One friend, one sightline, one table over: [J] is involved."** — Good tricolon that states the mechanic; but "one friend" is a claim (the link may be `FAMILY_OF`). → **"One link on the ribbons, one sightline, one table over: [J] is involved."** **★★★★☆**
5. **"By dessert, [J] could recount the incident next door in some detail, and with feeling."** — Strong: timeline marker, honest about distance, and "with feeling" is the kicker. → Keep. **★★★★★**
6. **"Trouble is contagious at close range. [T] has now caught it."** — "Contagious" slides back toward the epidemic metaphor the spec retired. → **"Trouble travels one table at a time. [T] has now caught it."** **★★★★☆**
7. **"[J] was having a perfectly good evening at [T] until the sightline did its work."** — "Did its work" is stock. → **"[J] was having a perfectly good evening at [T], right up until the sightline."** **★★★☆☆**
8. **"The neighbouring table has a problem. [T] has a witness."** — Crisp antithesis, but "witness" is courtroom-flavoured. → **"The neighbouring table has a problem, and [T] has somebody who remembers it differently."** **★★★★☆**
9. **"Nobody seated [J] for this. [J] came anyway."** — Funnest line in the category and exactly true: [J] arrives by social link, not by place card. Only ambiguity: [J] *is* seated at [T]. → Keep, or disambiguate: *"Nobody seated [J] into this. The sightline did."* **★★★★★**
10. **"One table over, the same conversation is now happening at [T], with [J] in it."** — Clean, plain, low wit. → **"[T] is one table over, and the same conversation is happening again with [J] in the middle."** **★★★☆☆**

**Top 3:** 1) #9 "Nobody seated [J] for this." · 2) #5 "in some detail, and with feeling" · 3) #8 "somebody who remembers it differently"
**Winner: #9.** It's the only candidate that makes the *mechanic* the punchline while staying kind, and it's two sentences — which matters when it lands on a dimmed board.

### GLM-5.4 — Spillover (Dec 10, second round)

**Constraint:** the joiner is at a neighbouring table, linked to someone involved. The caption gets only the joiner's name. **The user kept the shipped line.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line. | Short, active, and “picked up” suggests both hitching a ride and being recruited. It omits that [A] is at another table, which is the whole wave. | **keep** | ★★★★ |
| 2 | “[A] was at the next table. That turned out not to be far enough.” | Makes the distance the joke; the game's thesis in one line. | **keep** | ★★★★★ |
| 3 | “[A] had a perfectly good table of their own. They have left it, socially.” | Good; “left it socially” is a slightly odd construction. | “[A] has a perfectly good table of their own, and has left it in spirit.” | ★★★★ |
| 4 | “Trouble travels. It has just reached [A].” | Punchy, generic. | “Trouble travels one table at a time. It has just reached [A].” | ★★★★ |
| 5 | “[A] heard something familiar at the next table and went to look.” | “Went to look” implies standing up; the guest stays seated. | “[A] heard something familiar at the next table and has stopped eating.” | ★★★★ |
| 6 | “The next table's disagreement has acquired a long-distance supporter.” | Funny and accurate. Slightly long. | “The next table's disagreement has found a long-distance supporter in [A].” | ★★★★ |
| 7 | “[A] is now involved in a conversation they were not seated for.” | The best line in this set: “not seated for” is the game's whole premise. | **keep** | ★★★★★ |
| 8 | “[A] came to a wedding and is now attending a dispute.” | Neat contrast. | “[A] came to a wedding and is now attending a difference of opinion.” | ★★★ |
| 9 | “Geography was never going to be enough.” | True, aphoristic, and no name. | “[A] is a whole table away, which turns out to be no distance at all.” | ★★★★ |
| 10 | “The place cards kept [A] at the next table. The conversation did not respect the place cards.” | Right idea, too many words. | “The place cards put [A] a table away. The conversation has declined to notice.” | ★★★★ |

**Top 3:** #7, #2, #1 (keep).


## Grapevine

**Current:** “[A] was two tables away and minding their own business. That has been corrected.” *(GLM-5.4 round, Dec 10: replaced “Two tables over, [A] knew everything third-hand, and in great detail.”, which claimed a count of tellings the engine never records)*

**Replace.** The existing line skips the most interesting fact: the story travels two tables. The first two options need the recorded carrier’s name exposed to the renderer.

**Follow-up shortlist:** Two edited options: “The story reached [A] at [Table] by the scenic route: two tables over.” Or: “Two tables over, [A] has the whole story and none of the context.”

### Initial review — Grapevine

1. **[Carrier] carried the story two tables over. [A] hadn’t even had to leave their chair.**
2. The seating chart kept [Carrier] and [A] two tables apart. It hadn’t accounted for [Carrier].
3. [A] heard the story at [Table], two tables from where it started. It had made excellent time.
4. [A] was two tables away and still got the full report. The seating chart had its limits.
5. By coffee, [A] knew the story from two tables away. No table had been assigned to keep it to itself.

### Kimi — Grapevine

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “The grapevine did its work: by the coffee, [A] at [Table] had heard all about it.” | “All about it” overclaims what was transmitted; the two-hop journey is invisible. | “The story reached [A] at [Table] second-hand, by the scenic route: one neighbouring table, then another.” | ★★★★★ |
| 2 | “At [Table], two tables along, [A] received the reception’s latest instalment.” | Good serial-publication joke; “two tables along” can sound like a count of intervening tables. | “Two table-hops later, the reception’s latest instalment reached [A] at [Table].” | ★★★★☆ |
| 3 | “At [Table], [A] heard the story second-hand; the place cards had nothing to do with its itinerary.” | Clear evidence and route, but the final clause sounds defensive. | “At [Table], [A] heard it second-hand; the story had kept a fuller itinerary than the place cards.” | ★★★★☆ |
| 4 | “At [Table], [A] received the two-table edition: familiar story, expanded circulation.” | Compact newspaper identity; “familiar” wrongly suggests A already knew the story. | “At [Table], [A] received the two-table edition, with circulation suitably expanded.” | ★★★★★ |
| 5 | “Two tables along, [A] at [Table] joined the readership.” | Admirably short, but the hop count and second-hand nature need greater precision. | “After two table-hops, [A] at [Table] joined the readership.” | ★★★★☆ |
| 6 | “By coffee, the account reaching [A] at [Table] had developed a two-table paper trail.” | “Paper trail” is apt, but “account reaching” is syntactically heavy. | “By coffee, the account had a two-table paper trail, ending for now with [A] at [Table].” | ★★★★☆ |
| 7 | “At [Table], [A] heard it second-hand. A story this social was never going to keep one address.” | Good voice, but the address joke can carry the hop count by itself. | “At [Table], [A] heard it second-hand at the story’s second change of address.” | ★★★★☆ |
| 8 | “[Carrier] brought the story to [A] at [Table], two tables along.” ‡ | Sounds like a private delivery directly to A; the graph supports carriage, not that exact exchange. | “Via [Carrier], the story reached [A] at [Table] after two table-hops.” ‡ | ★★★★☆ |
| 9 | “At [Table], [A] heard the latest from [Carrier], whose place card had come with a circulation department.” ‡ | Rich joke, but “from” again overstates direct telling and the sentence is heavy. | “At [Table], [A] joined the readership; [Carrier] had handled circulation two tables out.” ‡ | ★★★★☆ |
| 10 | “[Carrier] gave the story a two-table commute; [A] at [Table] received the evening edition.” ‡ | “Commute” has the wrong everyday register and duplicates the edition joke. | “With [Carrier] in the paper trail, the story reached [A] at [Table] two table-hops on.” ‡ | ★★★★☆ |

**Top three:**  
1. **#1** — clearest two-hop geography, explicitly second-hand, and needs no additional projection.  
2. **#4** — best newspaper-native wording and very replayable.  
3. **#5** — shortest viable option; useful when caption space is tight.

**Recommendation: #1.** “The story reached [A] at [Table] second-hand, by the scenic route: one neighbouring table, then another.”

### MiMo — Grapevine

1. **"Two tables from the trouble, [A] at [Table] has the whole story and none of the context."** Exact distance, genuinely funny, implies only second-handness (no literal relay claimed); omits the friend link — safe omission. **Keep.** ★★★★½
2. **"At [Table], two hops from the trouble, [A] has the version of events that travels."** Good joke and carrier-free, but "two hops" is graph-speak. → **"At [Table], two tables from the trouble, [A] has the version of events that travels."** ★★★★
3. **"The story reached [A] at [Table] with a confidence its origins cannot support."** Funniest and driest here; "origins cannot support" is a shade technical, and it implies embellishment (narration, not mechanic). **Keep.** ★★★★
4. **"At [Table], [A] has a complete account of an evening they spent two tables away from."** Clean and grounded, "complete account" is the joke; trailing preposition is awkward. → **"At [Table], [A] has a complete account of an evening that happened two tables away."** ★★★★
5. **"The grapevine has reached [A] at [Table], where the story is already being told better."** Funny, carrier-free; asserts active retelling at `[Table]` (unverifiable narration). → **"The grapevine has reached [A] at [Table], where the story has already improved."** ★★★★
6. **"At [Table], [A] has heard all about a table they have never been seated at."** Neat paradox but loses both distance and source table. → **"At [Table], [A] has heard all about the next-but-one table's evening."** — accurate, because `WAVE3` requires the far table *not* be `NEAR` the source. ★★★★
7. **[Carrier — requires query change]** **"[Carrier] carried the word two tables, and [A] at [Table] has it now."** States the mechanic plainly, but the renderer has no carrier name *and* "carried the word two tables" asserts a carrier→listener relay the graph doesn't record (the listener's link is to a participant). → **"[Carrier] had the word first; [A] at [Table] has it now."** — still needs `carrier` exposed. ★★★½ *(pending query change)*
8. **[Carrier — requires query change]** **"At [Table], [A] owes the evening's entertainment to [Carrier], two tables away."** Funny, but "owes" collides with the OWES ribbon (players will read a debt) and needs the carrier name. → **"At [Table], [A] has [Carrier] to thank for the story — two tables away."** ★★★★ *(pending query change)*
9. **[Carrier — requires query change]** **"[Carrier] heard it first-hand; [A] at [Table] heard it second-hand, from the grapevine."** Clean division of roles, but asserts a transmission edge the schema doesn't have, plus needs carrier exposure. **Keep, double-flagged.** ★★★ *(pending query change + would need a real edge to claim the relay)*
10. **"Two tables from the source, [A] at [Table] has the story second-hand and first-rate."** Alliterative, exact distance, explicitly second-hand (no relay claim); "first-rate" is a light editorial judgement — charming. **Keep.** ★★★★

**Rank:** 1) #1 2) #3 3) #4 → **Winner: #1** ("…the whole story and none of the context.") — the second-hand joke without inventing who told whom; 7 of 10 here ship without touching a query.

### Qwen4 — Grapevine

1. **"The grapevine did its work: by the coffee, [L] at [T] had heard all about it."** — Good closing marker, but "all about it" is generic and hides the two-hop fact. → **"— by the coffee, [L] at [T] had heard all about it, twice over."** **★★★★★**
2. **"Two tables over, [L] knows everything about an incident nobody at [T] witnessed."** — States the distance *and* the hearsay in one clause; the second half is the joke and it's graph-true. Keep. **★★★★★**
3. **"[C] carried it two tables over, and [L] repeated it to everyone at [T]."** — The richest option, and it needs work: `TIMELINE` returns no roles, so **[C] requires a query/renderer change** (return `role`, or a dedicated query). Ship only if the drawer already shows the `INVOLVES` roles. **★★★★★ (gated)**
4. **"Two tables and one very talkative chair later, [L] knows all about it."** — Gestures at the carrier without naming it: honest *and* funny, no query change. → Keep. **★★★★★**
5. **"[L] heard it second-hand, which at [T] counts as first-hand."** — Crisp and wry, but omits distance entirely. → **"[L] heard it second-hand — third-hand, if you count the sightlines."** **★★★★☆**
6. **"By the coffee, [L] at [T] had an opinion about a table two hops away."** — "Hops" is graph-speak leaking into prose; the query drawer can keep it. → **"…an opinion about a table two tables away."** **★★★★☆**
7. **"Somebody at [T] has been telling the story all night. It started two tables back."** — Lovely reversal (ends on the origin), but "all night" invents duration and the reveal is softer than #2's. → Keep as a variant for the *results* page, not the beat. **★★★★☆**
8. **"The story reached [L] via two sightlines and one person who should have been eating."** — Funny, concrete, and honest about the *shape* of the path (tables, not literal relays). → Sharpen the noun: *"…and one person who should have been eating dessert."* **★★★★★**
9. **"It took two tables for the story to reach [L], and it arrived improved."** — "Arrived improved" is the perfect society-column beat; it just doesn't say where the improvement came from. → **"…and it arrived improved, with details nobody at [T] can confirm."** **★★★★☆**
10. **"By the coffee, the story had travelled further than the place cards did."** — Clever contrast with the game's central object, but place cards travel by definition, so it doesn't quite compute. → **"…further than any place card was meant to."** **★★★☆☆**

**Top 3:** 1) #2 "nobody at [T] witnessed" · 2) #8 "one person who should have been eating dessert" · 3) #4 "one very talkative chair"
**Winner: #2.** It carries the whole two-hop fact *and* the hearsay joke, needs no query change, and "nobody at [T] witnessed" is the honest admission the spec's honesty gates ask for.

### GLM-5.4 — Grapevine (Dec 10, second round)

**Constraint:** the listener is two tables from where it happened and heard it second-hand. **Not claimable:** how many people it passed through, that the story changed, or what the listener now believes. The engine records one carrier and one listener per incident. **The user asked for takes on the game of telephone and picked #5.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | “Two tables away, [A] heard it through a Correspondent, minus a few details.” | “Minus a few details” claims the story changed. | “Two tables away, [A] has it from a Correspondent, and is not asking questions.” | ★★★★ |
| 2 | “The story reached [A] two tables away. It has not been improved, only abbreviated.” | Funny, but asserts an edit to the story. | “The story reached [A] two tables away. It has lost nothing in the telling, which is the worrying part.” | ★★★★ |
| 3 | “[A] has heard the whole thing second-hand and has already picked a favourite.” | Excellent: gossip's real effect. “Picked a favourite” claims an opinion, which is fair as narration. | **keep** | ★★★★★ |
| 4 | “It is a small reception. [A], two tables over, has already heard.” | Neat and safe. | “It is a small reception. [A], two tables along, has heard the lot.” | ★★★★ |
| 5 | “[A] was two tables away and minding their own business. That has been corrected.” | Very funny and kind. | **keep** | ★★★★★ |
| 6 | “By the time it reached [A], it had crossed two tables and one Correspondent.” | Accurate to the stored evidence. | **keep** | ★★★★ |
| 7 | “[A] heard it from someone who heard it, which is how [A] likes to hear things.” | The telephone shape in one line; the last clause is a character claim. | “[A] heard it from someone who heard it. [A] has no complaints about the arrangement.” | ★★★ |
| 8 | “Nobody told [A] directly. [A] knows anyway.” | The cleanest statement of the wave. | “Nobody told [A] directly. [A] knows anyway, and in some detail.” | ★★★★★ |
| 9 | “The seating chart put two tables between [A] and the trouble. The trouble was not fooled.” | Blames the chart again; “not fooled” is odd. | “Two tables stand between [A] and the trouble. They have not held.” | ★★★ |
| 10 | “[A], two tables over, has the story and a strong opinion about people they have not spoken to.” | Sharp and true, slightly long. | “[A], two tables over, has the story and firm views on everyone in it.” | ★★★★ |

**Top 3:** #8, #3, #5. **Shipped: #5**, the user's pick. **Wave heading shipped with it:** “Two Tables Over” (see Wave heading).

**Correction to the first round's notes:** several drafts above assume a relay. The graph records none: the carrier is a bystander with the gossip trait, and the listener is two hops from the source.


## Tempest

**Current:** “A Hothead has turned this up a notch.” *(GLM-5.4 round, Dec 10: replaced “Add a hothead and watch it fizz.”, an instruction to the player, with a drink metaphor and a lower-case trait name)*

**Replace.** “It showed” makes the player guess what the trait did. The line should work whether the Tempest started the trouble or joined it.

**Follow-up shortlist:** Kimi #2: “A Tempest contributed the exclamation mark.”

### Initial review — Tempest

1. **A Tempest made it a bigger affair.**
2. A Tempest got involved. It did not get smaller.
3. A Tempest gave the disagreement a little more room to grow.
4. A Tempest added emphasis, which the occasion did not require.
5. With a Tempest involved, it was never going to stay a small matter.

### Kimi — Tempest

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “A Tempest was involved, and it showed.” | Generic and tautological; it announces an effect without delivering a joke. | “A Tempest supplied the emphasis.” | ★★★★★ |
| 2 | “A Tempest added an exclamation mark.” | Compact and naturally combinable; “contributed” sounds more like a society credit. | “A Tempest contributed the exclamation mark.” | ★★★★★ |
| 3 | “A Tempest added a bolder line to the society column.” | On identity, but vague about what the Tempest changed. | “A Tempest had the item set in heavier type.” | ★★★★☆ |
| 4 | “A Tempest made sure the occasion was minuted in full.” | The committee voice is amusing but collides with Wave 1’s group-project material. | “A Tempest ensured the social column did not want for material.” | ★★★★☆ |
| 5 | “A Tempest brought a less transitional approach to small talk.” | Obscure, and it comments on conversational style rather than heightened drama. | “A Tempest gave small talk a firmer editorial line.” | ★★★☆☆ |
| 6 | “A Tempest gave the place cards something further to consider.” | Kindly aimed at the choreography, but too generic as written. | “A Tempest gave the place cards an additional paragraph to answer for.” | ★★★★☆ |
| 7 | “A Tempest enlarged the item by one paragraph.” | Mechanically suggestive, but “one paragraph” maps too literally to a layout that does not exist. | “A Tempest helped the item run a little longer than planned.” | ★★★★☆ |
| 8 | “A Tempest declined the available option of leaving well enough alone.” | Funny but judges the guest and implies deliberate escalation. | “A Tempest was listed among the contributors to this paragraph.” | ★★★★☆ |
| 9 | “A Tempest added one strong opinion to the record.” | Fits Wave 1, but a wave-0 incident need not contain an expressed opinion. | “A Tempest put the proceedings in a more emphatic mood.” | ★★★☆☆ |
| 10 | “A Tempest made the social weather less settled.” | The trait-name weather works for both waves, but is less wedding-specific. | “A Tempest brought a change in the social weather, duly noted by this column.” | ★★★★☆ |

**Top three:**  
1. **#2** — shortest vivid payoff; equally apt for a party or a joiner and pairs naturally with a Dove suffix.  
2. **#1** — maximally versatile and understated, though less distinctive.  
3. **#8** — excellent masthead-era contributor joke, but relatively long.

**Recommendation: #2.** “A Tempest contributed the exclamation mark.”

### MiMo — Tempest

1. **"A Tempest was at the table, and the room noticed."** Role-neutral and clean; "the room" invents a crowd. → **"A Tempest was at the table, and the table noticed."** ★★★★
2. **"A Tempest was seated close enough to add their own weather."** Best weather image, no fire, implies the +1 without a number; "add their own weather" is a touch redundant with "Tempest". **Keep.** ★★★★
3. **"A Tempest was involved, and the evening gained a degree."** "A degree" leaks the +1 into the caption line (the number belongs to the mechanical row) and clashes with a Dove line. → **"A Tempest was involved. The evening is warmer for it."** ★★★★
4. **"A Tempest was part of it — as a party, or as reinforcement."** Honestly covers both roles, but reads as rules text in a society column, and "reinforcement" is military-flavoured. Role explanation belongs in the query drawer. **Keep, low.** ★★
5. **"Where a Tempest sat, a little extra drama followed them in."** Implies the +1 qualitatively, kind, no fire; slight claim they caused it — which the flag guarantees anyway. **Keep.** ★★★★
6. **"A Tempest was at the table, contributing exactly as much as Tempests do."** Dry, but "exactly as much as" half-quotes a fixed amount (mechanic-flavoured). → **"A Tempest was at the table, doing what Tempests do, with feeling."** ★★★½
7. **"The table held a Tempest, and the incident acquired their signature."** Elegant, role-neutral, no number; "signature" gives the reader no image. **Keep.** ★★★★
8. **"A Tempest was seated within earshot of the trouble, and earshot was enough."** Funny turn, but "within earshot" makes a wave-0 Tempest sound peripheral — they're a party to it. → **"A Tempest was at the table — for Tempests, being at the table is enough."** ★★★★
9. **"A Tempest was in the middle of it, which is where Tempests prefer to be."** Role-neutral, funny, and the temperamental clause is grounded (the `hothead` trait and `heated` flag are stored). **Keep.** ★★★★
10. **"A Tempest was involved, and the incident gained a personality it did not apply for."** Funny, but it teases the guest rather than the choreography (voice rule: laugh at the choreography). → **"A Tempest was involved, and the incident gained a little extra personality."** ★★★½

**Rank:** 1) #1 2) #2 3) #5 → **Winner: #1** ("A Tempest was at the table, and the table noticed.") — one line, works for party and joiner, states "+1" without a number, no fire anywhere.

### Qwen4 — Tempest

1. **" A Tempest was involved, and it showed."** — The shipped line; tautological (it tells the player what the +N line already shows) and flat. → Replace. **★★★☆☆**
2. **" A Tempest had a seat at this table, and the temperature came up."** — Good fire-free heat metaphor, but it collides with the Dove's "temperature down" in the rare both-true case. → **" A Tempest had a seat here, and the temperature came up."** **★★★★☆**
3. **" A Tempest was seated here and had opinions about the seating."** — Funny, but "opinions about the seating" is a worn beat. → **" A Tempest was seated here, and had views on the arrangement — aloud."** **★★★★☆**
4. **" A Tempest was among them, so the drama arrived early."** — Cause and effect without stating a number; the best fit for the "mechanical line stays separate" rule. → Keep. **★★★★★**
5. **" A Tempest was at that table. It was never going to be a quiet one."** — Clean, understated, in-voice; only flaw is repeating the table noun after "At [T],". → **" A Tempest was seated here. It was never going to be a quiet one."** **★★★★★**
6. **" A Tempest took a side too, and took it loudly."** — Right for wave 1, *wrong* for wave 0 (where the Tempest is a party). One suffix serves both waves, so it must be wave-agnostic. → **" A Tempest was in the room for this, and did not whisper."** **★★★★☆**
7. **" One Tempest was seated here; one point of drama came with them."** — States the +1, duplicating the separate mechanical line. → **"One Tempest was seated here, and the evening came with more in it."** **★★★☆☆**
8. **" A Tempest was seated here, which explains the volume."** — Best-in-class: implies the effect, names no number, repeats no table noun, and "explains the volume" is a dry columnist turn. Keep. **★★★★★**
9. **" A Tempest was seated at this table, and the table has not been the same since."** — Superb understatement; the flaw is the doubled "table" inside one caption. → **" A Tempest was seated here, and the table has not been the same since."** **★★★★☆**
10. **" A Tempest was involved, and raised the drama by one — personally."** — "By one" duplicates the mechanic line; "personally" is precious. → **" A Tempest was involved, and did so personally."** **★★★☆☆**

**Top 3:** 1) #8 "which explains the volume" · 2) #4 "the drama arrived early" · 3) #5 "never going to be a quiet one"
**Winner: #8.** It's the only suffix that adds information (a cause) without restating a number, a table, or the mechanic — and it reads as a society columnist's aside rather than a rules note.

### GLM-5.4 — Tempest (Dec 10, second round)

The trait is called **Hothead** in the legend, and these suffixes use that name. **Constraint:** fires on waves 0 and 1. On wave 0 the Hothead is one of the two parties; on wave 1 it is the joiner. The caption is not told which. **The user picked #4.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line (“Add a hothead and watch it fizz.”). | An instruction to the player in a line that is otherwise an observation. “Hothead” lower case ignores the legend's capitalised trait. “Fizz” is a drink metaphor in a game with an alcohol rule. | replace | ★★ |
| 2 | “A Hothead was involved, and it shows.” | Honest about both cases; a little flat. | “A Hothead was involved. It shows.” | ★★★ |
| 3 | “A Hothead was present, which explains the volume.” | Good; “volume” implies noise, which a cold silence wouldn't have. | “A Hothead was involved, which explains the intensity.” | ★★★★ |
| 4 | “A Hothead has turned this up a notch.” | Clear mechanic in plain words. | **keep** | ★★★★ |
| 5 | “A Hothead is making this a bigger occasion than it needed to be.” | Kind: blames the temperament, not the guest. | **keep** | ★★★★ |
| 6 | “There is a Hothead in this, and they are giving it their all.” | Funny, affectionate. | **keep** | ★★★★ |
| 7 | “A Hothead was involved. The evening will hear about it.” | Good, faintly threatening. | “A Hothead was involved, and the evening will be hearing about it.” | ★★★★ |
| 8 | “A Hothead has added emphasis the occasion did not require.” | Very in-voice: wit in the observation. | **keep** | ★★★★★ |
| 9 | “One of the parties is a Hothead. Naturally, it escalated.” | Wrong for wave 1, where it's the joiner. | drop | ★ |
| 10 | “A Hothead contributed the exclamation mark.” | Perfect for a columnist's suffix, short, composable with the Peacemaker line. | **keep** | ★★★★★ |

**Top 3:** #10, #8, #5. **Shipped: #4**, the user's pick.


## Dove

**Current:** “A Peacemaker in the next chair took the edge off it.” *(GLM-5.4 round, Dec 10: replaced “A peacemaker in the next chair kept it from becoming an occasion.”)*

**Replace.** The metaphor is familiar, but “nearby” hides the seating clue: the Dove was in a neighbouring chair. And the Dove softens the incident, rather than necessarily preventing it.

**Follow-up shortlist:** Edited Kimi #10: “A Dove in the next chair found a softer adjective for the morning edition.” Qwen4 #2 is a shorter alternative when pairing it with the Tempest suffix.

### Initial review — Dove

1. **A Dove in the next chair kept it from becoming quite such an occasion.**
2. A Dove next door took some of the edge off.
3. It might have become quite a scene, if not for the Dove one chair over.
4. A Dove in a neighbouring seat kept a small matter a little smaller.
5. One chair over, a Dove made the disagreement a shade less disagreeable.

### Kimi — Dove

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “A Dove nearby kept the temperature down.” | Clear, but clichéd and capable of suggesting complete calming. | “A Dove nearby made a timely case for understatement.” | ★★★★★ |
| 2 | “A Dove nearby took the edge off the proceedings.” | Natural and accurate, but a stock phrase rather than a distinctive caption. | “A Dove nearby secured a modest editorial cut.” | ★★★★★ |
| 3 | “A Dove nearby removed one exclamation mark.” | Excellent Tempest counterpoint; the exact-punctuation gimmick is best used sparingly. | **keep** | ★★★★☆ |
| 4 | “A Dove nearby kept the item below the masthead.” | Funny newspaper geography, but it implies a severity threshold and layout the game lacks. | “A Dove nearby kept the headline to a manageable size.” | ★★★★☆ |
| 5 | “A Dove nearby negotiated a quieter paragraph.” | Concise and accurate; “quieter” drifts back toward the feud’s silence territory. | “A Dove nearby arranged for a gentler paragraph.” | ★★★★☆ |
| 6 | “A Dove nearby restored a little proportion to the seating plan.” | Kind but abstract, and the Dove did not repair the seating plan itself. | “A Dove nearby restored a little proportion to the account.” | ★★★★☆ |
| 7 | “A Dove nearby saw that the account was set in a gentler type.” | Strong society-column voice; the passive syntax is unnecessarily fussy. | “A Dove nearby persuaded the column to use a gentler type.” | ★★★★☆ |
| 8 | “A Dove nearby applied the seating chart’s most effective embroidery: restraint.” | Attractive visual tie, but much too long for a repeatable suffix. | “A Dove nearby added a little embroidered restraint.” | ★★★☆☆ |
| 9 | “A Dove nearby persuaded the reception to use its indoor voice.” | Playable, but suggests noise control and near-total success rather than one softening effect. | “A Dove nearby argued briefly for the indoor voice.” | ★★★★☆ |
| 10 | “A Dove nearby found a softer adjective for the morning edition.” | Specific, charming, and accurately softens the account without claiming prevention. | **keep** | ★★★★★ |

**Top three:**  
1. **#10** — most distinctive society-column wording; precise about softening rather than prevention.  
2. **#1** — best general-purpose phrasing and instantly readable during playback.  
3. **#2** — crispest mechanical metaphor, though “editorial cut” can sound slightly more severe.

**Recommendation: #10.** “A Dove nearby found a softer adjective for the morning edition.” It also reads naturally alongside Tempest #2: one softens the wording, the other supplies the punctuation; neither claims the effects cancel or that the incident was prevented.

### MiMo — Dove

1. **"A Dove in the next chair took a degree off — the incident happened anyway, quietly."** Perfect honesty (softened *and* not prevented) and funny — but "a degree" leaks the −1 and clashes with a Tempest line. → **"A Dove in the next chair took the edge off — the incident happened anyway, quietly."** ★★★★★
2. **"A Dove was seated close enough to lower the volume by one."** Great softening image; "by one" is mechanic leakage. → **"A Dove was seated close enough to lower the volume."** ★★★★
3. **"A Dove in the neighbouring chair softened this one without stopping it."** Exactly honest, zero overclaim — the safest line here and the dullest; no joke. **Keep.** ★★★½
4. **"Nothing was prevented; a Dove nearby simply took the rough edge off."** Funny-arch, but opening on "Nothing was prevented" reads as a criticism of the Dove. → **"Not prevented — softened: a Dove nearby took the rough edge off."** ★★★★
5. **"A Dove was in the next chair, and the silence stayed a silence rather than becoming a statement."** Lovely social observation, implies softening without prevention, kind; leans abstract and shares vocabulary with the feud caption (acceptable). **Keep.** ★★★★
6. **"The neighbouring chair held a Dove, and this one went quietly."** Pretty, but "went quietly" can read as the incident being avoided entirely. → **"The neighbouring chair held a Dove, and this one went quietly, though it still went."** ★★★★
7. **"A Dove was close enough to help, which is not the same as being able to stop it."** Honest and wry; a shade aphoristic/moralising for the column and long. **Keep.** ★★★½
8. **"A Dove nearby kept this incident to a minimum of fuss."** Accurate but corporate ("minimum of fuss") and prevention-flavoured. → **"A Dove nearby kept the fuss to a minimum; the incident still happened."** ★★★½
9. **"Seated in the next chair, a Dove made room for good manners and took a little of the drama with it."** Warm and grounded (the −1 as "a little of the drama"), but wordy and "made room for good manners" is vague. → **"A Dove in the next chair took a little of the drama with them."** ★★★★
10. **"A Dove was nearby, doing the quiet work of making it slightly less."** Elliptical — less *what*? → **"A Dove was nearby, quietly taking the sharpest corner off it."** ★★★★

**Rank:** 1) #1 2) #5 3) #6 → **Winner: #1** ("…took the edge off — the incident happened anyway, quietly.") — says "softened" and "not prevented" in one breath, sits in the next chair (never "between them"), and composes with the Tempest line.

### Qwen4 — Dove

1. **" A Dove nearby kept the temperature down."** — The shipped line. Short and correct, but it shares its imagery with the Tempest suffix, and in wave 0 both can be true at once — where `incidentCaption`'s single ternary shows only the Tempest, hiding the Dove entirely. → Differentiate, and concatenate both flags. **★★★★☆**
2. **" A Dove was in the next chair, and used it."** — Punchy and honest (a *neighbouring* chair, not "between"). "Used it" is a shade opaque. → **" A Dove had the next chair, and used it well."** **★★★★★**
3. **" A Dove was seated nearby and said the sensible thing at the sensible moment."** — Kind, fire-free, but no joke. → **" A Dove was seated nearby, and was the only person at [T] to say the sensible thing."** **★★★★☆**
4. **" A Dove was next door, and one point of drama went unsaid."** — States the −1, duplicating the mechanical line. → **" A Dove was next door, and some of the drama went unsaid."** **★★★★☆**
5. **" A Dove was in the neighbouring chair, which is the closest thing a reception has to a chaperone."** — Charming and wedding-specific, but too long for a suffix. → **" A Dove had the next chair — the closest thing a reception has to a chaperone."** **★★★★☆**
6. **" A Dove was seated nearby, and the silence was a shorter one than it might have been."** — The precise truth (softened, not prevented) *and* the joke; it also pairs beautifully with the feud line's "very long silence". Long, but it earns it. **★★★★★**
7. **" A Dove held the neighbouring chair and did the quiet work."** — "Quiet work" is vague; the verb "held" is the good part. → **" A Dove held the next chair, quietly, and the room came down a degree."** **★★★★☆**
8. **" A Dove was within earshot, and the drama left lighter."** — "Left lighter" is fresh (luggage/bread resonance) but slightly grammatically loose. → **"[…] and whatever drama there was left lighter."** **★★★★☆**
9. **" A Dove was seated at the next chair, and peace arrived by way of a third party."** — "Third party" is a clever double meaning and it's honest (the Dove is *not* a party), but it's abstract for a suffix. → **"[…] and peace arrived by a third route."** **★★★☆☆**
10. **" A Dove was next to them, and talked the whole thing down a size."** — "Down a size" is a fresh, tailoring-flavoured idiom that fits a wedding; slightly odd collocation. → **" A Dove was in the next chair, and took a size off the whole business."** **★★★★☆**

**Top 3:** 1) #6 "a shorter one than it might have been" · 2) #2 "had the next chair, and used it well" · 3) #5 "the closest thing a reception has to a chaperone"
**Winner: #6.** It's the only candidate that is simultaneously funny, kind, and *exact* about the mechanic — the incident still happened, it was simply shorter. It also rhymes with the winning feud line without repeating it.

### GLM-5.4 — Dove (Dec 10, second round)

The trait is called **Peacemaker** in the legend, and this suffix uses that name. **Constraint:** wave 0 only. The Peacemaker sits next to one party and is not a party. The incident still happened; it was reduced by one. **The user picked #2.**

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep the shipped line (“A peacemaker in the next chair kept it from becoming an occasion.”). | Good and true. Lower-case “peacemaker”. | revise | ★★★ |
| 2 | “A Peacemaker in the next chair took the edge off it.” | Natural and accurate. | **keep** | ★★★★ |
| 3 | “A Peacemaker had the next chair, and used it.” | Short, a touch cryptic. | “A Peacemaker had the next chair, and used it well.” | ★★★★ |
| 4 | “A Peacemaker nearby found a softer adjective for the story.” | Columnist's joke, matches the trait's name nicely. | “A Peacemaker nearby has found a softer adjective for this.” | ★★★★★ |
| 5 | “The incident happened. A Peacemaker saw that it happened quietly.” | Exactly the mechanic: not prevented, dampened. | **keep** | ★★★★★ |
| 6 | “A Peacemaker one chair along kept the volume down.” | Clear; “volume” again assumes noise. | “A Peacemaker one chair along kept it to a murmur.” | ★★★ |
| 7 | “A Peacemaker next door made it a smaller matter than it promised to be.” | True, long. | “A Peacemaker next door made this a smaller matter than it promised.” | ★★★★ |
| 8 | “A Peacemaker was on hand. The evening is grateful.” | Warm, but vague about what was done. | “A Peacemaker was on hand, and the evening is grateful.” | ★★★ |
| 9 | “Thanks to a Peacemaker, this was an incident and not a scene.” | Draws the exact distinction the game makes. | **keep** | ★★★★ |
| 10 | “A Peacemaker in the next chair suggested everyone finish their soup.” | Funny, but invents an action and soup. | “A Peacemaker in the next chair suggested, gently, that everyone eat.” | ★★★ |

**Top 3:** #5, #4, #2. **Shipped: #2**, the user's pick.


## Wave heading

The initial review also proposed five alternatives to **The Tables Take Sides**. This beat still takes place at one table.

1. **The Table Takes Sides**
2. A Side Is Taken
3. The Table Weighs In
4. No Longer Between Two Guests
5. An Interested Party

### GLM-5.4 — Wave headings (Dec 10, second round)

The headings are labels, shown above every caption in their wave. The first round covered only wave 1. **The user kept waves 0 and 1 and picked #6, #8 and #9 for waves 2 and 3.** Since #8 and #9 were both for wave 3, the user chose **#9, “Two Tables Over”**, for being mechanically clear.

| # | Draft | Critique | Final | ★ |
| --- | --- | --- | --- | --- |
| 1 | Keep all four shipped headings. | Wave 2's label overclaims: “everyone knows” is the grapevine's job, which is wave 3. Wave 3 names “The Grapevine”, but the trait is now called the Correspondent. | revise 2 and 3 | ★★★ |
| 2 | Wave 0: “The First Icy Toast”. | Already good. | **keep** | ★★★★★ |
| 3 | Wave 0 alt: “Where It Starts”. | Plainer; loses the voice. | keep original | ★★★ |
| 4 | Wave 1: “An Interested Party”. | Elegant and precise. | **keep** | ★★★★★ |
| 5 | Wave 1 alt: “The Table Weighs In”. | Good but suggests the whole table; it's one guest. | keep original | ★★★ |
| 6 | Wave 2: “By Dessert, Everyone Knows”. | Overclaims. Spillover reaches one guest at one neighbouring table. | “The Next Table Notices” | ★★★★★ |
| 7 | Wave 2 alt: “One Table Over”. | Accurate, a little dry. | “Trouble Finds the Next Table” | ★★★★ |
| 8 | Wave 3: “The Grapevine Works Overtime”. | Fun, but “grapevine” was the old trait name. | “The Correspondents Are Busy” | ★★★★ |
| 9 | Wave 3 alt: “Two Tables Over”. | True wherever the wave happens (it needs a table that is not next to the source), and it matches the Correspondent's mechanic text in the legend. | “Two Tables Over” | ★★★★ |
| 10 | Wave 3 alt: “By the Coffee”. | Timeline joke, but wave 2 already used dessert. | keep original | ★★★ |

**Shipped:** “The First Icy Toast” · “An Interested Party” · “The Next Table Notices” · “Two Tables Over”.

Nothing in the code compares a heading's text; `WAVE_LABELS` is looked up by number and displayed, so renaming is safe.

## Subtitle

**Current:** “A seating-chart game about exes, feuds, and favours.” (User R3, shipped Dec 10.)

**Status (Dec 10):** R3 from “User — Subtitle” below is shipped. The user preferred “Keep the peace. Or don't.” (R4) on wit, and picked R3 because the judging brief is not a game jam: the subtitle should err on the descriptive side so judges understand quickly that this is a game, not an app. The rest of this section is the record of how it was chosen. To reopen it, give a line's source and number (e.g. “Subtitle, GLM-5.4 #3” or “Subtitle, User R3”).

**Brief:** replace the masthead subtitle. It sits in a rounded pill under the logo; the line it replaced was 39 characters. It should state the loop (the player's action, then what it sets off), stay in voice, and avoid the words “Guest personalities”, which head a legend further down the page. The user later added a criterion: **descriptive** — say that it is a game and what kind.

**Criteria:**
- **Descriptive** — a judge can tell at a glance that this is a game, and what of. (Added by the user, Dec 10.)
- **Loop** — says what the player does and what follows.
- **Voice** — laughs at the choreography, never at guests; no violence, alcohol or fire.
- **Fit** — does not disturb the masthead at any width (see the measurements under “User — Subtitle”).
- **Both modes** — true whether the goal is calm or drama.
- **Collision** — does not repeat a label already on screen.

All 20 were drafted, critiqued and rated by GLM-5.4. Ratings are its judgment, not an acceptance decision.

### GLM-5.4 — Subtitle

| # | Initial wording | Critique | Revised wording / keep | Final |
| --- | --- | --- | --- | --- |
| 1 | “You can't pick your family. You can pick their seats.” | The best twist on the old saying, but the game has friends and exes too. “Family” is the funny case, so keep it. | **keep** | ★★★★★ |
| 2 | “Someone always makes a scene. You decide who.” | Strong, but a scene is never guaranteed: a good chart can produce no incidents. | **keep** — best in Let It Burn, slightly a stretch in calm | ★★★★ |
| 3 | “Please be seated. Not there.” | The usher's line, undercut. Punchiest here. It says nothing about drama, so the board must carry that. | **keep** | ★★★★ |
| 4 | “Tonight's seating chart is tomorrow's gossip column.” | Matches the society-column voice and the results screen (“The Place Card Post”). No verb for the player, and it runs long. | **keep** | ★★★★ |
| 5 | “You pick the seats. They pick the sides.” | Short, parallel, and names the taking-sides wave. The second half only makes sense once you've played it. | **keep** | ★★★★ |
| 6 | “Something old, something new, an ex at table two.” | Very wedding. It promises an ex at a specific table, which is false, and it hides the game. | “Something old, something new, somebody's ex at table two.” | ★★★ |
| 7 | “The couple asked for a simple seating chart.” | Dry setup with no punchline. | “The couple asked for a simple seating chart. Then came the guest list.” | ★★★ |
| 8 | “The cake is ordered. The seating chart is your problem.” | Funny, but it's a brief, not a loop. | **keep** | ★★★ |
| 9 | “Two families are becoming one. Seat accordingly.” | Good officiant voice. “Accordingly” gives no instruction. | **keep** | ★★★ |
| 10 | “Every place card comes with relatives.” | Cute and short. Rests on family only, like #1 but weaker. | **keep** | ★★★ |
| 11 | “The couple is fine. It's everybody else.” | Good news/bad-news shape and kind to the couple. “Fine” is flat and it doesn't mention seating. | “The couple is fine. It's the seating that's complicated.” | ★★★ |
| 12 | “The trouble never stays where you seat it.” | States the cascade thesis. Downbeat as a first impression. | **keep** | ★★★ |
| 13 | “A chair can't start an argument. Two chairs can.” | Neat and true to the adjacency rule. A little abstract. | **keep** | ★★★ |
| 14 | “It's not who you invite. It's who they know.” | Sharp, and it points at the graph. On its own it reads as a line about parties, not a game. | **keep** | ★★★ |
| 15 | “Every guest brings history. You decide where it sits.” | Clear loop, a bit earnest and long. | **keep** | ★★★ |
| 16 | “Who sits where, and who's still speaking afterward.” | States cause and effect. Question-like and long. | **keep** | ★★★ |
| 17 | “Happily ever after, seating permitting.” | Charming and very wedding, but it names the calm mode's button (“Happily Ever After”) and suggests only the calm goal. | **keep** | ★★★ |
| 18 | “The guest list was the easy part.” | Dry and short. Says nothing about the game, and the phrase is common in wedding-planning blogs. | **keep** | ★★ |
| 19 | “Seat everyone nicely. Or interestingly.” | Names both modes with a nice turn. “Nicely” undersells that there is a puzzle. | **keep** | ★★★ |
| 20 | “A wedding seating puzzle, with consequences.” | Honest, and useful for judges, but flat. | “A wedding seating puzzle. With consequences.” | ★★★ |

**Top three:**
1. **#1** — the player's action is the punchline, and it holds in both modes. The longest of the three at 53 characters, which measured fine at every width (see “To weigh” under “User — Subtitle”).
2. **#5** — the shortest of the three at 40, and the only one that names what happens in the cascade.
3. **#3** — the funniest and shortest of all at 28, in the unflappable-planner voice. It leans on the board and the help dialog to explain the drama.

**Recommendation: #3**, with #1 as the safer pitch if the subtitle has to explain the game on its own. For judges, **#4** sells the gossip-column angle instead.

**Before shipping #3:** its exact wording is the tagline of a personal website (luludownsouth.com, found Dec 10), so rework it slightly. The wording is two ordinary sentences, but there is no reason to ship a line that someone else is using.

**Character counts:** current 39 · #3 28 · #5 40 · #1 53 · #4 52 · #17 39 · #8 55 (the longest).

**If a line is picked:** it changes in `src/ui/copy.ts` (`SUBTITLE`), the placeholder text in `public/index.html` (overwritten at startup, but what a reader of the source sees), the subtitle assertion in `spike/browser-smoke.mjs`, `VISUAL_REVIEW.md` §0.2 and `LOG.md`.

### User — Subtitle

**User's direction (Dec 10):** more descriptive, so that contest judges understand quickly what this is about. “This isn't a game jam!” The subtitle should say that this is a game, not some app.

The three drafts are the user's. The critiques, revisions, ratings and the pick are GLM-5.4's.

| # | User's wording | Critique | Revised wording |
| --- | --- | --- | --- |
| U1 | “You don't want your guests to fight, or do you?” | Strongest of the three. It states the goal and then flips it, which is exactly the two modes, and it reads as a game. Two problems: “fight” is the one word the content rules steer away from (the contest bars violent content, and the game's own copy never uses it), and the question form gives no noun for what this is. ★★★ | R1 “You don't want your guests to make a scene. Or do you?” — keeps the flip and the modes. “Make a scene” is what the incidents actually are, so it is true to the content and clear of the violence rule. ★★★★ |
| U2 | “A game of preventing (stoking) conflict.” | Does the “this is a game” job, with the word “game” up front, and the parenthesis names both modes in six letters. It reads like a dictionary definition, and the parenthesis is typographic rather than a joke. “Conflict” is abstract next to “exes” and “feuds”. ★★★ | R2 “A seating game. Prevent the drama, or stoke it.” — “game” stays up front, and the parenthetical becomes a sentence with both modes in it. “Drama” is the word the HUD already uses. ★★★★ |
| U3 | “A seating-chart game of interpersonal conflict.” | Clearest category statement of the three: a judge knows in one read what genre this is. It is also the driest; “interpersonal conflict” is HR language, not a wedding. ★★★ | R3 “A seating-chart game about exes, feuds, and favours.” — same clear category, but the abstract “interpersonal conflict” is replaced by three words from the ribbon legend. ★★★★ |
| — | *(shorter variant of R1)* | | R4 “Keep the peace. Or don't.” — the same flip in five words. Loses “guests” and the wedding, so the logo has to carry those. ★★★★ |
| — | *(minimal edit of U3)* | | R5 “A seating-chart game of social drama.” — “Social drama” is warmer than “interpersonal conflict” and ties to the drama meter. ★★★ |

**GLM-5.4's pick:**
- **For judges:** **R3**. It says game, names the genre, and names the graph's contents, which is what the rubric rewards. “Favours” matches the ribbon label “Owes a favour”.
- **For the personality of “Please be seated. Not there.”:** **R1**. It is a game's tagline, and it sets up the “Let It Burn” button sitting right below it.
- **Shortest line that still names both modes:** **R4**.

**To weigh:**
- **Length is not the problem; shortness is.** Measured in headless Chromium on Dec 10, before the pick (all thirteen lines, including the line then current, “You seat them. They take it personally.”, at 1280, 900 and 420px):
  - **1280px:** every line fits on one row. The masthead is 135px for all of them.
  - **420px:** every line wraps to two rows, the old current line included, and the masthead is 251px for all of them. Only the two short lines (R4 and GLM-5.4 #3) stay on one row, at 229px.
  - **900px:** the old current line, U2, GLM-5.4 #5 and R5 wrap to two rows, **and that makes the masthead taller (183px)**, because a narrow subtitle box lets the logo wrap to two lines, which squeezes the level picker and drops the `?` button onto its own row. The longer lines (47–54 characters) keep the logo on one line and the tools in one row, at 145–147px. The two short lines wrap the logo too.
  - No line overlapped the level picker or ran past the masthead edge at any width.
- **What this means:** a descriptive 47–54 character line is safe at all three widths and, around tablet width, tidier than the old line. The short joke lines (R4, “Please be seated. Not there.”) are the ones that would need a look at 900px. This is a side effect of how the masthead sizes itself, not a reason to pick a long line; if a short line is ever picked, the fix belongs in the masthead CSS.
- **Descriptive and funny are not exclusive.** R3 does both jobs at once. The README's one-line pitch and the Devpost description are better places for the full plain description, and the subtitle can afford one joke.

*Probe: `/tmp/tft-subtitle-probe.mjs`, a throwaway that serves a scratch copy of `public/` and swaps the subtitle at runtime. It is not in the repo.*

**Character counts:** R4 25 · R5 37 · old line (“You seat them. They take it personally.”) 39 · U2 40 · U1 47 · U3 47 · R2 47 · R3 52 · R1 54.

**Notes:**
- **Length.** Only R4 and R5 are shorter than the current line. R1 is the longest candidate in the whole Subtitle section. All lines were measured in a browser; see “To weigh” below for what the length actually does.
- **U2** is the only line here that puts the word “game” second, and the only one of the user's three that barely grows the pill (40 against 39).
