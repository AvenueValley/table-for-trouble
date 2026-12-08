// Throwaway probe: candidate trait-aware wave statements against the real engine.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { seedStatements } from '../build/src/db/seed.js';
import { tutorial } from '../build/src/levels.js';
import { generateWedding } from '../build/src/gen.js';
import { NORMALIZE_SEQ, CLEAR_CASCADE, TIMELINE } from '../build/src/ui/cascade.js';
await init({ module_or_path: readFileSync(new URL('../node_modules/@relate/relate-wasm/relate_bg.wasm', import.meta.url)) });

const W0 = `
MATCH (a:Guest)-[:SITS_IN]->(sa:Seat)-[:AT]->(t:Table)
MATCH (b:Guest)-[:SITS_IN]->(sb:Seat)-[:AT]->(t)
MATCH (sa)-[:NEXT_TO]-(sb)
WHERE a.id < b.id
MATCH (a)-[r:FEUDS_WITH|EX_OF|OWES]-(b)
WITH a, b, t, type(r) AS kind, CASE type(r) WHEN 'OWES' THEN 1 ELSE 2 END AS base
WITH a, b, t, kind, base,
     CASE WHEN EXISTS {
       MATCH (a)-[:SITS_IN]->(sa2:Seat)-[:NEXT_TO]-(sm:Seat)<-[:SITS_IN]-(m:Guest)
       WHERE m.id <> a.id AND m.id <> b.id AND 'peacemaker' IN m.traits
     } THEN base - 1 ELSE base END AS sev,
     CASE WHEN 'hothead' IN a.traits OR 'hothead' IN b.traits THEN 1 ELSE 0 END AS temps
CREATE (i:Incident {
  id: 'i0_' + a.id + '_' + b.id + '_' + kind,
  wave: 0, seq: 0, kind: kind, severity: sev + temps,
  text: a.name + ' and ' + b.name, tbl: t.id, a: a.id, b: b.id,
  dampened: sev < base, heated: temps > 0
})
CREATE (i)-[:INVOLVES {role: 'instigator'}]->(a)
CREATE (i)-[:INVOLVES {role: 'instigator'}]->(b)
RETURN count(i) AS created`;

const W1 = `
MATCH (root:Incident {wave: 0})-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t:Table)
MATCH (joiner:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(t)
MATCH (joiner)-[:FRIENDS_WITH|FAMILY_OF]-(party)
WHERE NOT EXISTS { MATCH (root)-[:INVOLVES]->(joiner) }
WITH root, joiner, t, count(DISTINCT party) AS partyCount
WHERE partyCount = 1
WITH root, joiner, t, CASE WHEN 'hothead' IN joiner.traits THEN 1 ELSE 0 END AS hot
CREATE (i:Incident {
  id: 'i1_' + root.id + '_' + joiner.id,
  wave: 1, seq: 0, kind: 'taking-sides', severity: root.severity + 1 + hot,
  text: joiner.name + ' takes a side', tbl: t.id, a: joiner.id, b: root.a, cause: root.kind,
  heated: hot > 0
})
CREATE (i)-[:INVOLVES {role: 'joiner'}]->(joiner)
CREATE (root)-[:TRIGGERED]->(i)
RETURN count(i) AS created`;

const W2 = `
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

// Grapevine: a gossip seated at the source table carries an incident one table further
// (a table NEAR a NEAR table that is not itself NEAR the source).
const W3 = `
MATCH (src:Incident)-[:INVOLVES]->(party:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(fromT:Table)
MATCH (carrier:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(fromT)
WHERE 'gossip' IN carrier.traits
MATCH (fromT)-[:NEAR]-(midT:Table)-[:NEAR]-(toT:Table)
WHERE NOT (fromT)-[:NEAR]-(toT) AND toT <> fromT
MATCH (listener:Guest)-[:SITS_IN]->(:Seat)-[:AT]->(toT)
MATCH (listener)-[:FRIENDS_WITH|FAMILY_OF]-(party)
WITH src, carrier, listener, toT, count(DISTINCT party) AS n
CREATE (i:Incident {
  id: 'i3_' + src.id + '_' + carrier.id + '_' + listener.id,
  wave: 3, seq: 0, kind: 'grapevine', severity: src.severity + 1,
  text: listener.name + ' hears it second-hand', tbl: toT.id, a: listener.id, b: src.a, cause: src.kind
})
CREATE (i)-[:INVOLVES {role: 'joiner'}]->(listener)
CREATE (i)-[:INVOLVES {role: 'carrier'}]->(carrier)
CREATE (src)-[:TRIGGERED]->(i)
RETURN count(i) AS created`;

for (const [name, w] of [['tutorial', tutorial()], ['mid', generateWedding({ seed: 42, guestCount: 16, tableCount: 4, seatsPerTable: 4 })], ['showpiece', generateWedding({ seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5, edgeDensity: 1.6 })]]) {
  const d = new RelateDb();
  const r = (s, p) => JSON.parse(d.execute(s, p ? JSON.stringify(p) : null));
  for (const s of seedStatements(w)) { const e = r(s.statement, s.params); if (e.error) console.log('SEED ERR', e.error); }
  const near = r(`MATCH (a:Table)-[:NEAR]-(b:Table) WHERE a.id < b.id RETURN a.id + '-' + b.id AS p ORDER BY p`);
  for (const [lbl, s] of [['clear', CLEAR_CASCADE], ['w0', W0], ['w1', W1], ['w2', W2], ['w3', W3], ['seq', NORMALIZE_SEQ]]) { const e = r(s); if (e.error) console.log(name, lbl, 'ERR', String(e.error).slice(0, 400)); }
  const tl = r(TIMELINE);
  console.log('==', name, 'NEAR', near.rows.map((x) => x.p).join(' '), '| incidents', tl.rows.length, 'drama', tl.rows.reduce((a, x) => a + Number(x.severity), 0));
  for (const x of tl.rows.slice(0, 12)) console.log('   w' + x.wave, x.kind, 'sev', x.severity, x.a, x.b, x.tbl);
  d.free();
}
