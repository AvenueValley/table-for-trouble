// Browser bootstrap + all UI interaction for the seating game.
//
// Design (LOG.md D13/D14): vanilla TS, SVG room built ONCE per level with
// stable nodes, patched on each render; Pointer Events for drag with a ghost
// OUTSIDE the rendered tree; a tap-to-seat path implemented first (usable and
// testable). The graph is the only state — everything renders from query results.

import { WasmEngine } from './db/backend.js';
import { levelById, LEVEL_IDS } from './levels.js';
import { generateWedding } from './gen.js';
import type { Wedding } from './schema.js';
import { GameController, type ViewSnapshot, type EphemeralState } from './ui/controller.js';
import { buildRoom, patchRoom, patchReception, nearestSeat, levelLabel, type RoomNodes } from './ui/render.js';
import { incidentCaption, WAVE_LABELS } from './ui/cascade.js';
import type { ReceptionView } from './ui/controller.js';
import {
  TITLE, SUBTITLE, HOW_TO_PLAY, ENGINE_LINE, LABELS, CONTROLS, STATUS,
  SCORE_LABEL, DRAMA_LABEL, RESULTS,
  RIBBON_ORDER, relationshipLabel, TRAIT_ORDER, traitName,
} from './ui/copy.js';

const LEVELS: { id: string; label: string; wedding: () => Wedding }[] = [
  { id: 'tutorial', label: 'The Intimate Wedding · 8', wedding: () => levelById('tutorial') },
  { id: 'mid', label: 'The Complicated Cousins · 16', wedding: () => generateWedding({ seed: 42, guestCount: 16, tableCount: 4, seatsPerTable: 4 }) },
  { id: 'showpiece', label: 'The Society Wedding · 40', wedding: () => generateWedding({ seed: 7, guestCount: 40, tableCount: 8, seatsPerTable: 5, edgeDensity: 1.6 }) },
];
void LEVEL_IDS;

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const status = $('status');
const board = $('board');
const lobbyEl = $('lobby');
const sparksEl = $('sparks');
const queriesEl = $('queries');
const scoreEl = $('total-score');
const lobbyCount = $('lobby-count');
const roomTitle = $('room-title');
const selectionHint = $('selection-hint');
const dragLayer = $('drag-layer');
const levelSelect = $<HTMLSelectElement>('level-select');
const raw = $<HTMLPreElement>('raw');
// Reception panel
const receptionEl = $('reception');
const startBtn = $<HTMLButtonElement>('start-reception');
const controlsEl = $('reception-controls');
const playPauseBtn = $<HTMLButtonElement>('play-pause');
const stepBtn = $<HTMLButtonElement>('step-btn');
const skipBtn = $<HTMLButtonElement>('skip-btn');
const whyBtn = $<HTMLButtonElement>('why-btn');
const backBtn = $<HTMLButtonElement>('back-btn');
const beatEl = $('beat');
const whyPanel = $('why-panel');
const resultsEl = $('results');
// Legends + static masthead text (from copy.ts)
const ribbonLegendRows = $('ribbon-legend-rows');
const traitLegendRows = $('trait-legend-rows');
const gameTitle = $('game-title');
const gameSubtitle = $('game-subtitle');
const lobbyHeading = $('lobby-heading');
const notesHeading = $('notes-heading');
const howToPlay = $('how-to-play');
const levelPickerLabel = $('level-picker-label');
const queriesSummary = $('queries-summary');
const queriesIntro = $('queries-intro');

let controller: GameController;
let nodes: RoomNodes | null = null;
let roomSignature = '';
const nameOf = new Map<string, string>();

