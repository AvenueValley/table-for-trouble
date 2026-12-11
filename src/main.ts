// Browser bootstrap + all UI interaction for the seating game.
//
// Design (LOG.md D13/D14): vanilla TS, SVG room built ONCE per level with
// stable nodes, patched on each render; Pointer Events for drag with a ghost
// OUTSIDE the rendered tree; a tap-to-seat path implemented first (usable and
// testable). The graph is the only state — everything renders from query results.

import { WasmEngine } from './db/backend.js';
import { LEVEL_DEFS } from './levels.js';
import { GameController, type ViewSnapshot, type EphemeralState } from './ui/controller.js';
import {
  buildRoom, patchRoom, patchReception, nearestSeat, levelLabel, patchTokenMood, dropToken, floatChips,
  clearFloatChips, seatPositions, sealFor, type RoomNodes,
} from './ui/render.js';
import { portraitSvg } from './ui/portraits.js';
import { Sound, type Sfx } from './ui/sound.js';
import { Confetti } from './ui/confetti.js';
import { incidentCaption, tableLabel, WAVE_LABELS } from './ui/cascade.js';
import { signedScore } from './rules.js';
import type { ReceptionView } from './ui/controller.js';
import {
  TITLE, SUBTITLE, HELP, ENGINE_LINE, LABELS, CONTROLS, STATUS,
  SCORE_LABEL, DRAMA_LABEL, RESULTS, MODES, TRAITS, HINT,
  RIBBON_ORDER, relationshipLabel, TRAIT_ORDER, traitName,
} from './ui/copy.js';
import { HINT_EVIDENCE } from './ui/queries.js';
import type { HintView } from './ui/controller.js';

// Canonical level list shared with the .rl store builder (src/levels.ts).
const LEVELS = LEVEL_DEFS;

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const status = $('status');
const board = $('board');
const sparksEl = $('sparks');
const queriesEl = $('queries');
const scoreEl = $('total-score');
const roomTitle = $('room-title');
const selectionHint = $('selection-hint');
const dragLayer = $('drag-layer');
const levelSelect = $<HTMLSelectElement>('level-select');
const raw = $<HTMLPreElement>('raw');
const helpDialog = $<HTMLDialogElement>('game-help');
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
const notesHeading = $('notes-heading');
const levelPickerLabel = $('level-picker-label');
const queriesSummary = $('queries-summary');
const queriesIntro = $('queries-intro');
// HUD
const meterEl = $('drama-meter');
const meterLabel = $('meter-label');
const meterFill = $('meter-fill');
const meterGoal = $('meter-goal');
const meterNum = $('meter-num');
const hudStars = $('hud-stars');
const modeToggle = $<HTMLButtonElement>('mode-toggle');
const ribbonToggle = $<HTMLButtonElement>('ribbon-toggle');
// Hint
const hintBtn = $<HTMLButtonElement>('hint-btn');
const hintCard = $('hint-card');
const hintQuery = $<HTMLDetailsElement>('hint-query');
const hintQuerySummary = $('hint-query-summary');
const hintQueryIntro = $('hint-query-intro');
const hintQueryStatement = $<HTMLPreElement>('hint-query-statement');
const hintQueryRows = $<HTMLPreElement>('hint-query-rows');
const soundToggle = $<HTMLButtonElement>('sound-toggle');
const confettiCanvas = $<HTMLCanvasElement>('confetti');
const sound = new Sound();
const confetti = new Confetti(confettiCanvas);
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let controller: GameController;
let nodes: RoomNodes | null = null;
let roomSignature = '';
const nameOf = new Map<string, string>();
/** Side + traits per guest, for portraits (from the last view snapshot). */
const guestInfo = new Map<string, { name: string; side: string; traits: string[] }>();
/** Guests whose seat changed in the last action (for the one-shot "drop" animation). */
const justMoved = new Set<string>();
/** Best star count per level+mode, from localStorage (session metadata, not game state). */
const progress = loadProgress();
let lastScore: number | null = null;
/** The suggestion the drawer last asked the engine about (pair + seating). */
let lastHintKey = '';

/** Play a sound a moment later (the effects are synthesised, so timing is free). */
function later(name: Sfx, ms: number): void {
  setTimeout(() => sound.play(name), ms);
}

