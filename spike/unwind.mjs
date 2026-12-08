// Verify UNWIND-over-list-parameter seeding works atomically on WASM.
// This is how the generator will seed arbitrary levels without string interpolation.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));

const guests = [
  { id: 'g1', name: 'Ada', side: 'bride', traits: ['hothead'] },
  { id: 'g2', name: 'Bea', side: 'groom', traits: [] },
];
const seats = [{ id: 's1', index: 0 }, { id: 's2', index: 1 }];
const tables = [{ id: 't1', name: 'T1', x: 0, y: 0 }];
const social = [{ a: 'g1', b: 'g2', type: 'FEUDS_WITH', directed: false }];
const seating = [{ g: 'g1', s: 's1' }, { g: 'g2', s: 's2' }];
const seatAt = [{ s: 's1', t: 't1' }, { s: 's2', t: 't1' }];
const nextTo = [{ a: 's1', b: 's2' }];

// One statement: create all nodes from UNWIND lists, then match+create relationships.
const SEED = `
UNWIND $guests AS row CREATE (:Guest {id: row.id, name: row.name, side: row.side, traits: row.traits})
WITH 1 AS _x
UNWIND $seats AS row CREATE (:Seat {id: row.id, index_: row.index})
WITH 1 AS _x
UNWIND $tables AS row CREATE (:Table {id: row.id, name: row.name, x: row.x, y: row.y})
`;
// NOTE: a single statement with sequential UNWIND..CREATE blocks separated by WITH
// does not compose cleanly; test both approaches separately below.

console.log('--- approach A: one UNWIND CREATE (guests only) ---');
const a = run('UNWIND $guests AS row CREATE (:Guest {id: row.id, name: row.name, side: row.side, traits: row.traits})', { guests });
console.log('error:', a.error, 'stats:', JSON.stringify(a.stats));

console.log('--- approach B: multiple UNWIND..CREATE in ONE statement via WITH chaining ---');
// Reset for a clean test
const db2 = new RelateDb();
const run2 = (q, p) => JSON.parse(db2.execute(q, p ? JSON.stringify(p) : null));
const b = run2(SEED, { guests, seats, tables });
console.log('error:', b.error, 'stats:', JSON.stringify(b.stats));
console.log('counts:', JSON.stringify(run2('MATCH (n) RETURN labels(n) AS l, count(n) AS n ORDER BY l').rows));

console.log('--- approach C: many UNWIND CREATE statements via executeScript (NOT atomic, but each stmt atomic) ---');
const db3 = new RelateDb();
const script = [
  'UNWIND $guests AS row CREATE (:Guest {id: row.id, name: row.name, side: row.side, traits: row.traits})',
  'UNWIND $seats AS row CREATE (:Seat {id: row.id, index_: row.index})',
  'UNWIND $tables AS row CREATE (:Table {id: row.id, name: row.name, x: row.x, y: row.y})',
  // relationships: match existing nodes, create edges
  'UNWIND $social AS row MATCH (a:Guest {id: row.a}), (b:Guest {id: row.b}) CALL { WITH a, b, row CREATE (a)-[:SOCIAL {type: row.type, directed: row.directed}]->(b) } RETURN count(*) AS n',
].join('; ');
// executeScript shares one params object across statements; but we need per-statement params.
// Instead run each separately with its own params (each atomic on its own).
const c1 = db3.execute('UNWIND $guests AS row CREATE (:Guest {id: row.id, name: row.name, side: row.side, traits: row.traits})', JSON.stringify({ guests }));
const c2 = db3.execute('UNWIND $seats AS row CREATE (:Seat {id: row.id, index_: row.index})', JSON.stringify({ seats }));
const c3 = db3.execute('UNWIND $tables AS row CREATE (:Table {id: row.id, name: row.name, x: row.x, y: row.y})', JSON.stringify({ tables }));
const c4 = db3.execute('UNWIND $social AS row MATCH (a:Guest {id: row.a}), (b:Guest {id: row.b}) CREATE (a)-[:SOCIAL {type: row.type}]->(b)', JSON.stringify({ social }));
console.log('errors:', [c1, c2, c3, c4].map((t) => JSON.parse(t).error));
console.log('counts:', JSON.stringify(JSON.parse(db3.execute('MATCH (n) RETURN labels(n) AS l, count(n) AS n ORDER BY l', null)).rows));

console.log('--- approach D: ONE statement, UNWIND each list, dynamic relationship type via $($type) ---');
const db4 = new RelateDb();
const d = db4.execute(`
UNWIND $guests AS row CREATE (:Guest {id: row.id, name: row.name})
WITH 1 AS guard
UNWIND $social AS row MATCH (a:Guest {id: row.a}), (b:Guest {id: row.b}) CREATE (a)-[:$($rtype)]->(b)
`, JSON.stringify({ guests, social, rtype: 'FEUDS_WITH' }));
console.log('error:', JSON.parse(d).error);

db.free(); db2.free(); db3.free(); db4.free();