// ---------------------------------------------------------------------------
// Render (patched, never full innerHTML of the board)
// ---------------------------------------------------------------------------
function render(view: ViewSnapshot, ui: EphemeralState): void {
  // Rebuild the room when its GEOMETRY changes (level load / reseed), not just
  // on level id: the first render happens before seeding completes, with an
  // empty room, so an id-only check would leave that empty room forever.
  const sig = `${view.level.id}:${view.room.tables.length}:${view.room.seats.length}`;
  if (!nodes || sig !== roomSignature) {
    nodes = buildRoom(board, view);
    roomSignature = sig;
  }
  nameOf.clear();
  for (const g of view.guests) nameOf.set(g.guest, g.name);

  patchRoom(nodes, view, ui);
  patchReception(nodes, view.reception.active);
  renderLobby(view, ui);
  renderScore(view);
  renderQueries(view);
  renderReception(view);
  roomTitle.textContent = levelLabel(view.level);
  selectionHint.textContent = ui.selectedGuest
    ? `Seating ${nameOf.get(ui.selectedGuest) ?? ui.selectedGuest}. Choose an open seat.`
    : '';
  status.textContent = view.error
    ? `${STATUS.genericError} (${view.error})`
    : `The venue is ready · ${levelLabel(view.level)} · ${view.seated.length}/${view.guests.length} seated`;
  status.dataset.state = view.error ? 'error' : 'ready';
  status.classList.toggle('busy', view.busy);
  raw.textContent = JSON.stringify(view.room.tables, null, 2);
}

function renderLobby(view: ViewSnapshot, ui: EphemeralState): void {
  // Lobby chips are small; full rebuild is acceptable here because pointer
  // capture is taken on document (a stable ancestor), not on a chip node.
  lobbyEl.textContent = '';
  lobbyCount.textContent = String(view.lobby.length);
  for (const g of view.lobby) {
    const chip = document.createElement('button');
    chip.className = `lobby-chip side-${g.side}`;
    chip.dataset.guestId = g.guest;
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(ui.selectedGuest === g.guest));
    if (ui.selectedGuest === g.guest) chip.classList.add('selected');
    const avatar = document.createElement('span');
    avatar.className = 'chip-avatar';
    avatar.textContent = initials(g.name);
    const name = document.createElement('span');
    name.textContent = g.name;
    chip.append(avatar, name);
    if (g.traits.length) {
      const tr = document.createElement('span');
      tr.className = 'chip-traits';
      tr.textContent = g.traits.map(traitName).join(', ');
      chip.appendChild(tr);
    }
    chip.setAttribute('aria-label', `${g.name}${g.traits.length ? ' · ' + g.traits.map(traitName).join(', ') : ''}`);
    lobbyEl.appendChild(chip);
  }
}

function renderScore(view: ViewSnapshot): void {
  const t = view.score.total;
  scoreEl.textContent = `${SCORE_LABEL} ${t >= 0 ? '+' : ''}${t}`;
  scoreEl.className = `score-badge ${t < 0 ? 'neg' : t > 0 ? 'pos' : ''}`;
  sparksEl.textContent = '';
  if (view.sparks.length === 0) {
    const e = document.createElement('div');
    e.className = 'empty';
    e.textContent = STATUS.noNotes;
    sparksEl.appendChild(e);
  }
  for (const s of view.sparks) {
    const div = document.createElement('div');
    div.className = `spark ${s.weight < 0 ? 'neg' : s.weight > 0 ? 'pos' : 'neutral'}`;
    div.textContent = `${s.caption}${s.weight !== 0 ? ` (${s.weight > 0 ? '+' : ''}${s.weight})` : ''}`;
    sparksEl.appendChild(div);
  }
  const total = document.createElement('div');
  total.className = 'score-line';
  const lbl = document.createElement('span');
  lbl.textContent = 'Total from adjacency';
  const val = document.createElement('strong');
  val.textContent = `${t >= 0 ? '+' : ''}${t}`;
  total.append(lbl, val);
  sparksEl.appendChild(total);
}

function renderQueries(view: ViewSnapshot): void {
  // Static across a level; build once.
  if (queriesEl.childElementCount > 0) return;
  for (const q of view.ruleQueries) {
    const d = document.createElement('details');
    const sum = document.createElement('summary');
    sum.textContent = `${q.label} — weight ${q.weight}`;
    const pre = document.createElement('pre');
    pre.textContent = q.statement;
    d.append(sum, pre);
    queriesEl.appendChild(d);
  }
}

