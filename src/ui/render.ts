// Renderer: "The Toy Reception" (VISUAL_REVIEW.md). Builds the room's SVG
// nodes ONCE per level, then PATCHES only the attributes/classes that change —
// preserving DOM node identity across re-renders (LOG.md D13, Sol + Kimi).
// Never innerHTML the board: it destroys pointer capture, animation targets,
// and is an injection hazard.
//
// Art: tablecloth tables with a scalloped hem, flower centre and number
// roundel; plate seats; name-tag guest tokens with a monogram seal and trait
// badge; satin relationship ribbons (ink under-stroke + coloured band) with
// redundant dash/width/marker encoding. All decor is created once (in defs or
// as child nodes, pointer-events:none) and patched.

import type { ViewSnapshot, EphemeralState } from './controller.js';
import type { Wedding } from '../schema.js';
import type { Incident } from './cascade.js';
import { traitName } from './copy.js';
import { portraitMarkup, PORTRAIT_SIZE } from './portraits.js';

export const SEAT_R = 24;
export const TABLE_R = 78;
export const RING = 116;
export const CARD_W = 72;
export const CARD_H = 24;
/** Portrait diameter on a board token: as wide as the seat it stands on. */
const TOKEN_PORTRAIT = SEAT_R * 2;
/** How far the name plate tucks up behind the portrait, in SVG units. */
const PLATE_TUCK = 5;
/** Padding around the table centres in the viewBox, in SVG units. */
const BOARD_PAD = 168;

export interface RoomNodes {
  svg: SVGSVGElement;
  seatEls: Map<string, SVGGElement>;
  strings: Map<string, SVGLineElement>;
  inks: Map<string, SVGLineElement>;
  halos: Map<string, SVGLineElement>;
  arrows: Map<string, SVGPathElement>;
  guestTokens: Map<string, SVGGElement>;
  selectedGuest: string | null;
}

