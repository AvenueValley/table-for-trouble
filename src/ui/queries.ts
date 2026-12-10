// All Cypher the UI runs, in one place. Every read returns rows keyed by column
// name; every write is ONE atomic statement (DESIGN.md §3: no tx API).
import { unifiedScoreStatement, openNotesStatement } from '../rules.js';

// These are the graph-side of the seating UI — the browser never keeps a
// parallel copy of guests/seating; it renders from these query results.

/** The signed score breakdown: EVERY rule, in one statement (rules.ts). */
export const SCORE_UNION = unifiedScoreStatement();

/** The unmet half of every rule: what the chart has not settled yet. */
export const OPEN_NOTES = openNotesStatement();

/** Guests currently in a seat (with the seat id) — for rendering tokens. */
export const SEATED_GUESTS = `
MATCH (g:Guest)-[:SITS_IN]->(s:Seat)
RETURN g.id AS guest, g.name AS name, s.id AS seat
ORDER BY guest`;

/** Guests NOT in any seat — the lobby. */
export const LOBBY_GUESTS = `
MATCH (g:Guest)
WHERE NOT (g)-[:SITS_IN]->()
RETURN g.id AS guest, g.name AS name, g.side AS side, g.traits AS traits, g.bio AS bio
ORDER BY guest`;

/** All guests (for the relationship-string overlay + selected-guest details). */
export const ALL_GUESTS = `
MATCH (g:Guest)
RETURN g.id AS guest, g.name AS name, g.side AS side, g.traits AS traits, g.bio AS bio
ORDER BY guest`;

/** Social edges with their type, for the string overlay. */
export const SOCIAL_EDGES = `
MATCH (a:Guest)-[r:EX_OF|FEUDS_WITH|FRIENDS_WITH|FAMILY_OF|PARTNER_OF|OWES|CRUSH_ON]->(b:Guest)
RETURN a.id AS a, b.id AS b, type(r) AS kind
ORDER BY a, b, kind`;

/** Distinct tables, for building the room once per level. */
export const TABLES = `
MATCH (t:Table)
RETURN t.id AS table, t.name AS tableName, t.x AS x, t.y AS y
ORDER BY table`;

/** Seats + the table they belong to (one row per seat). */
export const SEATS = `
MATCH (s:Seat)-[:AT]->(t:Table)
RETURN s.id AS seat, t.id AS table, s.index_ AS idx
ORDER BY table, idx`;

/** Table-to-table NEAR edges (spatial layer). */
export const NEAR_EDGES = `
MATCH (a:Table)-[:NEAR]->(b:Table)
RETURN a.id AS a, b.id AS b
ORDER BY a, b`;

/** Neighbouring chairs, each undirected pair once. The hint's mirror needs
 * this to evaluate `good-company` (friends side by side). */
export const NEXT_TO_EDGES = `
MATCH (a:Seat)-[:NEXT_TO]-(b:Seat)
WHERE a.id < b.id
RETURN a.id AS a, b.id AS b
ORDER BY a, b`;

/**
 * Move a guest to a seat, atomically, in ONE statement (verified in
 * spike/probe-swap.mjs). Handles: lobby->empty, seated->empty, seated<->seated
 * SWAP, lobby->occupied (the occupant is bumped to the lobby).
 *
 * The same-seat no-op is guarded IN THE QUERY (defense in depth): if the guest
 * already sits in the target seat, match that [existing] edge and DELETE it so
 * the CREATE below simply recreates the single correct edge — never two.
 * (Verified: spike/probe-noop.mjs showed the unguarded form makes 2 edges.)
 */
export const MOVE_OR_SWAP = `
MATCH (g:Guest {id: $guest}), (s:Seat {id: $seat})
OPTIONAL MATCH (g)-[existing:SITS_IN]->(s)
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat)
OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE existing, og, oo
CREATE (g)-[:SITS_IN]->(s)
WITH o, old
WHERE o IS NOT NULL AND old IS NOT NULL AND old.id <> s.id
CREATE (o)-[:SITS_IN]->(old)`;

/** Unseat a guest (Return to lobby / bump). */
export const UNSEAT = `MATCH (g:Guest {id: $guest})-[r:SITS_IN]->() DELETE r`;

/**
 * The hint's evidence for the query drawer (GAMEPLAN bet 2). Given the two
 * guests the hint proposes to swap, return every SCORING RULE match that
 * involves either of them right now — the rows the swap will change. This is
 * the engine confirming, in its own language, what the hint is talking about.
 *
 * The ranking itself is done in TS over every possible swap (see ui/hint.ts):
 * a Cypher candidate query was tried and measured slower than simply scoring
 * all 780 showpiece swaps in TS (140 ms vs 30 ms, same winner), so it was
 * removed. Read-only.
 */
export const HINT_EVIDENCE = `
MATCH (a:Guest)-[r:FRIENDS_WITH|FAMILY_OF|PARTNER_OF|FEUDS_WITH|EX_OF]-(b:Guest)
WHERE a.id < b.id AND (a.id IN [$x, $y] OR b.id IN [$x, $y])
// Undirected kinds are stored once but match both ways; keep one row per pair.
WITH a, b, type(r) AS kind
MATCH (a)-[:SITS_IN]->(:Seat)-[:AT]->(ta:Table)
MATCH (b)-[:SITS_IN]->(:Seat)-[:AT]->(tb:Table)
RETURN a.id AS a, b.id AS b, kind,
       ta.id = tb.id AS sameTable,
       EXISTS { MATCH (a)-[:SITS_IN]->(sa:Seat)-[:NEXT_TO]-(sb:Seat)<-[:SITS_IN]-(b) } AS adjacent
ORDER BY kind, a.id, b.id`;

/** Verify the seed applied cleanly (node counts). */
export const VERIFY_SEED_UI = `MATCH (n) RETURN labels(n)[0] AS label, count(n) AS n ORDER BY label`;
