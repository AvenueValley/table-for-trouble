// Spike: prove the Relate WASM build can run Table for Trouble's graph in a
// non-browser host (Node), and verify the Cypher forms the design doc relies on.
// This is a throwaway research file, not part of the app.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import init, { RelateDb } from '@relate/relate-wasm';

const here = dirname(fileURLToPath(import.meta.url));
const wasmBytes = readFileSync(
  join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm'),
);
await init({ module_or_path: wasmBytes });

const db = new RelateDb();
const run = (q, params) => JSON.parse(db.execute(q, params ? JSON.stringify(params) : null));

const results = [];
const check = (name, q, params) => {
  const env = run(q, params);
  results.push({ name, error: env.error, rows: env.rows, stats: env.stats, columns: env.columns });
  return env;
};

// ---------------------------------------------------------------------------
// A tiny wedding graph, mirroring DESIGN.md's schema. IDs are supplied by the
// generator (never uuid()/randomUUID(), which panic on WASM: "time not
// implemented on this platform").
// ---------------------------------------------------------------------------
const SEED = `
CREATE
  (g1:Guest {id:'g1', name:'Ada',   side:'bride',  traits:['hothead']}),
  (g2:Guest {id:'g2', name:'Bea',   side:'bride',  traits:['peacemaker']}),
  (g3:Guest {id:'g3', name:'Cleo',  side:'groom',  traits:[]}),
  (g4:Guest {id:'g4', name:'Dan',   side:'groom',  traits:['gossip']}),
  (g5:Guest {id:'g5', name:'Eve',   side:'bride',  traits:[]}),
  (g6:Guest {id:'g6', name:'Fred',  side:'groom',  traits:[]}),
  (t1:Table {id:'t1', name:'Table 1', x:0, y:0}),
  (t2:Table {id:'t2', name:'Table 2', x:1, y:0}),
  (s1:Seat {id:'s1', index:0}), (s2:Seat {id:'s2', index:1}),
  (s3:Seat {id:'s3', index:2}), (s4:Seat {id:'s4', index:0}),
  (s5:Seat {id:'s5', index:1}), (s6:Seat {id:'s6', index:2}),
  (g1)-[:SITS_IN]->(s1), (g2)-[:SITS_IN]->(s2), (g3)-[:SITS_IN]->(s3),
  (g4)-[:SITS_IN]->(s4), (g5)-[:SITS_IN]->(s5), (g6)-[:SITS_IN]->(s6),
  (s1)-[:AT]->(t1), (s2)-[:AT]->(t1), (s3)-[:AT]->(t1),
  (s4)-[:AT]->(t2), (s5)-[:AT]->(t2), (s6)-[:AT]->(t2),
  (s1)-[:NEXT_TO]->(s2), (s2)-[:NEXT_TO]->(s3), (s3)-[:NEXT_TO]->(s1),
  (s4)-[:NEXT_TO]->(s5), (s5)-[:NEXT_TO]->(s6), (s6)-[:NEXT_TO]->(s4),
  (t1)-[:NEAR]->(t2),
  (g1)-[:EX_OF]->(g2),
  (g1)-[:FEUDS_WITH]->(g3),
  (g2)-[:FRIENDS_WITH]->(g5),
  (g3)-[:PARTNER_OF]->(g6),
  (g4)-[:CRUSH_ON]->(g5),
  (g1)-[:OWES]->(g4),
  (g1)-[:FAMILY_OF]->(g5)
`;
check('seed one CREATE (many patterns)', SEED);

// Q1: can one statement hold all the writes for a wave? (Atomicity)
check('reset() then re-seed on same handle is in-memory only', 'MATCH (n) RETURN count(n) AS n');

// ---------------------------------------------------------------------------
// Verify the design doc's Cypher forms, one by one.
// ---------------------------------------------------------------------------

// (a) Feud adjacent: undirected NEXT_TO and undirected FEUDS_WITH, dedup via id<a.id
check('feud adjacent (undirected NEXT_TO + FEUDS_WITH)', `
MATCH (a:Guest)-[:SITS_IN]->(:Seat)-[:NEXT_TO]-(:Seat)<-[:SITS_IN]-(b:Guest)
MATCH (a)-[:FEUDS_WITH]-(b)
WHERE a.id < b.id
RETURN a.id AS a, b.id AS b
ORDER BY a, b`);