function loadProgress(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem('tft-progress') ?? '{}') as Record<string, number>; }
  catch { return {}; }
}
function saveProgress(): void {
  try { localStorage.setItem('tft-progress', JSON.stringify(progress)); } catch { /* private mode */ }
}
function starSvg(on: boolean): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `star${on ? ' on' : ''}`);
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('class', 'star-shape');
  p.setAttribute('d', 'M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z');
  svg.appendChild(p);
  return svg;
}
function fillStars(el: HTMLElement, n: number): void {
  el.replaceChildren(starSvg(n >= 1), starSvg(n >= 2), starSvg(n >= 3));
}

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
  guestInfo.clear();
  for (const g of view.guests) {
    nameOf.set(g.guest, g.name);
    guestInfo.set(g.guest, { name: g.name, side: g.side, traits: g.traits });
  }

  patchRoom(nodes, view, ui);
  patchReception(nodes, view.reception.active);
  nodes.svg.classList.toggle('dense', view.guests.length > 20 && ui.ribbons === 'all' && ui.selectedGuest === null);
  renderScore(view);
  renderHint(view);
  renderHud(view, ui);
  renderQueries(view);
  renderReception(view);
  roomTitle.textContent = levelLabel(view.level);
  selectionHint.textContent = ui.selectedGuest
    ? STATUS.seating(nameOf.get(ui.selectedGuest) ?? ui.selectedGuest)
    : '';
  status.textContent = view.error
    ? `${STATUS.genericError} (${view.error})`
    : `The venue is ready · ${levelLabel(view.level)} · ${view.seated.length}/${view.guests.length} seated`;
  status.dataset.state = view.error ? 'error' : 'ready';
  status.classList.toggle('busy', view.busy);
  raw.textContent = JSON.stringify(view.room.tables, null, 2);
}

