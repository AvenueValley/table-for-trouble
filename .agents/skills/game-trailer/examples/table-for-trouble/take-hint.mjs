// A take: real gameplay, recorded frame by frame. Run with:
//   node ../scripts/record.mjs this-file.mjs
// It starts the game's own static server on a spare port, so it is one command.
//
// This is the worked example for the skill: a swap, the hint, then the reception.
// Steps marked `wait`/`drag` record frames; the others act between frames.
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..', '..', '..');   // .agents/skills/game-trailer/examples/x -> repo
const PORT = 8095;
const server = spawn(process.execPath, [path.join(repo, 'scripts', 'serve.js')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await delay(500);
process.on('exit', () => server.kill());

export default {
  url: `http://localhost:${PORT}/`,
  readyJs: 'document.querySelectorAll(\'g.seat[data-seat-id]\').length === 8',
  settleMs: 150,
  // A player's first visit opens the illustrated invitation. Dismiss it the way a
  // player would (remembering the dismissal), instead of hiding it by trickery.
  setup: [{ do: 'click', sel: '#help-close' }],
  css: '* { caret-color: transparent !important; }',
  steps: [
    // Hold on the starting chart.
    { do: 'wait', frames: 18 },

    // The hint: "Who should swap?" — Cleo and Eve.
    { do: 'click', sel: '#hint-btn' },
    { do: 'wait', frames: 30 },

    // Click Cleo's name in the card, which selects her...
    { do: 'click', sel: '#hint-card .hint-guest:first-of-type' },
    { do: 'wait', frames: 8 },
    // ...then click Eve's token: that is "move the selection into this seat" = the swap.
    { do: 'click', sel: '.guest-token[data-guest-id="g5"] .token-hit' },
    { do: 'wait', frames: 30 },

    // Begin the reception; it plays its beats on its own 1300 ms timer.
    { do: 'click', sel: '#start-reception' },
    { do: 'waitUntil', js: "!!document.querySelector('#beat .beat-card')", maxFrames: 90 },
    { do: 'wait', frames: 96 },

    // Skip to the morning after.
    { do: 'click', sel: '#skip-btn' },
    { do: 'waitUntil', js: "!document.getElementById('results').hidden", maxFrames: 60 },
    { do: 'wait', frames: 60 },
  ],
  // Reported in <name>-take.json for sanity checks.
  note: 'hint -> swap -> reception -> results',
};
