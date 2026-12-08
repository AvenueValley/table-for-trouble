// Verify the atomic guest-move/swap statement and type(r) used by the seating UI.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));

// Minimal graph: 3 guests, 3 seats, 1 table, ring of NEXT_TO
run(`CREATE (g1:Guest {id:'g1', name:'Ada'}), (g2:Guest {id:'g2', name:'Bea'}), (g3:Guest {id:'g3', name:'Cleo'}),
 (s1:Seat {id:'s1', index_:0}), (s2:Seat {id:'s2', index_:1}), (s3:Seat {id:'s3', index_:2}),
 (t:Table {id:'t1', name:'T1', x:0, y:0}),
 (g1)-[:SITS_IN]->(s1), (g2)-[:SITS_IN]->(s2),
 (s1)-[:AT]->(t), (s2)-[:AT]->(t), (s3)-[:AT]->(t),
 (s1)-[:NEXT_TO]->(s2), (s2)-[:NEXT_TO]->(s3), (s3)-[:NEXT_TO]->(s1),
 (g1)-[:FEUDS_WITH]->(g2), (g3)-[:CRUSH_ON]->(g1), (g1)-[:OWES]->(g3)`);

const SWAP = `MATCH (g:Guest {id: $guest}), (s:Seat {id: $seat})
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat)
OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE og, oo
CREATE (g)-[:SITS_IN]->(s)
WITH o, old
WHERE o IS NOT NULL AND old IS NOT NULL
CREATE (o)-[:SITS_IN]->(old)`;

const UNSEAT = `MATCH (g:Guest {id:$guest})-[r:SITS_IN]->() DELETE r`;
const SEATED = `MATCH (g:Guest)-[:SITS_IN]->(s:Seat) RETURN g.id AS guest, s.id AS seat ORDER BY guest`;

const show = (label) => {
  const r = run(SEATED);
  console.log(label.padEnd(34), r.error ?? JSON.stringify(r.rows));
};

console.log('=== initial ==='); show('initial');
console.log('=== type(r) / social edges ===');
const social = run(`MATCH (a:Guest)-[r]->(b:Guest) RETURN a.id AS a, b.id AS b, type(r) AS type ORDER BY a, b, type`);
console.log('error:', social.error, 'rows:', JSON.stringify(social.rows));

console.log('=== CASE 1: lobby guest g3 -> empty seat s3 ===');
console.log('swap error:', run(SWAP, { guest: 'g3', seat: 's3' }).error); show('after g3->s3');

console.log('=== CASE 2: seated g1 -> empty seat s3 ===');
console.log('swap error:', run(SWAP, { guest: 'g1', seat: 's3' }).error); show('after g1->s3');

console.log('=== CASE 3: seated g1 -> occupied seat s2 (swap with g2) ===');
console.log('swap error:', run(SWAP, { guest: 'g1', seat: 's2' }).error); show('after g1<->g2 swap');

console.log('=== CASE 4: lobby guest -> occupied seat (bump to lobby) ===');
run(UNSEAT, { guest: 'g3' }); show('after unseat g3');
console.log('swap error:', run(SWAP, { guest: 'g3', seat: 's2' }).error); show('after g3->s2 (g2 to lobby)');

console.log('=== invariants ===');
const inv = run(`MATCH (g:Guest)-[:SITS_IN]->(s:Seat)
WITH s.id AS seat, count(*) AS n WHERE n > 1 RETURN seat, n`);
console.log('duplicate occupants:', inv.error ?? JSON.stringify(inv.rows));
const dup = run(`MATCH (g:Guest)-[:SITS_IN]->() WITH g.id AS guest, count(*) AS n WHERE n > 1 RETURN guest, n`);
console.log('guests in 2 seats:', dup.error ?? JSON.stringify(dup.rows));

db.free();