/** Build all room nodes for a level. Called once per level load. */
export function buildRoom(root: HTMLElement, view: ViewSnapshot): RoomNodes {
  root.textContent = '';
  const { tables, seats, near } = view.room;
  // The first render of a level happens before seeding completes, with an
  // empty room; an empty list must not produce an infinite viewBox.
  const xs = tables.map((t) => t.x);
  const ys = tables.map((t) => t.y);
  const minX = (xs.length ? Math.min(...xs) : 0) - BOARD_PAD;
  const minY = (ys.length ? Math.min(...ys) : 0) - BOARD_PAD;
  const maxX = (xs.length ? Math.max(...xs) : 0) + BOARD_PAD;
  const maxY = (ys.length ? Math.max(...ys) : 0) + BOARD_PAD;
  const vb = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  const svg = el('svg', { viewBox: vb, class: 'room', xmlns: 'http://www.w3.org/2000/svg' });
  svg.appendChild(buildDefs());

  // Layer order (bottom to top): near links, tables, ribbon halos, ribbon ink,
  // ribbons, arrows, seats, guest tokens, floating chips.
  const nearLayer = el('g', { class: 'near-layer' });
  const tableLayer = el('g', { class: 'table-layer' });
  const haloLayer = el('g', { class: 'halo-layer' });
  const inkLayer = el('g', { class: 'ink-layer' });
  const stringLayer = el('g', { class: 'string-layer' });
  const arrowLayer = el('g', { class: 'arrow-layer' });
  const seatLayer = el('g', { class: 'seat-layer' });
  const tokenLayer = el('g', { class: 'token-layer' });
  const floatLayer = el('g', { class: 'float-layer' });
  const tableMap = new Map(tables.map((t) => [t.id, t]));

  for (const n of near) {
    const a = tableMap.get(n.a);
    const b = tableMap.get(n.b);
    if (!a || !b) continue;
    nearLayer.appendChild(el('line', {
      x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'near-link',
    }));
  }
  for (const t of tables) {
    const g = el('g', { class: 'table-group', 'data-table-id': t.id });
    // Hard offset shadow (the toy look: no blur).
    g.appendChild(el('circle', { cx: t.x, cy: t.y + 7, r: TABLE_R, class: 'table-shadow' }));
    // Tablecloth + scalloped hem.
    g.appendChild(el('circle', { cx: t.x, cy: t.y, r: TABLE_R, class: 'table' }));
    g.appendChild(el('circle', { cx: t.x, cy: t.y, r: TABLE_R - 13, class: 'table-hem' }));
    // A five-petal flower wreath around the number, at the centre of the table
    // (a token's name plate now sits on the rim where the roundel used to be).
    g.appendChild(flower(t.x, t.y));
    g.appendChild(el('circle', { cx: t.x, cy: t.y, r: 17, class: 'table-label-bg' }));
    const label = el('text', { x: t.x, y: t.y, class: 'table-label' });
    label.textContent = tableNumber(t.id);
    g.appendChild(label);
    tableLayer.appendChild(g);
  }
  svg.append(nearLayer, tableLayer, haloLayer, inkLayer, stringLayer, arrowLayer, seatLayer, tokenLayer, floatLayer);

  // One <g data-seat-id> per seat: plate (outer + gold rim) + "+".
  const seatEls = new Map<string, SVGGElement>();
  const counts = new Map<string, number>();
  for (const s of seats) counts.set(s.table, (counts.get(s.table) ?? 0) + 1);
  for (const s of seats) {
    const t = tableMap.get(s.table);
    if (!t) continue;
    const n = counts.get(s.table) ?? 1;
    const angle = (s.idx / n) * 2 * Math.PI - Math.PI / 2;
    const x = t.x + RING * Math.cos(angle);
    const y = t.y + RING * Math.sin(angle);
    const g = el('g', { class: 'seat', 'data-seat-id': s.id, tabindex: '0', role: 'button' });
    g.appendChild(el('circle', { cx: x, cy: y, r: SEAT_R, class: 'seat-circle' }));
    g.appendChild(el('circle', { cx: x, cy: y, r: SEAT_R * 0.66, class: 'seat-rim' }));
    const plus = el('text', { x, y: y + 6, 'text-anchor': 'middle', class: 'seat-plus' });
    plus.textContent = '+';
    g.appendChild(plus);
    const lbl = el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'seat-label' });
    lbl.textContent = '';
    g.appendChild(lbl);
    seatLayer.appendChild(g);
    seatEls.set(s.id, g);
  }

  root.appendChild(svg);
  return {
    svg, seatEls,
    strings: new Map(), inks: new Map(), halos: new Map(), arrows: new Map(),
    guestTokens: new Map(), selectedGuest: null,
  };
}

/** Shared defs: trait-badge symbols. */
function buildDefs(): SVGDefsElement {
  const defs = el('defs', {});
  defs.innerHTML = `
    <symbol id="seal-dove" viewBox="0 0 12 12">
      <path d="M1.6 7 Q3.6 3.6 6 5.8 Q7 3.6 10.4 4.6 Q9.4 8.2 6 9.2 Q3.6 9.2 1.6 7 Z" fill="#1F8A5B"/>
      <path d="M6 5.8 Q7.4 2.6 9.8 2.6" stroke="#145C3C" stroke-width="1" fill="none" stroke-linecap="round"/>
    </symbol>
    <symbol id="seal-grapevine" viewBox="0 0 12 12">
      <path d="M1.6 2.6 h8.8 v5.4 h-5.2 l-2.4 2.2 v-2.2 h-1.2 Z" fill="#D43D6B"/>
      <circle cx="4" cy="5.3" r=".85" fill="#fff"/><circle cx="6" cy="5.3" r=".85" fill="#fff"/><circle cx="8" cy="5.3" r=".85" fill="#fff"/>
    </symbol>
    <symbol id="seal-tempest" viewBox="0 0 12 12">
      <path d="M1.8 6.4 a2.1 2.1 0 0 1 2.1-2.1 a2.5 2.5 0 0 1 4.6 .6 A1.9 1.9 0 0 1 9.2 8.4 H4 Z" fill="#4AA8DD"/>
      <path d="M3.6 10 h4.4 M5 11.4 h3" stroke="#2F7FB8" stroke-width="1" stroke-linecap="round"/>
    </symbol>`;
  return defs;
}

