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
import { LEVEL_DEFS } from '../src/levels.js';

// __dirname is <root>/build/scripts, so climb two to reach the project root.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const storeDir = join(root, 'stores');
mkdirSync(storeDir, { recursive: true });

// One canonical level list (src/levels.ts) shared with the UI picker.
for (const { id, wedding: makeWedding } of LEVEL_DEFS) {
  const wedding = makeWedding();
  const file = join(storeDir, `${id}.rl`);
  rmSync(file, { force: true });
  const engine = new NodeEngine(file);
  const result = await applyWedding(engine, wedding);
  engine.checkpoint();
  engine.close();
  console.log(`${id}: ${wedding.guests.length} guests, ${result.statements} statements -> stores/${id}.rl`);
  console.log('  node counts:', JSON.stringify(result.counts));
}
