// The trailer's gameplay take: the hint, the swap, the reception, the morning
// after, and the Cypher behind it. Framed so the chart, Planner's notes and the
// reception controls are all in one shot.
//
//   node ../scripts/record.mjs take-trailer.mjs --name trailer-game
//
// Starts the game's own static server on a spare port, so it is one command.
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..', '..', '..');   // .agents/skills/game-trailer/examples/x -> repo
const PORT = 8093;
const server = spawn(process.execPath, [path.join(repo, 'scripts', 'serve.js')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await delay(500);
process.on('exit', () => server.kill());

const FPS = 24;
const sec = (s) => Math.round(s * FPS);

export default {
  url: `http://localhost:${PORT}/`,
  readyJs: "document.querySelectorAll('g.seat[data-seat-id]').length === 8",
  settleMs: 160,
  // A player's first visit opens the invitation; dismiss it the way a player would.
  // Then frame the shot: trim the masthead, keep the chart, the notes and the controls.
  setup: [
    { do: 'click', sel: '#help-close' },
    { do: 'scroll', y: 160 },
  ],
  css: '* { caret-color: transparent !important; } ::-webkit-scrollbar { display: none; }',
  steps: [
    // 1. The chart, at rest. Let the viewer find the red notes and the ribbons.
    { do: 'wait', frames: sec(2.2) },

    // 2. The hint. The question is asked; the card answers with the true swap.
    { do: 'click', sel: '#hint-btn' },
    { do: 'wait', frames: sec(3.0) },

    // 3. Apply it like a player: click Cleo's name in the card (selects her),
    //    then Eve's token, which is "move the selection into this seat".
    { do: 'click', sel: '#hint-card .hint-guest:first-of-type' },
    { do: 'wait', frames: sec(0.7) },
    { do: 'click', sel: '.guest-token[data-guest-id="g5"] .token-hit' },
    // The swap lands, the hint retires, the notes settle.
    { do: 'wait', frames: sec(2.6) },

    // 4. Begin the reception. The cascade plays on its own 1300 ms clock.
    { do: 'click', sel: '#start-reception' },
    { do: 'waitUntil', js: "!!document.querySelector('#beat .beat-card')", maxFrames: sec(4) },
    { do: 'wait', frames: sec(5.2) },

    // 5. The morning after.
    { do: 'click', sel: '#skip-btn' },
    { do: 'waitUntil', js: "!document.getElementById('results').hidden", maxFrames: sec(4) },
    { do: 'wait', frames: sec(3.0) },

    // 6. The proof: the Cypher the hint relied on. Ask for the hint once more so
    //    the drawer holds a fresh query for THIS seating, then bring it into view
    //    by selector: the page is a different height now, so a pixel offset would miss.
    { do: 'scroll', y: 160 },
    { do: 'click', sel: '#back-btn' },
    { do: 'wait', frames: sec(1.0) },
    { do: 'click', sel: '#hint-btn' },
    { do: 'wait', frames: sec(1.6) },
    // Push in on the whole entry: the drawer's type is 12 px on screen, which no
    // viewer can read. The zoom centres its target AFTER scaling (zoom re-lays
    // the page out), so there is no separate scroll step to get out of date.
    { do: 'zoom', scale: 1.75, sel: '#hint-query' },
    { do: 'wait', frames: sec(4.6) },
  ],
};