/** Patch the room from a fresh view snapshot (no DOM replacement). */
export function patchRoom(nodes: RoomNodes, view: ViewSnapshot, ui: EphemeralState): void {
  const { seated, guests, social, room } = view;
  const stringLayer = nodes.svg.querySelector('.string-layer')!;
  const inkLayer = nodes.svg.querySelector('.ink-layer')!;
  const haloLayer = nodes.svg.querySelector('.halo-layer')!;
  const arrowLayer = nodes.svg.querySelector('.arrow-layer')!;
  const tokenLayer = nodes.svg.querySelector('.token-layer')!;
  const seatById = seatPositions(room);

  // --- Guest tokens: name-tag plates (stable identity, reparent only on change) ---
  const seatedByGuest = new Map(seated.map((s) => [s.guest, s]));
  const seen = new Set<string>();
  for (const g of guests) {
    seen.add(g.guest);
    let token = nodes.guestTokens.get(g.guest);
    if (!token) {
      token = buildToken(g.guest, g.name, g.traits, g.side);
      nodes.guestTokens.set(g.guest, token);
    }
    const s = seatedByGuest.get(g.guest);
    if (s) {
      const pos = seatById.get(s.seat);
      if (pos) token.setAttribute('transform', `translate(${pos.x},${pos.y})`);
      token.setAttribute('data-seat-id', s.seat); // click resolves to a seat (swap)
      token.classList.remove('in-lobby');
      token.classList.add('seated');
      if (token.parentNode !== tokenLayer) tokenLayer.appendChild(token);
      token.classList.toggle('selected', ui.selectedGuest === g.guest);
    } else {
      token.removeAttribute('data-seat-id');
      token.remove(); // lobby owns it as an HTML chip
    }
  }
  for (const [id, token] of nodes.guestTokens) {
    if (!seen.has(id)) { token.remove(); nodes.guestTokens.delete(id); }
  }

  // --- Relationship ribbons: one per (a,b,kind), keyed for stable identity ---
  const guestSeat = new Map(seated.map((s) => [s.guest, s.seat]));
  const wantStrings = new Set<string>();
  for (const e of social) {
    const sa = guestSeat.get(e.a);
    const sb = guestSeat.get(e.b);
    if (!sa || !sb) continue;
    const key = stringKey(e.a, e.b, e.kind);
    wantStrings.add(key);
    const pa = seatById.get(sa);
    const pb = seatById.get(sb);
    if (!pa || !pb) continue;
    let line = nodes.strings.get(key);
    let ink = nodes.inks.get(key);
    let halo = nodes.halos.get(key);
    if (!line) {
      halo = el('line', { class: 'string-halo', 'data-string-key': key });
      haloLayer.appendChild(halo);
      nodes.halos.set(key, halo);
      ink = el('line', { class: 'string-ink' });
      inkLayer.appendChild(ink);
      nodes.inks.set(key, ink);
      line = el('line', { class: 'string', 'data-string-key': key });
      stringLayer.appendChild(line);
      nodes.strings.set(key, line);
    }
    const coords = { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y };
    for (const node of [line, ink!, halo!]) {
      node.setAttribute('x1', String(coords.x1));
      node.setAttribute('y1', String(coords.y1));
      node.setAttribute('x2', String(coords.x2));
      node.setAttribute('y2', String(coords.y2));
    }
    const lower = e.kind.toLowerCase();
    line.setAttribute('class', `string string-${lower}`);
    ink!.setAttribute('class', `string-ink ink-${lower}`);
    const involved = ui.selectedGuest === e.a || ui.selectedGuest === e.b;
    const dim = ui.selectedGuest !== null && !involved;
    const mute = ui.ribbons === 'selected' && ui.selectedGuest === null;
    for (const node of [line, ink!]) {
      node.classList.toggle('dimmed', dim);
      node.classList.toggle('muted', mute);
      node.classList.toggle('highlight', involved);
    }

    // Directed ribbons carry a big arrowhead toward the target.
    let arrow = nodes.arrows.get(key);
    if (e.kind === 'OWES' || e.kind === 'CRUSH_ON') {
      if (!arrow) {
        arrow = el('path', { class: 'ribbon-arrow' });
        arrowLayer.appendChild(arrow);
        nodes.arrows.set(key, arrow);
      }
      arrow.setAttribute('class', `ribbon-arrow ${e.kind === 'OWES' ? 'open owes' : 'solid'}`);
      arrow.setAttribute('d', arrowPath(pa, pb, SEAT_R + 9));
      arrow.classList.toggle('dimmed', dim);
      arrow.classList.toggle('muted', mute);
    } else if (arrow) {
      arrow.remove();
      nodes.arrows.delete(key);
    }
  }
  for (const [key, line] of nodes.strings) {
    if (!wantStrings.has(key)) {
      line.remove(); nodes.strings.delete(key);
      nodes.inks.get(key)?.remove(); nodes.inks.delete(key);
      nodes.halos.get(key)?.remove(); nodes.halos.delete(key);
      nodes.arrows.get(key)?.remove(); nodes.arrows.delete(key);
    }
  }

  // --- Seats: occupancy + hover/valid-target highlighting ---
  const occupied = new Set(seated.map((s) => s.seat));
  for (const [id, g] of nodes.seatEls) {
    g.classList.toggle('occupied', occupied.has(id));
    g.classList.toggle('hover', ui.hoverSeat === id);
    g.classList.toggle('valid-target', ui.selectedGuest !== null);
  }
  nodes.selectedGuest = ui.selectedGuest;
}

