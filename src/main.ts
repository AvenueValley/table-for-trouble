// Browser bootstrap. Proves the critical path: engine loads in a module worker
// from static files, seeds the tutorial level, runs the scoring rules, and
// renders from query results (never from a parallel JS array of guests).
// The full game (drag seats, live sparks, cascade) builds on this.

import { WasmEngine } from './db/backend.js';
import { seedStatements } from './db/seed.js';
import { levelById } from './levels.js';
import { SCORING_RULES, caption, ruleScore } from './rules.js';
import { VERIFY_SEED } from './db/seed.js';

const status = document.getElementById('status')!;
const board = document.getElementById('board')!;
const scoreEl = document.getElementById('score')!;
const queries = document.getElementById('queries')!;
const raw = document.getElementById('raw') as HTMLPreElement;

function fatal(msg: string): void {
  status.textContent = `Engine error: ${msg}`;
  status.setAttribute('data-state', 'error');
}

async function main(): Promise<void> {
  const wedding = levelById('tutorial');
  const engine = new WasmEngine({
    workerUrl: new URL('./app/db/worker.js', document.baseURI),
    seed: seedStatements(wedding),
    // OPFS is optional; leave it off so the :memory: path is proven first.
    // store: 'table-for-trouble',
  });

  try {
    await engine.ready;
  } catch (e) {
    fatal((e as Error).message);
    return;
  }

  // Verify the seed (renders from the graph, not from JS state).
  const verify = await engine.run(VERIFY_SEED);
  const counts = verify.rows
    .map((r) => `${r['label']}: ${r['n']}`)
    .join(', ');
  status.textContent = `Relate is running in a worker. Seeded: ${counts}.`;
  status.setAttribute('data-state', 'ready');

  // Run every scoring rule and render the score + query drawer.
  let total = 0;
  const lines: string[] = [];
  const drawers: string[] = [];
  for (const rule of SCORING_RULES) {
    const env = await engine.run(rule.statement, rule.params);
    const rows = env.rows as Record<string, unknown>[];
    const contribution = ruleScore(rule, rows);
    total += contribution;
    if (rows.length > 0) {
      lines.push(
        `<div class="rule ${contribution < 0 ? 'neg' : 'pos'}">` +
          `${rule.label} (${contribution >= 0 ? '+' : ''}${contribution}): ` +
          rows.map((r) => caption(rule, r)).join('; ') +
          `</div>`,
      );
    }
    drawers.push(
      `<details><summary>${rule.label} — ${rows.length} match(es), weight ${rule.weight}</summary>` +
        `<pre>${escapeHtml(rule.statement)}</pre></details>`,
    );
  }
  scoreEl.innerHTML = `<strong>Total: ${total}</strong>` + lines.join('');
  queries.innerHTML = '<h2>Queries</h2>' + drawers.join('');
  raw.textContent = JSON.stringify(verify.rows, null, 2);

  // A minimal SVG room drawn from a graph query, proving the render-from-graph
  // principle even at this stage.
  const layout = await engine.run(`
MATCH (t:Table)
OPTIONAL MATCH (s:Seat)-[:AT]->(t)
OPTIONAL MATCH (g:Guest)-[:SITS_IN]->(s)
RETURN t.id AS table, t.x AS x, t.y AS y,
       s.id AS seat, s.index_ AS idx, g.name AS guest
ORDER BY table, idx`);
  board.innerHTML = renderRoom(layout.rows as Record<string, unknown>[]);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
}

function renderRoom(rows: Record<string, unknown>[]): string {
  const tables = new Map<string, { x: number; y: number; seats: { idx: number; guest: string }[] }>();
  for (const r of rows) {
    const id = String(r['table']);
    if (!tables.has(id)) tables.set(id, { x: Number(r['x']), y: Number(r['y']), seats: [] });
    if (r['seat']) tables.get(id)!.seats.push({ idx: Number(r['idx'] ?? 0), guest: String(r['guest'] ?? '') });
  }
  let svg = '<svg viewBox="0 0 500 320" xmlns="http://www.w3.org/2000/svg">';
  for (const [id, t] of tables) {
    svg += `<circle cx="${t.x}" cy="${t.y}" r="60" fill="none" stroke="#888" stroke-width="2"/>`;
    svg += `<text x="${t.x}" y="${t.y - 68}" text-anchor="middle" font-size="12">${escapeHtml(id)}</text>`;
    for (const seat of t.seats) {
      const angle = (seat.idx / Math.max(1, t.seats.length)) * 2 * Math.PI - Math.PI / 2;
      const sx = t.x + 78 * Math.cos(angle);
      const sy = t.y + 78 * Math.sin(angle);
      svg += `<circle cx="${sx}" cy="${sy}" r="12" fill="${seat.guest ? '#8a8' : '#ddd'}"/>`;
      if (seat.guest) {
        svg += `<text x="${sx}" y="${sy + 4}" text-anchor="middle" font-size="8">${escapeHtml(seat.guest.split(' ')[0] ?? '')}</text>`;
      }
    }
  }
  svg += '</svg>';
  return svg;
}

main().catch((e) => fatal((e as Error).message));