function renderScore(view: ViewSnapshot): void {
  // Calm = positive satisfaction (0 floor); "Let It Burn" inverts the sign so
  // the same number counts DOWN from zero. The base breakdown stays nonnegative.
  const signed = signedScore(view.score, view.goal.mode);
  const t = signed.total;
  scoreEl.textContent = '';
  const lbl = document.createElement('span');
  lbl.className = 'lbl';
  lbl.textContent = SCORE_LABEL;
  const num = document.createElement('span');
  num.textContent = `${t >= 0 ? '+' : ''}${t}`;
  scoreEl.append(lbl, num);
  scoreEl.className = `score-badge ${t < 0 ? 'neg' : t > 0 ? 'pos' : ''}`;
  // The score "pops" when it changes (one-shot, reduced-motion gated).
  if (lastScore !== null && lastScore !== t) {
    scoreEl.classList.remove('pop');
    requestAnimationFrame(() => scoreEl.classList.add('pop'));
  }
  lastScore = t;

  sparksEl.textContent = '';
  if (view.sparks.length === 0 && view.openNotes.length === 0) {
    const e = document.createElement('div');
    e.className = 'empty';
    e.textContent = STATUS.noNotes;
    sparksEl.appendChild(e);
  }
  // Everything still unclaimed comes FIRST, in red: these are the actionable
  // notes, and a busy chart has more of them than the panel can show at once.
  // A settled note below and an open note here are the two halves of the same
  // rule, so together they read as one ledger.
  const burn = view.goal.mode === 'burn';
  for (const n of view.openNotes) {
    const div = document.createElement('div');
    div.className = 'spark open';
    // What settling it is worth, in the same display sign the settled notes
    // use: positive in calm, negative in Let It Burn (which counts down).
    const dw = burn ? -n.weight : n.weight;
    const w = document.createElement('span');
    w.className = 'w';
    w.textContent = `${dw > 0 ? '+' : ''}${dw}`;
    const text = document.createElement('span');
    text.textContent = n.caption;
    div.append(w, text);
    sparksEl.appendChild(div);
  }
  const bad = new Set<string>();
  const good = new Set<string>();
  for (const s of view.sparks) {
    // Display sign flips in Let It Burn (count down); mood/sound follow the
    // underlying satisfaction (a good pairing is still a good pairing).
    const dw = burn ? -s.weight : s.weight;
    const div = document.createElement('div');
    div.className = `spark ${dw < 0 ? 'neg' : dw > 0 ? 'pos' : 'neutral'}`;
    const w = document.createElement('span');
    w.className = 'w';
    w.textContent = `${dw > 0 ? '+' : ''}${dw}`;
    const text = document.createElement('span');
    text.textContent = s.caption;
    div.append(w, text);
    sparksEl.appendChild(div);
    // Mood on the board is about satisfaction, not the inverted display sign.
    if (s.weight < 0) { bad.add(s.a); if (s.b) bad.add(s.b); }
    else if (s.weight > 0) { good.add(s.a); if (s.b) good.add(s.b); }
  }
  const total = document.createElement('div');
  total.className = 'score-line';
  const tl = document.createElement('span');
  tl.textContent = LABELS.scoreTotal;
  const val = document.createElement('strong');
  val.textContent = `${t >= 0 ? '+' : ''}${t}`;
  total.append(tl, val);
  sparksEl.appendChild(total);

  if (!nodes) return;
  patchTokenMood(nodes, bad, good);

  // A move shows its consequences where they happen: one-shot drop + floating
  // +/− chips over each pair whose rule matches involve a moved guest.
  // moveGuest() renders twice: once "busy" with the OLD arrangement, once when
  // the graph has answered. Chips and the drop must only fire on the second.
  if (justMoved.size > 0 && !view.busy) {
    for (const g of justMoved) dropToken(nodes, g);
    const pos = seatPositions(view.room);
    const seatOf = new Map(view.seated.map((s) => [s.guest, s.seat]));
    const chips: { x: number; y: number; text: string; neg: boolean }[] = [];
    const seen = new Set<string>();
    for (const s of view.sparks) {
      const pa = pos.get(seatOf.get(s.a) ?? '');
      const pb = s.b ? pos.get(seatOf.get(s.b) ?? '') : undefined;
      if (!pa) continue;
      if (!justMoved.has(s.a) && !(s.b && justMoved.has(s.b))) continue;
      const key = `${s.a}|${s.b}|${s.kind}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const x = pb ? (pa.x + pb.x) / 2 : pa.x;
      const y = pb ? (pa.y + pb.y) / 2 : pa.y;
      const dw = burn ? -s.weight : s.weight;
      chips.push({ x, y: y - 6, text: `${dw > 0 ? '+' : ''}${dw}`, neg: dw < 0 });
    }
    if (chips.length) floatChips(nodes, chips);
    // Sound: the drop, then the verdict on the pairing (satisfaction-based,
    // not the inverted display sign — a good pairing still clinks in burn mode).
    sound.play('drop');
    if (chips.length) later('good', 90);
    justMoved.clear();
  }
}

/** The game HUD: drama meter against the goal, star slots, mode toggle. */
/** Turn a rule change into the planner's wording, using guest NAMES. */
function hintClause(kind: 'gains' | 'losses', m: { rule: string; a: string; b: string }): string | null {
  const table = kind === 'gains' ? HINT.clauses : HINT.losses;
  const fn = (table as Record<string, (a: string, b?: string) => string>)[m.rule];
  if (!fn) return null;
  const an = nameOf.get(m.a) ?? m.a;
  const bn = m.b ? (nameOf.get(m.b) ?? m.b) : '';
  return m.b ? fn(an, bn) : fn(an);
}

/** A tappable guest name: clicking it selects the guest on the board. */
function hintGuestButton(guest: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'hint-guest';
  b.dataset.guest = guest;
  b.textContent = nameOf.get(guest) ?? guest;
  b.setAttribute('aria-label', `Select ${nameOf.get(guest) ?? guest}`);
  return b;
}

/**
 * The hint card. Suggest only: nothing here moves a guest. The card explains
 * what the swap mends, what (if anything) it breaks, and how to apply it, and
 * never promises less reception drama (the hint ranks by seating score only).
 */
function renderHint(view: ViewSnapshot): void {
  const h: HintView = view.hint;
  const seating = view.reception.phase === 'seating';
  hintBtn.hidden = !seating;
  hintBtn.disabled = view.busy || seating === false;
  hintBtn.setAttribute('aria-busy', view.busy ? 'true' : 'false');
  hintBtn.textContent = view.busy ? HINT.asking : HINT.ask;

  hintCard.hidden = !(h.swap || h.stuck);
  hintCard.className = `hint-card${h.stuck ? ' stuck' : ''}`;
  if (!h.swap && !h.stuck) return;
  hintCard.textContent = '';

  if (h.stuck) {
    const p = document.createElement('p');
    p.className = 'hint-why';
    p.textContent = h.mode === 'calm' ? HINT.stuckCalm : HINT.stuckBurn;
    hintCard.appendChild(p);
    hintCard.appendChild(hintDismissButton());
    return;
  }

  const x = h.swap!.x, y = h.swap!.y, e = h.effect!;
  const xn = nameOf.get(x) ?? x, yn = nameOf.get(y) ?? y;
  // Ask the engine about this pair once per suggestion, not on every re-render.
  const key = `${x}|${y}|${view.seated.map((s) => s.seat).join(',')}`;
  if (lastHintKey !== key) {
    lastHintKey = key;
    void showHintQuery(x, y);
  }
  // Lead: "Ada and Cleo should trade seats."
  const lead = document.createElement('p');
  lead.className = 'hint-lead';
  lead.append(hintGuestButton(x), ' and ', hintGuestButton(y), ' should trade seats.');
  hintCard.appendChild(lead);

  // What it mends (calm) or breaks (burn — the comedy goal counts down).
  // Spell out at most three changes per sentence; a longer list reads as a
  // Spell out at most three changes per sentence; a longer list reads as a
  // run-on, so the rest are counted at the end.
  const MAX = 3;
  const shown = (xs: string[]): { items: string[]; extra: number } =>
    ({ items: xs.slice(0, MAX), extra: Math.max(0, xs.length - MAX) });
  const gains = e.gained.map((m) => hintClause('gains', m)).filter((s): s is string => s !== null);
  const losses = e.lost.map((m) => hintClause('losses', m)).filter((s): s is string => s !== null);
  // Each mode leads with what the swap does for ITS goal. Calm mends; burn breaks.
  // The other list is the trade-off the player should know about.
  const burn = h.mode === 'burn';
  const forGoal = shown(burn ? losses : gains);
  const tradeOff = shown(burn ? gains : losses);
  if (forGoal.items.length) {
    const p = document.createElement('p');
    p.className = 'hint-why';
    p.textContent = `${burn ? HINT.breaks(forGoal.items) : HINT.gains(forGoal.items)}${HINT.more(forGoal.extra)}`;
    hintCard.appendChild(p);
  }
  if (tradeOff.items.length) {
    const p = document.createElement('p');
    p.className = 'hint-cost';
    p.textContent = `${HINT.tradeoff(tradeOff.items)}${HINT.more(tradeOff.extra)}`;
    hintCard.appendChild(p);
  }

  // How to apply it, and a way out.
  const how = document.createElement('p');
  how.className = 'hint-how';
  how.textContent = `${HINT.apply(xn, yn)} ${HINT.proof}`;
  hintCard.appendChild(how);
  hintCard.appendChild(hintDismissButton());
}

function hintDismissButton(): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn small hint-dismiss';
  b.textContent = HINT.dismiss;
  b.addEventListener('click', () => { sound.play('pick'); controller.clearHint(); });
  return b;
}

/** The drawer's hint entry: the Cypher the hint relies on, and the rows it returned. */
async function showHintQuery(x: string, y: string): Promise<void> {
  hintQuery.hidden = false;
  hintQuery.open = true;
  hintQueryRows.textContent = '';
  // The whole engine room is one <details>, so while it is closed this entry
  // is unreachable. Open it so the reasoning CAN be inspected (the point of
  // Bet 2), but do not scroll: the player asked about the board, and the card
  // already explains the swap in words. The card points down to the proof.
  const room = hintQuery.parentElement?.closest('details') ?? null;
  if (room) room.open = true;
  try {
    // The engine confirms, in its own language, what the proposed swap touches.
    const rows = await controller.hintEvidence(x, y);
    hintQueryRows.textContent = rows.length
      ? rows.map((r) => `${nameOf.get(r.a) ?? r.a} — ${r.kind} — ${nameOf.get(r.b) ?? r.b}   same table: ${r.sameTable ? 'yes' : 'no'}   neighbours: ${r.adjacent ? 'yes' : 'no'}`).join('\n')
      : '(the seating changed before the engine answered)';
  } catch (e) {
    hintQueryRows.textContent = (e as Error).message;
  }
}

function renderHud(view: ViewSnapshot, ui: EphemeralState): void {
  const g = view.goal;
  const drama = view.dramaSoFar;
  meterLabel.textContent = LABELS.dramaMeter;
  meterNum.textContent = `${drama} / ${g.target}`;
  meterFill.style.width = `${Math.min(100, (drama / g.scale) * 100)}%`;
  meterGoal.style.left = `${Math.min(100, (g.target / g.scale) * 100)}%`;
  meterEl.classList.toggle('over', g.mode === 'calm' && drama > g.target);
  meterEl.classList.toggle('win', g.met && view.reception.phase !== 'seating');
  meterEl.setAttribute('aria-label',
    `${DRAMA_LABEL}: ${drama}. ${g.mode === 'calm' ? 'Goal: at most' : 'Goal: at least'} ${g.target}.`);

  const shown = view.reception.phase === 'seating' ? 0 : g.stars;
  fillStars(hudStars, shown);
  hudStars.setAttribute('aria-label', view.reception.phase === 'seating'
    ? 'Stars are awarded after the reception'
    : `${shown} of 3 stars`);

  const burn = g.mode === 'burn';
  modeToggle.textContent = burn ? MODES.calm.name : MODES.burn.name;
  modeToggle.setAttribute('aria-pressed', String(burn));
  document.documentElement.dataset.goal = burn ? 'let-it-burn' : 'happily-ever-after';

  const only = ui.ribbons === 'selected';
  ribbonToggle.textContent = only ? LABELS.ribbonsAll : LABELS.ribbonsSelected;
  ribbonToggle.setAttribute('aria-pressed', String(only));

  // Record the best result for this level + mode (session metadata).
  if (view.reception.phase === 'results' && g.stars > 0) {
    const key = `${view.level.id}:${g.mode}`;
    if ((progress[key] ?? 0) < g.stars) {
      progress[key] = g.stars;
      saveProgress();
      const opt = levelSelect.querySelector(`option[value="${levelSelect.value}"]`);
      const l = LEVELS.find((x) => x.id === levelSelect.value);
      if (opt && l) opt.textContent = levelOptionLabel(l.id, l.label);
    }
  }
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
  levelPickerLabel.textContent = LABELS.chooseWedding;
  notesHeading.textContent = LABELS.notesHeading;
  queriesSummary.textContent = LABELS.behindChart;
  queriesIntro.textContent = `${LABELS.behindChartIntro} ${ENGINE_LINE}`;
  ribbonLegendRows.parentElement!.querySelector('h3')!.textContent = LABELS.ribbonKey;
  traitLegendRows.parentElement!.querySelector('h3')!.textContent = LABELS.traitLegend;
  // Control labels.
  startBtn.textContent = CONTROLS.start;
  stepBtn.textContent = CONTROLS.next;
  skipBtn.textContent = CONTROLS.skip;
  whyBtn.textContent = CONTROLS.why;
  backBtn.textContent = CONTROLS.back;
  hintBtn.textContent = HINT.ask;
  hintQuerySummary.textContent = HINT.drawerTitle;
  hintQueryIntro.textContent = HINT.drawerIntro;
  hintQueryStatement.textContent = HINT_EVIDENCE;
  buildLegends();
}

/** Ribbon key = visible SVG samples repeating each relationship's encoding. */
function buildLegends(): void {
  ribbonLegendRows.textContent = '';
  for (const kind of RIBBON_ORDER) {
    const row = document.createElement('div');
    row.className = 'legend-row';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 46 14');
    const ink = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    ink.setAttribute('x1', '1'); ink.setAttribute('y1', '7');
    ink.setAttribute('x2', '45'); ink.setAttribute('y2', '7');
    ink.setAttribute('class', `string-ink ink-${kind.toLowerCase()}`);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', '1'); line.setAttribute('y1', '7');
    line.setAttribute('x2', '45'); line.setAttribute('y2', '7');
    line.setAttribute('class', `string string-${kind.toLowerCase()}`);
    svg.append(ink, line);
    if (kind === 'OWES' || kind === 'CRUSH_ON') {
      const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      arrow.setAttribute('class', `ribbon-arrow ${kind === 'OWES' ? 'open owes' : 'solid'}`);
      arrow.setAttribute('d', 'M45 7 L33 1.5 L33 12.5 Z');
      svg.appendChild(arrow);
    }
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
    use.setAttribute('href', `#seal-${sealFor(trait)}`);
    use.setAttribute('width', '12'); use.setAttribute('height', '12');
    svg.appendChild(use);
    const name = document.createElement('span');
    name.className = 'tn';
    name.textContent = traitName(trait);
    // Traits are wired into the waves (cascade.ts), so the mechanic text is shown.
    const tm = document.createElement('span');
    tm.className = 'tm';
    tm.textContent = TRAITS[trait]?.mechanic ?? '';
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
  board.classList.toggle('frozen', r.phase !== 'seating');

  // Beat caption (one incident at a time). Mechanical facts stay on their own
  // line so "Seating score" and "Reception drama" never get conflated.
  beatEl.textContent = '';
  const prevPhase = beatEl.dataset.phase ?? '';
  beatEl.dataset.phase = r.phase;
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
    // The people in this incident: a small portrait row (up to four).
    const who = document.createElement('div');
    who.className = 'beat-who';
    for (const id of r.active.involved.slice(0, 4)) {
      const info = guestInfo.get(id);
      if (info) who.appendChild(portraitSvg(info.name, info.side, info.traits));
    }
    if (who.childElementCount) card.appendChild(who);
    const caption = document.createElement('p');
    caption.className = 'beat-caption';
    caption.textContent = incidentCaption(r.active, nameOf);
    const count = document.createElement('div');
    count.className = 'beat-count';
    count.textContent = `+${r.active.severity} ${DRAMA_LABEL.toLowerCase()} · Incident ${r.cursor + 1} of ${r.timeline.length} · ${tableLabel(r.active.tbl)}`;
    card.append(label, caption, count);
    // One pizzicato note per wave, when the beat changes.
    if (currentId !== prevIncidentId) later((`pluck${Math.min(3, r.active.wave)}`) as Sfx, 60);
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

  // Leaving the results (back to seating / level switch) clears the confetti.
  if (prevPhase === 'results' && !inResults) confetti.clear();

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

    // The verdict: did the reception meet its brief, and how many stars.
    const g = view.goal;
    const verdict = document.createElement('div');
    verdict.className = 'verdict';
    const stars = document.createElement('div');
    stars.className = 'stars big';
    fillStars(stars, g.stars);
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `${g.stars} of 3 stars`);
    const headline = document.createElement('p');
    headline.className = 'headline';
    headline.id = 'verdict-headline';
    headline.textContent = verdictHeadline(g.mode, g.stars, r.timeline.length);
    const sub = document.createElement('p');
    sub.className = 'sub';
    sub.textContent = g.mode === 'calm'
      ? `Brief: ${g.target} drama or less. You finished with ${r.dramaTotal}.`
      : `Brief: at least ${g.target} drama. You finished with ${r.dramaTotal}.`;
    verdict.append(stars, headline, sub);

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
      { label: `${LABELS.goal} (${g.mode === 'calm' ? 'at most' : 'at least'})`, value: String(g.target) },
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
    resultsEl.append(masthead, verdict, grid, help);
    // "Hint used": a note, not a penalty. Shown only when the player asked.
    if (view.hint.used) {
      const used = document.createElement('p');
      used.className = 'hint-used';
      used.textContent = HINT.used;
      resultsEl.appendChild(used);
    }
    if (prevPhase !== 'results') {
      if (g.met) {
        sound.play('win');
        for (let i = 1; i <= g.stars; i++) later((`star${i}`) as Sfx, 350 + i * 220);
        confetti.burst({
          seed: r.dramaTotal * 31 + g.stars * 7 + r.timeline.length,
          colors: cssVars(['--accent', '--gold', '--sky', '--joy', '--panel', '--editorial']),
          ink: cssVars(['--outline'])[0] ?? '#3B2330',
          reduced: reducedMotion(),
        });
      } else {
        sound.play('lose');
      }
    }
  } else {
    resultsEl.hidden = true;
    resultsEl.textContent = '';
  }
  receptionEl.classList.toggle('active', r.phase !== 'seating');
}

