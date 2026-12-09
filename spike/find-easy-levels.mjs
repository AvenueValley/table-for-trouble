// Search generator seeds for GENTLE weddings (few conflicts, mostly
// satisfiable positive constraints) for two easy levels between 8 and 16 guests.
import init, { RelateDb } from '@relate/relate-wasm';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateWedding } from '../build/src/gen.js';
import { seedStatements } from '../build/src/db/seed.js';
import { WAVE0, WAVE1, WAVE2, WAVE3, CLEAR_CASCADE, NORMALIZE_SEQ, TIMELINE } from '../build/src/ui/cascade.js';

const here = dirname(fileURLToPath(import.meta.url));
await init({ module_or_path: readFileSync(join(here, '..', 'node_modules/@relate/relate-wasm/relate_bg.wasm')) });
const db = new RelateDb();
const run = (q, p) => JSON.parse(db.execute(q, p ? JSON.stringify(p) : null));

const NEGATIVE = new Set(['FEUDS_WITH', 'EX_OF', 'OWES', 'CRUSH_ON']);
const POSITIVE = new Set(['FRIENDS_WITH', 'FAMILY_OF', 'PARTNER_OF']);

function describe(w) {
  const neg = w.social.filter((e) => NEGATIVE.has(e.type)).length;
  const pos = w.social.filter((e) => POSITIVE.has(e.type)).length;
  const traits = w.guests.filter((g) => g.traits.length).length;
  // how many guests have at least one friend/family (satisfiable "has-company")
  const withFriends = new Set();
  for (const e of w.social) if (POSITIVE.has(e.type) || e.type === 'FRIENDS_WITH' || e.type === 'FAMILY_OF') {
    withFriends.add(e.a); withFriends.add(e.b);
  }
  return { neg, pos, traits, edges: w.social.length, withFriends: withFriends.size };
}

/** Run the cascade on a FRESH db (no state accumulation), return drama total. */
function dramaOf(w) {
  const d = new RelateDb();
  const q = (s, p) => JSON.parse(d.execute(s, p ? JSON.stringify(p) : null));
  for (const s of seedStatements(w)) { const r = q(s.statement, s.params); if (r.error) { d.free(); return { err: r.error }; } }
  for (const s of [CLEAR_CASCADE, WAVE0, WAVE1, WAVE2, WAVE3, NORMALIZE_SEQ]) { const r = q(s); if (r.error) { d.free(); return { err: r.error }; } }
  const tl = q(TIMELINE);
  const drama = tl.rows.reduce((s, r) => s + Number(r['severity']), 0);
  d.free();
  return { drama, incidents: tl.rows.length };
}

const target = process.argv[2] ? Number(process.argv[2]) : 10;
const tableCount = process.argv[3] ? Number(process.argv[3]) : 3;
const seats = process.argv[4] ? Number(process.argv[4]) : 4;

const candidates = [];
for (let seed = 1; seed <= 60; seed++) {
  const w = generateWedding({ seed, guestCount: target, tableCount, seatsPerTable: seats, edgeDensity: 1.0 });
  const d = describe(w);
  // gentle: conflicts <= 3, at least as many positive edges as negative,
  // few traits. Prefer more positive edges (satisfaction headroom).
  if (d.neg > 3 || d.pos < d.neg || d.traits > Math.ceil(target / 3)) continue;
  candidates.push({ seed, ...d, w });
}
candidates.sort((a, b) => a.neg - b.neg || b.pos - a.pos || a.traits - b.traits);
console.log(`=== ${target} guests, ${tableCount} tables × ${seats} seats: ${candidates.length} gentle seeds ===`);
for (const c of candidates.slice(0, 12)) {
  const d = dramaOf(c.w);
  console.log(`seed ${String(c.seed).padStart(2)}: neg=${c.neg} pos=${c.pos} traits=${c.traits} edges=${c.edges} withFriends=${c.withFriends} drama=${d.drama ?? d.err} incidents=${d.incidents ?? '?'}`);
}
db.free();
