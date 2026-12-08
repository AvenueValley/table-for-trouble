import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));
run(`CREATE (g1:Guest {id:'g1'}), (s1:Seat {id:'s1'}), (t:Table {id:'t1', x:0, y:0}), (g1)-[:SITS_IN]->(s1), (s1)-[:AT]->(t)`);
const SWAP = `MATCH (g:Guest {id: $guest}), (s:Seat {id: $seat})
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat)
OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE og, oo
CREATE (g)-[:SITS_IN]->(s)
WITH o, old WHERE o IS NOT NULL AND old IS NOT NULL
CREATE (o)-[:SITS_IN]->(old)`;
console.log('same-seat swap error:', run(SWAP, {guest:'g1', seat:'s1'}).error);
const n = run(`MATCH (g:Guest {id:'g1'})-[:SITS_IN]->() RETURN count(*) AS n`);
console.log('SITS_IN edges after no-op (want 1):', JSON.stringify(n.rows));
db.free();