/** The morning-after headline, from the mode and the stars earned. */
function verdictHeadline(mode: 'calm' | 'burn', stars: number, incidents: number): string {
  if (mode === 'calm') {
    if (incidents === 0) return 'Not so much as a raised eyebrow.';
    if (stars >= 3) return 'Place-card perfection.';
    if (stars === 2) return 'Hardly a Raised Eyebrow';
    if (stars === 1) return 'A Lively Reception';
    return 'The Place Cards Have Some Explaining to Do';
  }
  if (stars >= 3) return 'Tomorrow’s Column Writes Itself';
  if (stars === 2) return 'A Very Readable Evening';
  if (stars === 1) return 'A Lovely Day, but a Very Thin Column';
  return 'A Quiet Night. The Editor Is Unimpressed.';
}

/** Read theme colours from CSS custom properties (so dark mode and Let It Burn follow). */
function cssVars(names: string[]): string[] {
  const cs = getComputedStyle(document.documentElement);
  return names.map((n) => cs.getPropertyValue(n).trim()).filter(Boolean);
}

function hintP(text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'beat-hint';
  p.textContent = text;
  return p;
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
  const info = guestInfo.get(drag.guest);
  if (info) g.appendChild(portraitSvg(info.name, info.side, info.traits));
  const label = document.createElement('span');
  label.textContent = nameOf.get(drag.guest) ?? drag.guest;
  g.appendChild(label);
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
    controller.selectGuest(null);
    if (commit && seat) { justMoved.add(d.guest); void controller.moveGuest(d.guest, seat); }
    // Suppress a click generated by this drag, not the next pointer gesture.
    suppressClick = true;
  }
}