// (b) Same-table friendships (good company / taking sides needs this)
check('friends at same table', `
MATCH (a:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)<-[:AT]-(:Seat)<-[:SITS_IN]-(b:Guest)
MATCH (a)-[:FRIENDS_WITH]-(b)
WHERE a.id < b.id
RETURN a.id AS a, b.id AS b, t.id AS tbl`);

// (c) Jealousy: crush on B whose partner is at the same table as A and B
check('jealousy triangle (design doc query)', `
MATCH (a:Guest)-[:CRUSH_ON]->(b:Guest)-[:PARTNER_OF]-(c:Guest)
MATCH (a)-[:SITS_IN]->()-[:AT]->(t:Table)<-[:AT]-()<-[:SITS_IN]-(b)
MATCH (c)-[:SITS_IN]->()-[:AT]->(t)
RETURN a.id AS admirer, b.id AS target, c.id AS partner, t.id AS tbl`);

// (d) Move a guest: OPTIONAL MATCH ... DELETE then CREATE (design doc sketch).
// Fable flagged the unseated case; OPTIONAL MATCH handles it.
check('move guest (OPTIONAL MATCH old DELETE + CREATE)', `
MATCH (g:Guest {id:$guest}), (s:Seat {id:$seat})
OPTIONAL MATCH (g)-[old:SITS_IN]->()
DELETE old
CREATE (g)-[:SITS_IN]->(s)`, { guest: 'g1', seat: 's5' });

// (e) Verify the move landed and old edge is gone
check('verify SITS_IN after move', `
MATCH (g:Guest {id:'g1'})-[:SITS_IN]->(s:Seat) RETURN g.id AS g, s.id AS seat`);

// (f) Variable-length TRIGGERED chain + quantified path pattern (cascade "why")
// Incidents are written as ONE statement (atomic wave), then traversed with *0..3
check('create incident chain as ONE statement (atomic wave)', `
CREATE (i0:Incident {id:'i0', wave:0, kind:'feud', severity:2, text:'Ada and Cleo'}),
       (i1:Incident {id:'i1', wave:1, kind:'sides',   severity:3, text:'Eve takes Ada side'}),
       (i2:Incident {id:'i2', wave:2, kind:'spill',   severity:4, text:'spills to Table 2'}),
       (i0)-[:INVOLVES]->(:Guest {id:'g1'}),
       (i0)-[:TRIGGERED]->(i1), (i1)-[:TRIGGERED]->(i2)`);

check('why did this happen: variable-length path', `
MATCH p = (root:Incident {wave: 0})-[:TRIGGERED*0..3]->(i:Incident {id: $id})
RETURN [n IN nodes(p) | n.id] AS chain`, { id: 'i2' });

check('quantified path pattern {1,3}', `
MATCH (root:Incident {id:'i0'}) ((a)-[:TRIGGERED]->(b)){1,3} (end)
RETURN DISTINCT end.id AS reached ORDER BY reached`);

// (g) Subquery + CASE/conditional expressions for scoring in one statement
check('COUNT subquery + CASE in one statement', `
MATCH (g:Guest)
LET nFeuds = COUNT { (g)-[:FEUDS_WITH]-() }
RETURN g.id AS id, nFeuds, CASE WHEN nFeuds > 0 THEN 'feuder' ELSE 'calm' END AS mood
ORDER BY id`);

// ---------------------------------------------------------------------------
// Confirm the WASM panic gotcha and the no-transaction rule.
// ---------------------------------------------------------------------------
const begin = run('BEGIN');
results.push({ name: 'BEGIN (should be syntax error)', error: begin.error });

// uuid() is documented to panic on WASM. Wrap so a trap doesn't kill the spike;
// we simply report that we will NOT use it.
let uuidVerdict = 'not run (we supply our own ids)';
try {
  const u = run('RETURN uuid() AS u');
  uuidVerdict = u.error ?? 'returned a value';
} catch (e) {
  uuidVerdict = 'trapped: ' + String(e.message ?? e);
}
results.push({ name: 'uuid() on WASM', note: uuidVerdict });

// ---------------------------------------------------------------------------
console.log(JSON.stringify(results, null, 2));

// Version check (no version export on WASM build)
const ver = run("CALL dbms.components() YIELD name, versions WHERE name = 'Relate' RETURN versions[0] AS version");
console.log('\nengine version:', ver.rows, ver.error ?? '');
db.free();
