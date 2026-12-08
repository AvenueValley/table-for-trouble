// Validate the reception-cascade Cypher against the real Relate 1.5.0 WASM engine.
// Each wave must be ONE atomic statement (no tx API), MATCH-first (property maps
// in CREATE make duplicate nodes), with evidence preserved in the graph.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedStatements } from '../build/src/db/seed.js';
import { levelById } from '../build/src/levels.js';

const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));
for (const s of seedStatements(levelById('tutorial'))) {
  const r = run(s.statement, s.params);
  if (r.error) { console.log('SEED ERR', s.label, r.error); }
}

// WAVE 0: each NEGATIVE adjacency rule match creates one Incident with
// evidence: kind (the relationship), a/b (the pair), tbl, severity, seq.
// One statement, MATCH existing nodes, CREATE new Incident + INVOLVES edges
// (with role on the edge so the renderer never has to guess).
const WAVE0 = `
MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id
MATCH (a)-[r:FEUDS_WITH|EX_OF|OWES]-(b)
WITH a, b, t, type(r) AS kind,
     CASE type(r) WHEN 'FEUDS_WITH' THEN 2 WHEN 'EX_OF' THEN 2 ELSE 1 END AS severity
CREATE (i:Incident {
  id: 'i0_' + a.id + '_' + b.id + '_' + kind,
  wave: 0, kind: kind, severity: severity, seq: 0,
  text: a.name + ' and ' + b.name, tbl: t.id, a: a.id, b: b.id
})
CREATE (i)-[:INVOLVES {role: 'instigator'}]->(a)
CREATE (i)-[:INVOLVES {role: 'instigator'}]->(b)
RETURN count(i) AS sparks`;

console.log('=== WAVE 0 ===');
const w0 = run(WAVE0);
console.log('error:', w0.error, 'sparks created:', JSON.stringify(w0.rows));

const inc0 = run(`MATCH (i:Incident) RETURN i.id AS id, i.wave AS wave, i.kind AS kind, i.severity AS sev, i.a AS a, i.b AS b, i.tbl AS tbl ORDER BY id`);
console.log('wave0 incidents:', JSON.stringify(inc0.rows, null, 0));

// WAVE 1: "taking sides" — for each wave-0 incident, a guest at the SAME table
// who is FRIENDS_WITH or FAMILY_OF exactly one of the two parties joins,
// raising severity by 1. One statement. Evidence: which parent incident + the
// joining guest + the relationship that pulled them in.
const WAVE1 = `
MATCH (root:Incident {wave: 0})-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t)
MATCH (joiner)-[why:FRIENDS_WITH|FAMILY_OF]-(party)
WHERE NOT EXISTS { MATCH (root)-[:INVOLVES]->(joiner) }
WITH root, joiner, t, collect(DISTINCT type(why)) AS reasons, count(DISTINCT party) AS partyCount
WHERE partyCount = 1
CREATE (i:Incident {
  id: 'i1_' + root.id + '_' + joiner.id,
  wave: 1, kind: 'taking-sides', severity: root.severity + 1, seq: 0,
  text: joiner.name + ' takes a side for ' + root.a, tbl: t.id,
  a: joiner.id, b: root.a
})
CREATE (i)-[:INVOLVES {role: 'joiner'}]->(joiner)
CREATE (root)-[:TRIGGERED]->(i)
RETURN count(i) AS joins`;

console.log('=== WAVE 1 ===');
const w1 = run(WAVE1);
console.log('error:', w1.error, 'joins created:', JSON.stringify(w1.rows));

// WAVE 2: spillover — an incident at severity >= 3 pulls in friends/family at
// a NEAR table. One statement.
const WAVE2 = `
MATCH (src:Incident)-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(fromT:Table)
MATCH (fromT)-[:NEAR]-(toT:Table)
MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(toT)
MATCH (joiner)-[:FRIENDS_WITH|FAMILY_OF]-(party)
WHERE src.severity >= 3
WITH src, joiner, toT, count(DISTINCT party) AS n
CREATE (i:Incident {
  id: 'i2_' + src.id + '_' + joiner.id,
  wave: 2, kind: 'spillover', severity: src.severity + 1, seq: 0,
  text: joiner.name + ' is pulled in from ' + toT.id, tbl: toT.id,
  a: joiner.id, b: src.a
})
CREATE (i)-[:INVOLVES {role: 'joiner'}]->(joiner)
CREATE (src)-[:TRIGGERED]->(i)
RETURN count(i) AS spills`;

console.log('=== WAVE 2 ===');
const w2 = run(WAVE2);
console.log('error:', w2.error, 'spills created:', JSON.stringify(w2.rows));

// Ordered timeline (numeric seq + wave, id as tiebreak)
const timeline = run(`MATCH (i:Incident) RETURN i.wave AS wave, i.seq AS seq, i.id AS id, i.kind AS kind, i.severity AS sev, i.a AS a, i.b AS b, i.tbl AS tbl ORDER BY wave, seq, id`);
console.log('=== TIMELINE ===', JSON.stringify(timeline.rows, null, 0));

// Why-chain (variable-length TRIGGERED from a wave-0 root)
const why = run(`MATCH p = (root:Incident {wave: 0})-[:TRIGGERED*0..3]->(i:Incident {id: $id})
RETURN [n IN nodes(p) | n.id] AS chain`, { id: 'i2_i0_g1_g3_FEUDDS_WITH_g5' });
console.log('=== WHY (sample) ===', JSON.stringify(why.rows));

// Involves with roles
const roles = run(`MATCH (i:Incident)-[r:INVOLVES]->(g:Guest) RETURN i.id AS inc, r.role AS role, g.id AS guest ORDER BY inc, role, guest LIMIT 8`);
console.log('=== ROLES ===', JSON.stringify(roles.rows));

// Verify no duplicate guest nodes created (MATCH-first discipline)
const dupeGuests = run(`MATCH (g:Guest) WITH g.id AS id, count(*) AS n WHERE n > 1 RETURN id, n`);
console.log('=== duplicate guests (want []) ===', JSON.stringify(dupeGuests.rows));

db.free();