let suppressClick = false;

/** Seating is frozen once the reception starts (Sol + Kimi: disable
 * conflicting actions during a write/playback). */
function seatingLocked(): boolean {
  return controller !== undefined && controller.getView().reception.phase !== 'seating';
}

document.addEventListener('pointerdown', () => { suppressClick = false; }, { capture: true });

// Event delegation on stable containers. Seated tokens are dragged between
// seats (a swap); there is no lobby tray any more.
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
  if (e.key === 'Escape' && !helpDialog.open && controller) {
    if (drag) endDrag(false, drag.startX, drag.startY);
    controller.selectGuest(null);
  }
});

// Tap/click-to-seat: click a guest to select, click a seat to move.
document.addEventListener('click', (e) => {
  if (helpDialog.open || !controller) return;
  if (suppressClick && e.detail > 0) { suppressClick = false; return; }
  if (drag?.active) return;
  if (seatingLocked()) return;
  const seat = seatFromEvent(e.target);
  const guest = guestFromEvent(e.target);
  const ui = controller.getUI();
  if (seat && ui.selectedGuest) {
    justMoved.add(ui.selectedGuest);
    void controller.moveGuest(ui.selectedGuest, seat);
    controller.selectGuest(null);
    return;
  }
  if (guest) {
    controller.selectGuest(ui.selectedGuest === guest ? null : guest);
    return;
  }
  if (seat) {
    // Occupied seat with no selection -> select that guest (tap-to-seat).
    const view = controller.getView();
    const occupant = view.seated.find((s) => s.seat === seat);
    if (occupant) controller.selectGuest(occupant.guest);
  }
});