// ---------------------------------------------------------------------------
// Static copy + legends (built once at boot; all player-facing text in copy.ts)
// ---------------------------------------------------------------------------
function applyStaticCopy(): void {
  gameTitle.textContent = TITLE;
  gameSubtitle.textContent = SUBTITLE;
  howToPlay.textContent = HOW_TO_PLAY;
  levelPickerLabel.textContent = LABELS.chooseWedding;
  notesHeading.textContent = LABELS.notesHeading;
  queriesSummary.textContent = LABELS.behindChart;
  queriesIntro.textContent = `${LABELS.behindChartIntro} ${ENGINE_LINE}`;
  // Lobby heading keeps its count pill; set only the text node.
  lobbyHeading.firstChild!.textContent = `${LABELS.lobbyHeading} `;
  ribbonLegendRows.parentElement!.querySelector('h3')!.textContent = LABELS.ribbonKey;
  traitLegendRows.parentElement!.querySelector('h3')!.textContent = LABELS.traitLegend;
  // Control labels.
  startBtn.textContent = CONTROLS.start;
  stepBtn.textContent = CONTROLS.next;
  skipBtn.textContent = CONTROLS.skip;
  whyBtn.textContent = CONTROLS.why;
  backBtn.textContent = CONTROLS.back;
  buildLegends();
}

/** Ribbon key = visible SVG samples repeating each relationship's encoding. */
function buildLegends(): void {
  ribbonLegendRows.textContent = '';
  for (const kind of RIBBON_ORDER) {
    const row = document.createElement('div');
    row.className = 'legend-row';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 34 10');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', '1'); line.setAttribute('y1', '5');
    line.setAttribute('x2', '33'); line.setAttribute('y2', '5');
    line.setAttribute('class', `string string-${kind.toLowerCase()}`);
    line.setAttribute('style', 'opacity:1');
    svg.appendChild(line);
    const lk = document.createElement('span');
    lk.className = 'lk';
    lk.textContent = relationshipLabel(kind);
    row.append(svg, lk);
    ribbonLegendRows.appendChild(row);
  }
  traitLegendRows.textContent = '';
  for (const trait of TRAIT_ORDER) {
    const row = document.createElement('div');
    row.className = 'trait-legend-row';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 12 12');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#seal-${trait === 'peacemaker' ? 'dove' : trait === 'gossip' ? 'grapevine' : 'tempest'}`);
    use.setAttribute('width', '12'); use.setAttribute('height', '12');
    svg.appendChild(use);
    const name = document.createElement('span');
    name.textContent = traitName(trait);
    // Mechanic text hidden until traits are wired into the waves (honesty gate).
    const tm = document.createElement('span');
    tm.className = 'tm';
    tm.textContent = ''; // populated only once TRAITS[trait].mechanic is implemented
    row.append(svg, name, tm);
    traitLegendRows.appendChild(row);
  }
}