/** Build one name-tag token with monogram seal + trait badge. Nested
 * .token-art carries the visual transform (selected-lift), while the outer
 * <g> keeps the positional transform + hit area — Kimi's important catch. */
function buildToken(id: string, name: string, traits: string[], side: string): SVGGElement {
  const g = el('g', { class: 'guest-token', 'data-guest-id': id, tabindex: '0', role: 'button' });
  // Explicit transparent hit area so the token reliably wins over the seat
  // circle beneath it (the outer <g> itself has no fill geometry). It covers
  // the portrait and the name plate hanging below it.
  const plateY = SEAT_R - PLATE_TUCK;
  g.appendChild(el('rect', {
    class: 'token-hit', x: -CARD_W / 2 - 4, y: -SEAT_R - 4,
    width: CARD_W + 8, height: SEAT_R + 4 + plateY + CARD_H + 4, rx: 6,
  }));
  const art = el('g', { class: 'token-art' });
  // Name plate, tucked behind the bottom of the portrait like a pedestal.
  art.appendChild(el('rect', { class: 'token-shadow', x: -CARD_W / 2, y: plateY + 4, width: CARD_W, height: CARD_H, rx: 8 }));
  art.appendChild(el('rect', { class: 'place-card', x: -CARD_W / 2, y: plateY, width: CARD_W, height: CARD_H, rx: 8 }));
  // Portrait: a circle as wide as the seat, centred on it. The party colour
  // lives in the portrait's background and collar. Built once with innerHTML
  // (never the board itself), then only patched.
  art.appendChild(el('circle', { class: 'token-shadow', cx: 0, cy: 3.5, r: SEAT_R }));
  const scale = TOKEN_PORTRAIT / PORTRAIT_SIZE;
  const portrait = el('g', {
    class: 'token-portrait',
    transform: `translate(${-TOKEN_PORTRAIT / 2},${-TOKEN_PORTRAIT / 2}) scale(${scale})`,
  });
  portrait.innerHTML = portraitMarkup(name, side, traits);
  art.appendChild(portrait);
  // Name, centred on the part of the plate that shows below the portrait.
  const shown = placeName(name);
  const label = el('text', {
    class: 'token-label', x: 0, y: plateY + (shown.length > 5 ? 16 : 16.5), 'text-anchor': 'middle',
  });
  if (shown.length > 5) label.setAttribute('data-long', '1');
  label.textContent = shown;
  art.appendChild(label);
  // Trait badge seal (top-right corner of the plate), only the first trait.
  if (traits.length > 0) {
    const t = traits[0]!;
    art.appendChild(el('circle', { class: 'trait-badge-ring', cx: CARD_W / 2 - 2, cy: plateY + 1, r: 10.5 }));
    const use = el('use', {
      class: 'trait-badge', href: `#seal-${sealFor(t)}`,
      x: CARD_W / 2 - 9, y: plateY - 6, width: 14, height: 14,
    });
    use.setAttribute('aria-label', traitName(t));
    art.appendChild(use);
  }
  g.appendChild(art);
  g.setAttribute('aria-label', name);
  // Full name available to screen readers / titles.
  const title = el('title', {});
  title.textContent = name;
  g.appendChild(title);
  return g;
}

