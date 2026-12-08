// The reception cascade: the game's payoff. All three waves are authored as
// ONE atomic Cypher statement each (DESIGN.md §3: no tx API; each statement's
// writes are atomic). Every wave MATCHes existing nodes first (a property map
// in CREATE would make a duplicate — spike/probe.mjs) and stores EVIDENCE in
// the graph: incident kind, the pair (a,b), table, severity, wave, seq, roles
// on INVOLVES edges, and TRIGGERED causal links. The renderer never guesses.
//
// Fully validated against Relate 1.5.0 WASM in spike/probe-cascade.mjs and
// probe-cascade2.mjs (2 sparks -> 2 joins -> 1 spillover for the tutorial).

/** Wave 0 — direct sparks from negative adjacency rules. One statement. */
export const WAVE0 = `
MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id
MATCH (a)-[r:FEUDS_WITH|EX_OF|OWES]-(b)
WITH a, b, t, type(r) AS kind,
     CASE type(r) WHEN 'OWES' THEN 1 ELSE 2 END AS sev
CREATE (i:Incident {
  id: 'i0_' + a.id + '_' + b.id + '_' + kind,
  wave: 0, seq: 0, kind: kind, severity: sev,
  text: a.name + ' and ' + b.name, tbl: t.id, a: a.id, b: b.id
})
CREATE (i)-[:INVOLVES {role: 'instigator'}]->(a)
CREATE (i)-[:INVOLVES {role: 'instigator'}]->(b)
RETURN count(i) AS created`;

/** Wave 1 — "taking sides": a same-table friend/family of exactly one party
 * joins, raising severity. One statement. TRIGGERED links to the root. */
export const WAVE1 = `
MATCH (root:Incident {wave: 0})-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t)
MATCH (joiner)-[:FRIENDS_WITH|FAMILY_OF]-(party)
WHERE NOT EXISTS { MATCH (root)-[:INVOLVES]->(joiner) }
WITH root, joiner, t, count(DISTINCT party) AS partyCount
WHERE partyCount = 1
CREATE (i:Incident {
  id: 'i1_' + root.id + '_' + joiner.id,
  wave: 1, seq: 0, kind: 'taking-sides', severity: root.severity + 1,
  text: joiner.name + ' takes a side', tbl: t.id, a: joiner.id, b: root.a, cause: root.kind
})
CREATE (i)-[:INVOLVES {role: 'joiner'}]->(joiner)
CREATE (root)-[:TRIGGERED]->(i)
RETURN count(i) AS created`;

/** Wave 2 — spillover: an incident at severity >= 3 pulls in friends/family
 * at a NEAR table. One statement. */
export const WAVE2 = `
MATCH (src:Incident)-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(fromT:Table)
MATCH (fromT)-[:NEAR]-(toT:Table)
MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(toT)
MATCH (joiner)-[:FRIENDS_WITH|FAMILY_OF]-(party)
WHERE src.severity >= 3
WITH src, joiner, toT, count(DISTINCT party) AS n
CREATE (i:Incident {
  id: 'i2_' + src.id + '_' + joiner.id,
  wave: 2, seq: 0, kind: 'spillover', severity: src.severity + 1,
  text: joiner.name + ' is pulled in', tbl: toT.id, a: joiner.id, b: src.a, cause: src.kind
})
CREATE (i)-[:INVOLVES {role: 'joiner'}]->(joiner)
CREATE (src)-[:TRIGGERED]->(i)
RETURN count(i) AS created`;

/** Assign a numeric seq per wave in deterministic (id) order — so
 * ORDER BY wave, seq is stable and lexical i10-i2 ordering is irrelevant. */
export const NORMALIZE_SEQ = `
MATCH (i:Incident)
WITH i ORDER BY i.wave, i.id
WITH collect(i) AS incs
UNWIND range(0, size(incs) - 1) AS idx
SET (incs[idx]).seq = idx
RETURN count(*) AS n`;

/** Remove any previous cascade (reception is re-runnable). One statement. */
export const CLEAR_CASCADE = `MATCH (i:Incident) DETACH DELETE i`;

/** The complete ordered incident timeline, with involved guests + roles. */
export const TIMELINE = `
MATCH (i:Incident)
OPTIONAL MATCH (i)-[iv:INVOLVES]->(g:Guest)
RETURN i.wave AS wave, i.seq AS seq, i.id AS id, i.kind AS kind,
       i.severity AS severity, i.text AS text, i.tbl AS tbl,
       i.a AS a, i.b AS b,
       collect(CASE WHEN g IS NULL THEN NULL ELSE g.id END) AS involved
ORDER BY wave, seq, id`;

/** The causal chain from a wave-0 root to a given incident (the "why"). */
export const WHY_CHAIN = `
MATCH p = (root:Incident {wave: 0})-[:TRIGGERED*0..3]->(i:Incident {id: $id})
RETURN [n IN nodes(p) | n.id] AS chain
ORDER BY chain
LIMIT 1`;

/** Count incidents (for duplicate-start protection / empty-timeline handling). */
export const INCIDENT_COUNT = `MATCH (i:Incident) RETURN count(i) AS n`;

/** A deterministic human caption for an incident, from stored evidence. */
export interface Incident {
  wave: number;
  seq: number;
  id: string;
  kind: string;
  severity: number;
  text: string;
  tbl: string;
  a: string;
  b: string;
  involved: string[];
}

// Wave labels live in copy.ts (single source of truth for player-facing text).
export { WAVE_LABELS } from './copy.js';

/**
 * Build a legible, in-voice one-line caption from incident EVIDENCE stored in
 * the graph (never invent allies/traits). Voice: a discreet society columnist.
 * Templates are keyed by incident kind/wave; mechanical facts (+N drama, count)
 * are kept in a separate line by the UI (VISUAL_IDENTITY.md, Sol + Kimi).
 */
export function incidentCaption(inc: Incident, nameOf: Map<string, string>): string {
  const an = nameOf.get(inc.a) ?? inc.a;
  const bn = nameOf.get(inc.b) ?? inc.b;
  const table = tableLabel(inc.tbl);
  if (inc.wave === 0) {
    switch (inc.kind) {
      case 'FEUDS_WITH':
        return `At ${table}, ${an} and ${bn} turned one careful hello into a very long silence.`;
      case 'EX_OF':
        return `${an} and ${bn} shared a table, a bread basket, and absolutely no eye contact.`;
      case 'OWES':
        return `At ${table}, ${an} found ${bn} precisely the person they had hoped to avoid.`;
      default:
        return `At ${table}, ${an} and ${bn} have been seated side by side. A remarkably formal hello follows.`;
    }
  }
  if (inc.wave === 1) {
    // Only name an ally if the stored evidence (b) identifies one; otherwise
    // "takes notice" (Sol's honesty rule — don't guess from participant lists).
    return inc.b
      ? `Word of the trouble at ${table} reached ${an}, who took ${bn}'s side.`
      : `Word of the trouble at ${table} reached ${an}, who took notice.`;
  }
  if (inc.wave === 2) {
    return `By dessert, the seating at ${table} was still the subject of conversation.`;
  }
  return inc.text;
}

/** Humanize a stored table id (t1 -> "Table 1") for player-facing captions. */
function tableLabel(id: string): string {
  const m = /^t(\d+)$/.exec(id);
  return m ? `Table ${m[1]}` : id;
}
