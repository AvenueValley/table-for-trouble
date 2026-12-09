// Verify a clean (zero-drama) arrangement is REACHABLE for the two easy levels.
// Greedy + swap search over the level's seats, scored by the cascade drama.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateWedding } from '../build/src/gen.js';
import { seedStatements } from '../build/src/db/seed.js';
import { WAVE0, WAVE1, WAVE2, WAVE3, CLEAR_CASCADE, NORMALIZE_SEQ, TIMELINE } from '../build/src/ui/cascade.js';
const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });

const WAVES = [CLEAR_CASCADE, WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ];
const MOVE = `MATCH (g:Guest {id:$guest}), (s:Seat {id:$seat})
OPTIONAL MATCH (g)-[og:SITS_IN]->(old:Seat) OPTIONAL MATCH (o:Guest)-[oo:SITS_IN]->(s)
DELETE og, oo CREATE (g)-[:SITS_IN]->(s) WITH o, old WHERE o IS NOT NULL AND old IS NOT NULL AND old.id <> s.id
CREATE (o)-[:SITS_IN]->(old)`;
const SWAP = `MATCH (a:Guest {id:$a})-[:SITS_IN]->(sa:Seat), (b:Guest {id:$b})-[:SITS_IN]->(sb:Seat)
OPTIONAL MATCH (a)-[ra:SITS_IN]->() OPTIONAL MATCH (b)-[rb:SITS_IN]->()
DELETE ra, rb CREATE (a)-[:SITS_IN]->(sb) CREATE (b)-[:SITS_IN]->(sa)`;

function drama(db) {
  const q = (s, p) => JSON.parse(db.execute(s, p ? JSON.stringify(p) : null));
  for (const s of WAVES) q(s);
  const tl = q(TIMELINE);
  return tl.rows.reduce((s, r) => s + Number(r['severity']), 0);
}

for (const [name, seed, n, tc, sp] of [['easy-1', 30, 10, 3, 4], ['easy-2', 36, 12, 3, 4]]) {
  const w = generateWedding({ seed, guestCount: n, tableCount: tc, seatsPerTable: sp, edgeDensity: 1.0 });
  const db = new RelateDb();
  const q = (s, p) => JSON.parse(db.execute(s, p ? JSON.stringify(p) : null));
  for (const s of seedStatements(w)) q(s.statement, s.params);
  const seats = w.seats.map((s) => s.id);
  const guests = w.guests.map((g) => g.id);
  let best = drama(db);
  // Greedy pairwise swap search (bounded) to find a zero-drama arrangement.
  let improved = true, rounds = 0;
  while (improved && best > 0 && rounds < 40) {
    improved = false; rounds++;
    for (let i = 0; i < guests.length && best > 0; i++) {
      for (let j = i + 1; j < guests.length && best > 0; j++) {
        q(SWAP, { a: guests[i], b: guests[j] });
        const d = drama(db);
        if (d < best) { best = d; improved = true; }
        else q(SWAP, { a: guests[i], b: guests[j] }); // undo
      }
    }
  }
  console.log(`${name} (seed ${seed}): initial drama -> best reachable drama = ${best} (${rounds} rounds)`);
  db.free();
}