/** Mark tokens that sit in a rule match (good or bad) so the plate edge shows it. */
export function patchTokenMood(nodes: RoomNodes, bad: Set<string>, good: Set<string>): void {
  for (const [id, token] of nodes.guestTokens) {
    token.classList.toggle('bad', bad.has(id));
    token.classList.toggle('good', good.has(id) && !bad.has(id));
  }
}

/** One-shot "dropped onto a seat" animation on a token (no-op under reduced motion via CSS). */
export function dropToken(nodes: RoomNodes, guest: string): void {
  const token = nodes.guestTokens.get(guest);
  if (!token) return;
  token.classList.remove('dropped');
  // Restart the CSS animation on the next frame without replacing the node.
  requestAnimationFrame(() => token.classList.add('dropped'));
}

/**
 * Floating +/− chips over a pair (the Sims-style consequence marker). They live
 * in their own layer, are pointer-inert, and remove themselves; the board's
 * interactive nodes are untouched.
 */
export function floatChips(nodes: RoomNodes, items: { x: number; y: number; text: string; neg: boolean }[]): void {
  const layer = nodes.svg.querySelector('.float-layer');
  if (!layer) return;
  for (const it of items) {
    const g = el('g', { class: `float-chip ${it.neg ? 'neg' : 'pos'}`, transform: `translate(${it.x},${it.y})` });
    g.appendChild(el('rect', { class: 'chip-bg', x: -19, y: -11, width: 38, height: 22, rx: 11 }));
    const t = el('text', { x: 0, y: 0 });
    t.textContent = it.text;
    g.appendChild(t);
    layer.appendChild(g);
    const remove = () => g.remove();
    g.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, 1600);
  }
}

/** Clear the floating chips (level switch / reception start). */
export function clearFloatChips(nodes: RoomNodes): void {
  nodes.svg.querySelector('.float-layer')?.replaceChildren();
}

/** Triangle arrowhead pointing from a toward b, stopping `stop` short of b. */
function arrowPath(a: { x: number; y: number }, b: { x: number; y: number }, stop: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tipX = b.x - ux * stop;
  const tipY = b.y - uy * stop;
  const back = 17;
  const half = 9;
  const bx = tipX - ux * back;
  const by = tipY - uy * back;
  const lx = bx - uy * half;
  const ly = by + ux * half;
  const rx = bx + uy * half;
  const ry = by - ux * half;
  return `M${tipX} ${tipY} L${lx} ${ly} L${rx} ${ry} Z`;
}

function placeName(name: string): string {
  const first = name.split(/\s+/)[0] ?? name;
  return first.length <= 7 ? first : initials(name);
}
function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
}
function sealFor(trait: string): string {
  if (trait === 'peacemaker') return 'dove';
  if (trait === 'gossip') return 'grapevine';
  return 'tempest';
}
function tableNumber(tableId: string): string {
  return tableId.replace(/^t/, '');
}