// Keyboard: Enter/Space on a focused seat or guest token.
document.addEventListener('keydown', (e) => {
  if (helpDialog.open || !controller || (e.key !== 'Enter' && e.key !== ' ')) return;
  const target = e.target as Element | null;
  if (!target) return;
  const seat = seatFromEvent(target);
  const guest = guestFromEvent(target);
  const ui = controller.getUI();
  if (seat && ui.selectedGuest) { e.preventDefault(); justMoved.add(ui.selectedGuest); void controller.moveGuest(ui.selectedGuest, seat); controller.selectGuest(null); }
  else if (guest) { e.preventDefault(); controller.selectGuest(ui.selectedGuest === guest ? null : guest); }
});

// ---------------------------------------------------------------------------
// Level picker
// ---------------------------------------------------------------------------
for (const l of LEVELS) {
  const opt = document.createElement('option');
  opt.value = l.id;
  opt.textContent = levelOptionLabel(l.id, l.label);
  levelSelect.appendChild(opt);
}

/** "The Intimate Wedding · 8 — ★★☆" from the stored progress. */
function levelOptionLabel(id: string, label: string): string {
  const best = Math.max(progress[`${id}:calm`] ?? 0, progress[`${id}:burn`] ?? 0);
  if (best === 0) return label;
  return `${label} — ${'★'.repeat(best)}${'☆'.repeat(3 - best)}`;
}
levelSelect.addEventListener('change', async () => {
  const l = LEVELS.find((x) => x.id === levelSelect.value);
  if (!l) return;
  controller.selectGuest(null);
  justMoved.clear();
  confetti.clear();
  if (nodes) clearFloatChips(nodes);
  queriesEl.textContent = ''; // rebuild drawer for the level
  await controller.load(l.wedding());
});