// ---------------------------------------------------------------------------
// Reception render (patched panels; the SVG room is never rebuilt)
// ---------------------------------------------------------------------------
function renderReception(view: ViewSnapshot): void {
  const r: ReceptionView = view.reception;
  const inReception = r.phase === 'reception';
  const inResults = r.phase === 'results';

  // Start button only in seating; controls only in reception/results.
  startBtn.hidden = r.phase !== 'seating';
  startBtn.disabled = view.busy;
  controlsEl.hidden = r.phase === 'seating';
  stepBtn.disabled = !inReception;
  skipBtn.disabled = !inReception;
  whyBtn.disabled = !inReception;
  playPauseBtn.textContent = r.playing ? CONTROLS.pause : CONTROLS.play;
  playPauseBtn.disabled = !inReception;
  backBtn.hidden = r.phase === 'seating';

  // Seating is frozen during the reception/results (pointer + keyboard).
  lobbyEl.classList.toggle('frozen', r.phase !== 'seating');
  board.classList.toggle('frozen', r.phase !== 'seating');

  // Beat caption (one incident at a time). Mechanical facts stay on their own
  // line so "Seating score" and "Reception drama" never get conflated.
  beatEl.textContent = '';
  const prevIncidentId = beatEl.dataset.incidentId ?? '';
  const currentId = r.active?.id ?? '';
  beatEl.dataset.incidentId = currentId;
  if (r.active) {
    const card = document.createElement('div');
    card.className = 'beat-card';
    if (currentId !== prevIncidentId) card.classList.add('is-new'); // reduced-motion gated
    const label = document.createElement('div');
    label.className = 'wave-label';
    label.textContent = WAVE_LABELS[r.active.wave] ?? `Wave ${r.active.wave}`;
    const caption = document.createElement('p');
    caption.className = 'beat-caption';
    caption.textContent = incidentCaption(r.active, nameOf);
    const count = document.createElement('div');
    count.className = 'beat-count';
    count.textContent = `+${r.active.severity} ${DRAMA_LABEL.toLowerCase()} · Incident ${r.cursor + 1} of ${r.timeline.length} · ${r.active.tbl}`;
    card.append(label, caption, count);
    beatEl.appendChild(card);
  } else if (inReception) {
    beatEl.appendChild(hintP(STATUS.receptionUnderway));
  } else if (r.phase === 'seating') {
    beatEl.appendChild(hintP(STATUS.idleReception));
  } else {
    beatEl.appendChild(hintP(STATUS.afterReplay));
  }

  // "The paper trail" causal chain.
  if (r.why) {
    whyPanel.hidden = false;
    whyPanel.textContent = '';
    const title = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = LABELS.paperTrail;
    title.append(strong, document.createTextNode(' — the causal chain, read from the graph:'));
    const chain = document.createElement('div');
    chain.className = 'why-chain';
    r.why.chain.forEach((id, idx) => {
      if (idx > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'why-arrow';
        arrow.textContent = '→';
        chain.appendChild(arrow);
      }
      const node = document.createElement('span');
      node.className = 'why-node';
      node.textContent = id;
      chain.appendChild(node);
    });
    whyPanel.append(title, chain);
  } else {
    whyPanel.hidden = true;
    whyPanel.textContent = '';
  }

  // Results: "The Place Card Post" newspaper.
  if (inResults) {
    resultsEl.hidden = false;
    resultsEl.textContent = '';
    const masthead = document.createElement('div');
    masthead.className = 'masthead';
    const paper = document.createElement('p');
    paper.className = 'paper';
    paper.textContent = RESULTS.masthead;
    const edition = document.createElement('div');
    edition.className = 'edition';
    edition.textContent = RESULTS.edition;
    const deck = document.createElement('div');
    deck.className = 'deck';
    deck.textContent = RESULTS.deck;
    masthead.append(paper, edition, deck);
    const grid = document.createElement('div');
    grid.className = 'result-grid';
    const waves = new Map<number, number>();
    for (const i of r.timeline) waves.set(i.wave, (waves.get(i.wave) ?? 0) + 1);
    const stats: { label: string; value: string }[] = [
      { label: RESULTS.incidents, value: String(r.timeline.length) },
      { label: RESULTS.drama, value: String(r.dramaTotal) },
      { label: `${WAVE_LABELS[0]} · ${waves.get(0) ?? 0}`, value: String(waves.get(0) ?? 0) },
      { label: `${WAVE_LABELS[1]} · ${waves.get(1) ?? 0}`, value: String(waves.get(1) ?? 0) },
      { label: `${WAVE_LABELS[2]} · ${waves.get(2) ?? 0}`, value: String(waves.get(2) ?? 0) },
      { label: RESULTS.seatingScore, value: `${view.score.total >= 0 ? '+' : ''}${view.score.total}` },
    ];
    for (const s of stats) {
      const wrap = document.createElement('div');
      wrap.className = 'stat';
      const strong = document.createElement('strong');
      strong.textContent = s.value;
      const lbl = document.createElement('span');
      lbl.textContent = s.label;
      wrap.append(strong, lbl);
      grid.appendChild(wrap);
    }
    const help = document.createElement('div');
    help.className = 'help';
    help.textContent = RESULTS.help;
    resultsEl.append(masthead, grid, help);
  } else {
    resultsEl.hidden = true;
    resultsEl.textContent = '';
  }
  receptionEl.classList.toggle('active', r.phase !== 'seating');
}

