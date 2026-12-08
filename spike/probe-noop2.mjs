import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));
const SWAP = `
MATCH (g:Guest {id: $guest}), (s:Seat {id: $seat})
OPTIONAL MATCH (g)-[existing:SITS_IN]->(s)
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat)
OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE existing, og, oo
CREATE (g)-[:SITS_IN]->(s)
WITH o, old
WHERE o IS NOT NULL AND old IS NOT NULL AND old.id <> s.id
CREATE (o)-[:SITS_IN]->(old)`;
const seeded = () => run(`MATCH (g:Guest)-[:SITS_IN]->(s:Seat) RETURN g.id AS g, s.id AS s ORDER BY g`).rows;
run(`CREATE (g1:Guest {id:'g1'}), (g2:Guest {id:'g2'}), (s1:Seat {id:'s1'}), (s2:Seat {id:'s2'}),
 (t:Table {id:'t1', x:0, y:0}), (g1)-[:SITS_IN]->(s1), (g2)-[:SITS_IN]->(s2),
 (s1)-[:AT]->(t), (s2)-[:AT]->(t)`);
console.log('initial     ', JSON.stringify(seeded()));
console.log('SAME seat:', run(SWAP, {guest:'g1', seat:'s1'}).error, JSON.stringify(seeded()));
console.log('SWAP g1<->g2:', run(SWAP, {guest:'g1', seat:'s2'}).error, JSON.stringify(seeded()));
console.log('SAME seat again:', run(SWAP, {guest:'g1', seat:'s2'}).error, JSON.stringify(seeded()));
const dup = run(`MATCH (g:Guest)-[:SITS_IN]->() WITH g.id AS g, count(*) AS n WHERE n>1 RETURN g, n`);
console.log('duplicate guest edges:', JSON.stringify(dup.rows));
db.free();
