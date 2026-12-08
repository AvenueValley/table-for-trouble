// Build committed .rl store files that judges can open with the Relate CLI.
// The WASM build cannot open .rl stores, so these are produced with the Node
// client (@relate/relate) from the SAME schema/seed as the browser.
//
// Usage: node build/scripts/build-store.js
// Output: stores/<level-id>.rl

import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeEngine } from '../src/db/node.js';
import { applyWedding } from '../src/db/apply.js';
import { LEVEL_IDS, levelById } from '../src/levels.js';
import { generateWedding } from '../src/gen.js';

// __dirname is <root>/build/scripts, so climb two to reach the project root.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const storeDir = join(root, 'stores');
mkdirSync(storeDir, { recursive: true });

// The three committed levels: tutorial (8), mid (16), showpiece (40).
const levels: { id: string; wedding: ReturnType<typeof levelById> }[] = [
  { id: 'tutorial', wedding: levelById('tutorial') },
  { id: 'mid', wedding: generateWedding({ seed: 42, guestCount: 16, tableCount: 4, seatsPerTable: 4 }) },
  { id: 'showpiece', wedding: generateWedding({ seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5, edgeDensity: 1.6 }) },
];
void LEVEL_IDS;

for (const { id, wedding } of levels) {
  const file = join(storeDir, `${id}.rl`);
  rmSync(file, { force: true });
  const engine = new NodeEngine(file);
  const result = await applyWedding(engine, wedding);
  engine.checkpoint();
  engine.close();
  console.log(`${id}: ${wedding.guests.length} guests, ${result.statements} statements -> stores/${id}.rl`);
  console.log('  node counts:', JSON.stringify(result.counts));
}