function hintP(text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'beat-hint';
  p.textContent = text;
  return p;
}

function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
}

// ---------------------------------------------------------------------------
// Interaction: tap-to-seat (primary) + Pointer Events drag (polish)
// ---------------------------------------------------------------------------
interface DragState {
  guest: string;
  pointerId: number;
  startX: number;
  startY: number;
  active: boolean;
  ghost: HTMLElement | null;
}
let drag: DragState | null = null;
const DRAG_THRESHOLD = 5;

function guestFromEvent(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const chip = target.closest<HTMLElement>('[data-guest-id]');
  return chip?.dataset.guestId ?? null;
}
function seatFromEvent(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const seat = target.closest<SVGGElement>('[data-seat-id]');
  return seat?.getAttribute('data-seat-id') ?? null;
}

function startDrag(guest: string, e: PointerEvent): void {
  if (drag) return;
  drag = { guest, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, active: false, ghost: null };
  // NOTE: do NOT capture the pointer here. Capturing on body retargets the
  // subsequent click to body, which would break plain tap-to-seat. Capture
  // only once the drag actually activates (past the movement threshold).
}

function activateDrag(): void {
  if (!drag || drag.active) return;
  drag.active = true;
  // Capture on body (a stable Element) so re-renders can't lose the pointer.
  try { document.body.setPointerCapture(drag.pointerId); } catch { /* ignore */ }
  const g = document.createElement('div');
  g.className = 'drag-ghost';
  g.textContent = nameOf.get(drag.guest) ?? drag.guest;
  dragLayer.appendChild(g);
  drag.ghost = g;
  controller.selectGuest(drag.guest);
}

function moveGhost(x: number, y: number): void {
  if (drag?.ghost) {
    drag.ghost.style.left = `${x}px`;
    drag.ghost.style.top = `${y}px`;
  }
}

function endDrag(commit: boolean, x: number, y: number): void {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.ghost) d.ghost.remove();
  try { document.body.releasePointerCapture(d.pointerId); } catch { /* ignore */ }
  if (d.active) {
    const seat = nodes ? nearestSeat(nodes.svg, x, y) : null;
    controller.hoverSeat(null);
    if (commit && seat) controller.moveGuest(d.guest, seat);
    // A completed drag must not also fire a click -> suppress the next click.
    suppressClick = true;
  }
}

let suppressClick = false;

/** Seating is frozen once the reception starts (Sol + Kimi: disable
 * conflicting actions during a write/playback). */
function seatingLocked(): boolean {
  return controller !== undefined && controller.getView().reception.phase !== 'seating';
}

// Event delegation on stable containers.
lobbyEl.addEventListener('pointerdown', (e) => {
  if (seatingLocked()) return;
  const g = guestFromEvent(e.target);
  if (g && e.button === 0) startDrag(g, e);
});
board.addEventListener('pointerdown', (e) => {
  if (seatingLocked()) return;
  const g = guestFromEvent(e.target);
  if (g && e.button === 0) startDrag(g, e);
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > DRAG_THRESHOLD) {
    activateDrag();
  }
  if (drag.active) {
    moveGhost(e.clientX, e.clientY);
    const seat = nodes ? nearestSeat(nodes.svg, e.clientX, e.clientY) : null;
    controller.hoverSeat(seat);
  }
});
document.addEventListener('pointerup', (e) => {
  if (drag && e.pointerId === drag.pointerId) endDrag(true, e.clientX, e.clientY);
});
document.addEventListener('pointercancel', (e) => {
  if (drag && e.pointerId === drag.pointerId) endDrag(false, e.clientX, e.clientY);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (drag) endDrag(false, drag.startX, drag.startY);
    controller.selectGuest(null);
  }
});