// ---------------------------------------------------------------------------
// Reception controls
// ---------------------------------------------------------------------------
startBtn.addEventListener('click', async () => {
  sound.play('bells');
  await controller.startReception();
  if (controller.getView().reception.phase === 'reception') playPauseBtn.focus();
  else if (controller.getView().reception.phase === 'results') backBtn.focus();
});
soundToggle.addEventListener('click', () => {
  sound.setEnabled(!sound.enabled);
  soundToggle.setAttribute('aria-pressed', String(sound.enabled));
  soundToggle.title = sound.enabled ? LABELS.soundOn : LABELS.soundOff;
});
soundToggle.setAttribute('aria-pressed', String(sound.enabled));
soundToggle.title = sound.enabled ? LABELS.soundOn : LABELS.soundOff;
modeToggle.addEventListener('click', () => {
  sound.play('pick');
  controller.setMode(controller.getView().goal.mode === 'calm' ? 'burn' : 'calm');
});
hintBtn.addEventListener('click', () => {
  sound.play('pick');
  void controller.askHint();
});
// A suggested guest's name selects that guest on the board.
hintCard.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.hint-guest');
  if (!b) return;
  sound.play('pick');
  controller.selectGuest(b.dataset.guest ?? null);
});
ribbonToggle.addEventListener('click', () => {
  controller.setRibbons(controller.getUI().ribbons === 'all' ? 'selected' : 'all');
});
playPauseBtn.addEventListener('click', () => {
  const r = controller.getView().reception;
  if (r.playing) controller.pause();
  else controller.play();
});
stepBtn.addEventListener('click', () => controller.step());
skipBtn.addEventListener('click', () => controller.skipToResults());
whyBtn.addEventListener('click', () => { void controller.showWhy(); });
backBtn.addEventListener('click', async () => {
  await controller.backToSeating();
  if (controller.getView().reception.phase === 'seating') startBtn.focus();
});
// Clicking the why-panel dismisses it.
whyPanel.addEventListener('click', () => controller.clearWhy());

function initHelp(): void {
  const dialog = helpDialog;
  const toggle = $<HTMLButtonElement>('help-toggle');
  const seenKey = 'tft-help-seen';
  toggle.setAttribute('aria-label', HELP.label);
  toggle.title = HELP.label;
  $('help-title').textContent = HELP.title;
  $('help-close').textContent = HELP.close;
  const mode = document.createElement('strong');
  mode.textContent = MODES.burn.name;
  dialog.querySelector('.help-intro')!.append(`${HELP.intro} `, mode, ` ${HELP.introEnd}`);
  const steps = dialog.querySelector('.help-steps')!;
  for (const [title, description] of HELP.steps) {
    const li = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    li.append(heading, ` ${description}`);
    steps.appendChild(li);
  }
  toggle.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => {
    try { localStorage.setItem(seenKey, '1'); } catch { /* storage unavailable */ }
    toggle.focus({ preventScroll: true });
  });
  let seen = false;
  try { seen = localStorage.getItem(seenKey) === '1'; } catch { /* storage unavailable */ }
  if (!seen) dialog.showModal();
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  applyStaticCopy();
  initHelp();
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
