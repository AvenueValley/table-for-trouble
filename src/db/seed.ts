// Turns a Wedding into an ordered list of Cypher statements + their parameters.
//
// VERIFIED CONSTRAINTS (spike/unwind.mjs, DESIGN.md §3):
//  - Do NOT chain multiple `UNWIND … CREATE` groups in one statement with
//    `WITH 1 AS guard`: the lists cross-join (2 guests x 2 seats produced 4
//    Seats). One group per statement.
//  - A property map in CREATE (e.g. `(:Guest {id:'g1'})`) creates a NEW node;
//    to attach relationships, MATCH existing nodes first, then CREATE.
//  - Each statement is atomic on its own; there is no transaction API on WASM.
//
// So seeding is a sequence of statements. The caller runs them in order; a
// partial seed is detectable because it will fail the verification query.

import type { Wedding } from '../schema.js';

export interface SeedStatement {
  /** Human label, also shown in the query drawer. */
  label: string;
  statement: string;
  params: Record<string, unknown>;
}

/** Build every statement needed to create a wedding from scratch (no Incidents). */
export function seedStatements(w: Wedding): SeedStatement[] {
  const out: SeedStatement[] = [];

  out.push({
    label: 'guests',
    statement: `UNWIND $rows AS row
CREATE (:Guest {id: row.id, name: row.name, side: row.side, traits: row.traits, bio: row.bio})`,
    params: { rows: w.guests },
  });
  out.push({
    label: 'seats',
    statement: `UNWIND $rows AS row
CREATE (:Seat {id: row.id, index_: row.index})`,
    params: { rows: w.seats },
  });
  out.push({
    label: 'tables',
    statement: `UNWIND $rows AS row
CREATE (:Table {id: row.id, name: row.name, x: row.x, y: row.y})`,
    params: { rows: w.tables },
  });

  // Social edges. A single statement with one UNWIND; the relationship type is
  // bound dynamically with $($rtype) — verified working on WASM. We split by
  // type so one params object carries one $rtype per statement.
  for (const type of distinctTypes(w)) {
    const rows = w.social.filter((e) => e.type === type);
    if (rows.length === 0) continue;
    out.push({
      label: `social:${type}`,
      statement: `UNWIND $rows AS row
MATCH (a:Guest {id: row.a}), (b:Guest {id: row.b})
CREATE (a)-[:$($rtype)]->(b)`,
      params: { rows: rows.map((e) => ({ a: e.a, b: e.b })), rtype: type },
    });
  }

  out.push({
    label: 'spatial:AT',
    statement: `UNWIND $rows AS row
MATCH (s:Seat {id: row.seat}), (t:Table {id: row.table})
CREATE (s)-[:AT]->(t)`,
    params: { rows: w.spatial.seatAt },
  });
  out.push({
    label: 'spatial:NEXT_TO',
    statement: `UNWIND $rows AS row
MATCH (a:Seat {id: row.a}), (b:Seat {id: row.b})
CREATE (a)-[:NEXT_TO]->(b)`,
    params: { rows: w.spatial.nextTo },
  });
  if (w.spatial.near.length > 0) {
    out.push({
      label: 'spatial:NEAR',
      statement: `UNWIND $rows AS row
MATCH (a:Table {id: row.a}), (b:Table {id: row.b})
CREATE (a)-[:NEAR]->(b)`,
      params: { rows: w.spatial.near },
    });
  }
  if (w.seating.length > 0) {
    out.push({
      label: 'seating:SITS_IN',
      statement: `UNWIND $rows AS row
MATCH (g:Guest {id: row.guest}), (s:Seat {id: row.seat})
CREATE (g)-[:SITS_IN]->(s)`,
      params: { rows: w.seating },
    });
  }

  return out;
}

function distinctTypes(w: Wedding): string[] {
  const seen = new Set<string>();
  for (const e of w.social) seen.add(e.type);
  return [...seen];
}

/** A read that confirms a seed applied cleanly (no duplicate ids). */
export const VERIFY_SEED = `MATCH (n)
RETURN labels(n)[0] AS label, count(n) AS n
ORDER BY label`;

/** Move a guest to a seat — the only edge the player changes (verified). */
export const MOVE_GUEST = `MATCH (g:Guest {id: $guest}), (s:Seat {id: $seat})
OPTIONAL MATCH (g)-[old:SITS_IN]->()
DELETE old
CREATE (g)-[:SITS_IN]->(s)`;