// Tap/click-to-seat: click a guest to select, click a seat to move.
document.addEventListener('click', (e) => {
  if (suppressClick) { suppressClick = false; return; }
  if (drag?.active) return;
  if (seatingLocked()) return;
  const seat = seatFromEvent(e.target);
  const guest = guestFromEvent(e.target);
  const ui = controller.getUI();
  if (seat && ui.selectedGuest) {
    controller.moveGuest(ui.selectedGuest, seat);
    controller.selectGuest(null);
    return;
  }
  if (guest) {
    controller.selectGuest(ui.selectedGuest === guest ? null : guest);
    return;
  }
  if (seat) {
    // Occupied seat with no selection -> offer to unseat that guest.
    const view = controller.getView();
    const occupant = view.seated.find((s) => s.seat === seat);
    if (occupant) controller.selectGuest(occupant.guest);
  }
});

// Keyboard: Enter/Space on a focused seat or guest token.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const target = e.target as Element | null;
  if (!target) return;
  const seat = seatFromEvent(target);
  const guest = guestFromEvent(target);
  const ui = controller.getUI();
  if (seat && ui.selectedGuest) { e.preventDefault(); controller.moveGuest(ui.selectedGuest, seat); controller.selectGuest(null); }
  else if (guest) { e.preventDefault(); controller.selectGuest(ui.selectedGuest === guest ? null : guest); }
});

// Right-click / contextmenu on a seated guest -> return to lobby.
board.addEventListener('contextmenu', (e) => {
  if (seatingLocked()) return;
  const guest = guestFromEvent(e.target);
  if (!guest) return;
  e.preventDefault();
  controller.unseat(guest);
});

// ---------------------------------------------------------------------------
// Level picker
// ---------------------------------------------------------------------------
for (const l of LEVELS) {
  const opt = document.createElement('option');
  opt.value = l.id;
  opt.textContent = l.label;
  levelSelect.appendChild(opt);
}
levelSelect.addEventListener('change', async () => {
  const l = LEVELS.find((x) => x.id === levelSelect.value);
  if (!l) return;
  controller.selectGuest(null);
  queriesEl.textContent = ''; // rebuild drawer for the level
  await controller.load(l.wedding());
});

// ---------------------------------------------------------------------------
// Reception controls
// ---------------------------------------------------------------------------
startBtn.addEventListener('click', () => { void controller.startReception(); });
playPauseBtn.addEventListener('click', () => {
  const r = controller.getView().reception;
  if (r.playing) controller.pause();
  else controller.play();
});
stepBtn.addEventListener('click', () => controller.step());
skipBtn.addEventListener('click', () => controller.skipToResults());
whyBtn.addEventListener('click', () => { void controller.showWhy(); });
backBtn.addEventListener('click', () => { void controller.backToSeating(); });
// Clicking the why-panel dismisses it.
whyPanel.addEventListener('click', () => controller.clearWhy());

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  applyStaticCopy();
  // Default goal mode (calm); the "Let It Burn" toggle will set
  // data-goal="let-it-burn" (VISUAL_IDENTITY.md mode shift).
  document.documentElement.dataset.goal = 'happily-ever-after';
  const wedding = LEVELS[0]!.wedding();
  // Seeding is owned by GameController.load() (single source). The worker is
  // opened empty; passing seed here too would double-seed the graph.
  const engine = new WasmEngine({
    workerUrl: new URL('./app/db/worker.js', document.baseURI),
  });
  try {
    await engine.ready;
  } catch (e) {
    status.textContent = `${STATUS.engineError} (${(e as Error).message})`;
    status.dataset.state = 'error';
    return;
  }
  controller = new GameController(engine, wedding, render);
  await controller.load(wedding);
}

main().catch((e) => {
  status.textContent = `${STATUS.genericError} (${(e as Error).message})`;
  status.dataset.state = 'error';
});
