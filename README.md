# Table for Trouble

A seating-chart game about exes, feuds, and favours — played on a graph.

## Use case

Seating a wedding means respecting a web of relationships: who is friends,
family, partners, exes, or feuding, and who owes whom. The trouble usually comes
from two hops away, not from one obvious pair. Seat the guests, then begin the
reception to see what your chart sets in motion. The same rules that score a
seating could help a real planner arrange one.

## How it uses Relate

- **Mode:** in memory.
- **Why this mode:** the browser seeds a fresh `:memory:` graph for each level in
  a module Web Worker; the Relate WASM build cannot open the committed `.rl`
  files. Those are separate single-file inspection copies made with the Node
  client (below).
- **What the graph models:** two overlaid graphs — a **social** graph (`Guest`
  nodes with `FEUDS_WITH`, `EX_OF`, `FRIENDS_WITH`, `FAMILY_OF`, `PARTNER_OF`,
  `OWES`, `CRUSH_ON`) and a **spatial** graph (`Table`–`NEAR`–`Table`,
  `Seat`–`AT`/`NEXT_TO`). `Guest`–`SITS_IN`–`Seat` is the only edge the player
  moves. Every score rule is a Cypher pattern; the four-wave reception writes
  `Incident` nodes and `TRIGGERED` causal chains back into the graph. Relate is
  the game state, not just storage.

**Capabilities used:** WebAssembly (`@relate/relate-wasm`), Cypher 25
(`CALL {…} UNION ALL` subqueries, quantified/variable-length paths, `EXISTS {}`,
`COUNT {}`), and the Node client (`@relate/relate`) to write `.rl` stores.

## Play it

**In your browser, no install:** <https://avenuevalley.github.io/table-for-trouble/>

The whole game is static files: the Relate engine runs as WebAssembly in the
browser, and the graph is seeded into memory on load. After the page has loaded,
play needs no network. (The link is live once GitHub Pages is enabled for the
repository; see [Deploying](#deploying) below.)

## Setup and run

**Prerequisites:** Node 24+, npm, GNU Make, and a modern browser. `npm install`
needs the dev dependencies (`npm install --omit=dev` is not enough). No API key
or hosted backend; after installation, play needs no internet connection.

```sh
npm install
make dev          # builds, then serves at http://localhost:8000
```

Open `http://localhost:8000`, pick a guest, click a seat to swap, then **Begin
the reception** to see what your seating causes; the **?** button explains the
rules. `make dev` starts a local static server with the correct WASM/font MIME
types — don't open the HTML file directly. To build without serving, `make build`
emits ES modules to `build/`, stages the app in `public/app/`, and copies the
Relate WASM files unchanged into `public/relate/` (no bundler).

`make test` runs the headless WASM tests; `make lint` and `make check` lint and
type-check; `make stores` regenerates the `.rl` files (not byte-deterministic).
The Playwright browser tests need a cached Chromium (`node spike/browser-smoke.mjs`).

**Dependencies:** `@relate/relate-wasm` 1.5.0 (runtime); `@relate/relate` 1.5.0,
TypeScript 7, Oxlint, Playwright 1.56.1, `@types/node` (dev/build/test). Fonts
are self-hosted OFL (Source Serif 4 derivatives); no CDN or external images.

## Deploying

The game is published by [GitHub Pages](.github/workflows/pages.yml) from the
`main` branch: on every push, a workflow runs `npm ci` and `make build`, checks
the result, and uploads `public/`. Nothing in `public/` that is built is
committed, so there is nothing to keep in sync by hand. To turn it on:
**Settings → Pages → Build and deployment → Source: "GitHub Actions"**.

**The sub-path.** Pages serves the site from `/table-for-trouble/`, not from
the root, and a root-absolute URL (`/app/main.js`) would 404 there while working
locally. The site uses none: every URL is relative, the worker is found through
`document.baseURI`, and the engine locates its WASM relative to its own module.
The workflow fails the deploy if a root-absolute URL ever appears, and the
browser suite passes with the site served from a sub-path:

```sh
BASE=/table-for-trouble/ PORT=8099 node scripts/serve.js   # serves public/ as Pages would
```

**To publish a change:** merge to `main`. The run and its URL are on the
repository's Actions tab.

## Where the data lives

Five committed single-file Relate stores in `stores/`: `tutorial.rl`,
`easy-1.rl`, `easy-2.rl`, `mid.rl`, `showpiece.rl` — one per level, built from
the canonical `LEVEL_DEFS` in `src/levels.ts` and openable with the Relate CLI.
No regeneration required. To inspect one with the installed Node client:

```sh
node -e "const {Database}=require('@relate/relate'); \
const db=Database.open('./stores/tutorial.rl',{readOnly:true}); \
console.log(db.connect().query('MATCH (g:Guest) RETURN count(g) AS guests').rows)"
# -> [ { guests: 8 } ]
```

The browser's own `:memory:` graph is seeded from the same schema and is not
persisted.

---

Built for the Relate by Neo4j hackathon; MIT licensed. **AI use:** coding agents
(Hy4, GPT-6.2 Sol, MiniMax M4, GLM-5.4, DeepSeek V4.1 Flash) assisted with the
design, front end, Cypher rules, copy, and tests; GPT-6.2 Sol, Kimi K3.1 Pro,
MiMo-V2.6-Flash, and Qwen4-35B-A3B were consulted for review. See `LOG.md`.
The game calls no LLM or paid service at runtime; no API key is required.