/** A five-petal flower wreath for the table centre (the number sits inside it). */
function flower(x: number, y: number): SVGGElement {
  const g = el('g', { class: 'table-sprig' });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * Math.PI - Math.PI / 2;
    g.appendChild(el('circle', { cx: x + 18 * Math.cos(a), cy: y + 18 * Math.sin(a), r: 9 }));
  }
  return g;
}

/**
 * Apply the active cascade beat's spotlight to the STABLE room nodes (only
 * toggles classes). Evidence comes from the incident stored in the graph.
 */
export function patchReception(nodes: RoomNodes, active: Incident | null): void {
  const { svg, strings, inks, halos, arrows, guestTokens } = nodes;
  svg.classList.toggle('reception-active', active !== null);

  const tableLayer = svg.querySelector('.table-layer');
  if (tableLayer) {
    for (const child of Array.from(tableLayer.children)) child.classList.remove('active-table');
    if (active) tableLayer.querySelector(`[data-table-id="${active.tbl}"]`)?.classList.add('active-table');
  }
  const involved = new Set(active?.involved ?? []);
  for (const [id, token] of guestTokens) token.classList.toggle('beat-guest', active !== null && involved.has(id));

  for (const [key, line] of strings) {
    let lit = false;
    if (active) {
      const [a, b] = key.split('|');
      if (active.wave === 0) lit = (a === active.a && b === active.b) || (a === active.b && b === active.a);
      else lit = active.involved.some((g) => a === g || b === g);
    }
    line.classList.toggle('beat-string', lit);
    inks.get(key)?.classList.toggle('beat-string', lit);
    halos.get(key)?.classList.toggle('beat-string', lit);
    arrows.get(key)?.classList.toggle('beat-string', lit);
  }
}

/** Seat center coordinates in SVG user units (for geometric hit-testing). */
export function seatPositions(room: ViewSnapshot['room']): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const tableMap = new Map(room.tables.map((t) => [t.id, t]));
  const counts = new Map<string, number>();
  for (const s of room.seats) counts.set(s.table, (counts.get(s.table) ?? 0) + 1);
  for (const s of room.seats) {
    const t = tableMap.get(s.table);
    if (!t) continue;
    const n = counts.get(s.table) ?? 1;
    const angle = (s.idx / n) * 2 * Math.PI - Math.PI / 2;
    out.set(s.id, { x: t.x + RING * Math.cos(angle), y: t.y + RING * Math.sin(angle) });
  }
  return out;
}

/** Find the nearest seat to a client point, via getScreenCTM (scale-safe). */
export function nearestSeat(svg: SVGSVGElement, clientX: number, clientY: number, hitRadiusCssPx = 44): string | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = clientX; pt.y = clientY;
  const local = pt.matrixTransform(ctm.inverse());
  let best: { id: string; d: number } | null = null;
  const ctmScale = Math.hypot(ctm.a, ctm.b) || 1;
  const radiusSvg = hitRadiusCssPx / ctmScale;
  for (const node of svg.querySelectorAll<SVGGElement>('g.seat[data-seat-id]')) {
    const circle = node.querySelector('circle.seat-circle');
    if (!circle) continue;
    const cx = Number(circle.getAttribute('cx'));
    const cy = Number(circle.getAttribute('cy'));
    const d = Math.hypot(local.x - cx, local.y - cy);
    const id = String(node.getAttribute('data-seat-id'));
    if (d <= radiusSvg && (!best || d < best.d || (d === best.d && id < best.id))) best = { id, d };
  }
  return best?.id ?? null;
}

function stringKey(a: string, b: string, kind: string): string {
  const undirected = !['OWES', 'CRUSH_ON'].includes(kind);
  const [x, y] = undirected && a > b ? [b, a] : [a, b];
  return `${x}|${y}|${kind}`;
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function levelLabel(w: Wedding): string {
  return `${w.name} — ${w.guests.length} guests`;
}
