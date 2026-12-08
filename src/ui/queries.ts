// All Cypher the UI runs, in one place. Every read returns rows keyed by column
// name; every write is ONE atomic statement (DESIGN.md §3: no tx API).
// These are the graph-side of the seating UI — the browser never keeps a
// parallel copy of guests/seating; it renders from these query results.

/** The signed score breakdown: one row per rule match, with its caption data. */
export const SCORE_ROWS = `
MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id
MATCH (a)-[r]-(b)
RETURN a.id AS a, b.id AS b, type(r) AS kind, t.id AS tbl
ORDER BY a, b, kind`;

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

/** Verify the seed applied cleanly (node counts). */
export const VERIFY_SEED_UI = `MATCH (n) RETURN labels(n)[0] AS label, count(n) AS n ORDER BY label`;
