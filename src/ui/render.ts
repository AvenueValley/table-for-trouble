// Renderer: "The Ribbon Chart" (VISUAL_IDENTITY.md). Builds the room's SVG
// nodes ONCE per level, then PATCHES only the attributes/classes that change —
// preserving DOM node identity across re-renders (LOG.md D13, Sol + Kimi).
// Never innerHTML the board: it destroys pointer capture, animation targets,
// and is an injection hazard.
//
// Art: linen tables with a dashed hem + sprig, charger-plate seats, folded
// place-card guest tokens with wax seals and trait-badge seals, and embroidered
// relationship ribbons with redundant dash/width/marker encoding. All decor is
// created once (in defs or as child nodes, pointer-events:none) and patched.

import type { ViewSnapshot, EphemeralState } from './controller.js';
import type { Wedding } from '../schema.js';
import type { Incident } from './cascade.js';
import { traitName } from './copy.js';

const SEAT_R = 20;
const TABLE_R = 66;
const RING = 96;
const CARD_W = 44;
const CARD_H = 24;

export interface RoomNodes {
  svg: SVGSVGElement;
  seatEls: Map<string, SVGGElement>;
  strings: Map<string, SVGLineElement>;
  halos: Map<string, SVGLineElement>;
  guestTokens: Map<string, SVGGElement>;
  selectedGuest: string | null;
}

/** Build all room nodes for a level. Called once per level load. */
export function buildRoom(root: HTMLElement, view: ViewSnapshot): RoomNodes {
  root.textContent = '';
  const { tables, seats, near } = view.room;
  const xs = tables.map((t) => t.x);
  const ys = tables.map((t) => t.y);
  const minX = Math.min(...xs, 0) - 170;
  const minY = Math.min(...ys, 0) - 170;
  const maxX = Math.max(...xs, 0) + 170;
  const maxY = Math.max(...ys, 0) + 170;
  const vb = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  const svg = el('svg', { viewBox: vb, class: 'room', xmlns: 'http://www.w3.org/2000/svg' });
  svg.appendChild(buildDefs());

  // Layer order (bottom to top): near links, tables, ribbon halos, ribbons,
  // ribbon pins, seats, guest tokens.
  const nearLayer = el('g', { class: 'near-layer' });
  const tableLayer = el('g', { class: 'table-layer' });
  const haloLayer = el('g', { class: 'halo-layer' });
  const stringLayer = el('g', { class: 'string-layer' });
  const seatLayer = el('g', { class: 'seat-layer' });
  const tokenLayer = el('g', { class: 'token-layer' });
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
    // Linen cloth (URL pattern fill) + gold rim.
    g.appendChild(el('circle', { cx: t.x, cy: t.y, r: TABLE_R, class: 'table', fill: 'url(#linen)' }));
    // Dashed hem, an inset ring.
    g.appendChild(el('circle', { cx: t.x, cy: t.y, r: TABLE_R - 6, class: 'table-hem' }));
    // A small three-leaf floral sprig at the center.
    g.appendChild(sprig(t.x, t.y));
    const label = el('text', { x: t.x, y: t.y - TABLE_R - 12, 'text-anchor': 'middle', class: 'table-label' });
    label.textContent = `TABLE ${roman(t.id)}`;
    g.appendChild(label);
    tableLayer.appendChild(g);
  }
  svg.append(nearLayer, tableLayer, haloLayer, stringLayer, seatLayer, tokenLayer);

  // One <g data-seat-id> per seat: charger plate (outer + inner rim) + "+".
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
    g.appendChild(el('circle', { cx: x, cy: y, r: SEAT_R * 0.72, class: 'seat-rim' }));
    const plus = el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'seat-plus' });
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
    strings: new Map(), halos: new Map(),
    guestTokens: new Map(), selectedGuest: null,
  };
}

/** Shared defs: linen pattern, arrow markers, trait-badge symbols. */
function buildDefs(): SVGDefsElement {
  const defs = el('defs', {});
  defs.innerHTML = `
    <pattern id="linen" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill="#F4E7D2"/>
      <path d="M0 1H6 M1 0V6" stroke="#9C8968" stroke-opacity=".07" stroke-width=".6"/>
    </pattern>
    <marker id="arrow-owes" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0,0 L7,3.5 L0,7 Z" fill="none" stroke="#806019" stroke-width="1"/>
    </marker>
    <marker id="arrow-crush" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0,0 L7,3.5 L0,7 Z" fill="#92527B"/>
    </marker>
    <symbol id="seal-dove" viewBox="0 0 12 12">
      <path d="M2 7 Q4 4 6 6 Q7 4 10 5 Q9 8 6 9 Q4 9 2 7 Z" fill="#52745E"/>
      <path d="M6 6 Q7.5 3 9.5 3" stroke="#385848" stroke-width=".8" fill="none"/>
    </symbol>
    <symbol id="seal-grapevine" viewBox="0 0 12 12">
      <path d="M2 3 h8 v5 h-5 l-2 2 v-2 h-1 Z" fill="#92566F"/>
      <circle cx="4.2" cy="5.5" r=".7" fill="#fff"/><circle cx="6" cy="5.5" r=".7" fill="#fff"/><circle cx="7.8" cy="5.5" r=".7" fill="#fff"/>
    </symbol>
    <symbol id="seal-tempest" viewBox="0 0 12 12">
      <path d="M2 6 a2 2 0 0 1 2-2 a2.4 2.4 0 0 1 4.4 .6 A1.8 1.8 0 0 1 9 8 H4 Z" fill="#A55337"/>
      <path d="M4 9.5 h4 M5 11 h3" stroke="#8B482C" stroke-width=".8"/>
    </symbol>`;
  return defs;
}

/** Patch the room from a fresh view snapshot (no DOM replacement). */
export function patchRoom(nodes: RoomNodes, view: ViewSnapshot, ui: EphemeralState): void {
  const { seated, guests, social, room } = view;
  const stringLayer = nodes.svg.querySelector('.string-layer')!;
  const haloLayer = nodes.svg.querySelector('.halo-layer')!;
  const tokenLayer = nodes.svg.querySelector('.token-layer')!;
  const seatById = seatPositions(room);

  // --- Guest tokens: place cards (stable identity, reparent only on change) ---
  const seatedByGuest = new Map(seated.map((s) => [s.guest, s]));
  const seen = new Set<string>();
  for (const g of guests) {
    seen.add(g.guest);
    let token = nodes.guestTokens.get(g.guest);
    if (!token) {
      token = buildToken(g.guest, g.name, g.traits);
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
    let halo = nodes.halos.get(key);
    if (!line) {
      halo = el('line', { class: 'string-halo', 'data-string-key': key });
      haloLayer.appendChild(halo);
      nodes.halos.set(key, halo);
      line = el('line', { class: 'string', 'data-string-key': key });
      stringLayer.appendChild(line);
      nodes.strings.set(key, line);
    }
    const coords = { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y };
    for (const node of [line, halo!]) {
      node.setAttribute('x1', String(coords.x1));
      node.setAttribute('y1', String(coords.y1));
      node.setAttribute('x2', String(coords.x2));
      node.setAttribute('y2', String(coords.y2));
    }
    const cls = `string string-${e.kind.toLowerCase()}`;
    line.setAttribute('class', cls);
    halo!.setAttribute('class', `string-halo ${haloClassFor(e.kind)}`);
    if (e.kind === 'OWES') line.setAttribute('marker-end', 'url(#arrow-owes)');
    else if (e.kind === 'CRUSH_ON') line.setAttribute('marker-end', 'url(#arrow-crush)');
    else line.removeAttribute('marker-end');
    const involved = ui.selectedGuest === e.a || ui.selectedGuest === e.b;
    line.classList.toggle('dimmed', ui.selectedGuest !== null && !involved);
    line.classList.toggle('highlight', involved);
  }
  for (const [key, line] of nodes.strings) {
    if (!wantStrings.has(key)) {
      line.remove(); nodes.strings.delete(key);
      nodes.halos.get(key)?.remove(); nodes.halos.delete(key);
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

/** Build one folded place-card token with wax seal + trait badge. Nested
 * .token-art carries the visual transform (selected-lift), while the outer
 * <g> keeps the positional transform + hit area — Kimi's important catch. */
function buildToken(id: string, name: string, traits: string[]): SVGGElement {
  const g = el('g', { class: 'guest-token', 'data-guest-id': id, tabindex: '0', role: 'button' });
  // Explicit transparent hit area so the token reliably wins over the seat
  // circle beneath it (the outer <g> itself has no fill geometry).
  g.appendChild(el('rect', {
    class: 'token-hit', x: -CARD_W / 2, y: -CARD_H / 2 - 10,
    width: CARD_W, height: CARD_H + 12, rx: 3,
  }));
  const art = el('g', { class: 'token-art' });
  // Folded place card.
  art.appendChild(el('rect', { class: 'place-card', x: -CARD_W / 2, y: -CARD_H / 2, width: CARD_W, height: CARD_H, rx: 2 }));
  art.appendChild(el('rect', { class: 'place-card-fold', x: -CARD_W / 2, y: -CARD_H / 2, width: CARD_W, height: 3 }));
  art.appendChild(el('circle', { class: 'place-card-pin', cx: 0, cy: -CARD_H / 2 + 1.5, r: 1.5 }));
  // Wax seal (reuses the original circle position, left side).
  art.appendChild(el('circle', { class: 'token-circle', cx: -CARD_W / 2 + 8, cy: 2, r: 6 }));
  // Name / monogram.
  const label = el('text', { class: 'token-label', x: 2, y: 4, 'text-anchor': 'middle' });
  label.textContent = placeName(name);
  art.appendChild(label);
  // Trait badge seal (top-right corner), only the first trait.
  if (traits.length > 0) {
    const t = traits[0]!;
    const use = el('use', {
      class: 'trait-badge', href: `#seal-${sealFor(t)}`,
      x: CARD_W / 2 - 10, y: -CARD_H / 2 - 2, width: 14, height: 14,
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

function placeName(name: string): string {
  const first = name.split(/\s+/)[0] ?? name;
  return first.length <= 8 ? first : initials(name);
}
function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
}
function sealFor(trait: string): string {
  if (trait === 'peacemaker') return 'dove';
  if (trait === 'gossip') return 'grapevine';
  return 'tempest';
}
function haloClassFor(kind: string): string {
  // Halo shares the ribbon's dash pattern so it doesn't erase type distinctions.
  return `halo-${kind.toLowerCase()}`;
}
function roman(tableId: string): string {
  const n = Number(tableId.replace(/^t/, ''));
  const map: Record<string, string> = { 1: 'ONE', 2: 'TWO', 3: 'THREE', 4: 'FOUR', 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT' };
  return map[String(n)] ?? tableId.toUpperCase();
}

/** A small three-leaf floral sprig for the table center. */
function sprig(x: number, y: number): SVGGElement {
  const g = el('g', { class: 'table-sprig' });
  g.appendChild(el('path', { d: `M${x} ${y + 8} Q${x} ${y} ${x} ${y - 8}`, stroke: 'currentColor', 'stroke-width': 1, fill: 'none', class: 'table-sprig-stem' }));
  g.appendChild(el('ellipse', { cx: x - 4, cy: y - 2, rx: 3, ry: 1.6, transform: `rotate(-30 ${x - 4} ${y - 2})` }));
  g.appendChild(el('ellipse', { cx: x + 4, cy: y - 4, rx: 3, ry: 1.6, transform: `rotate(30 ${x + 4} ${y - 4})` }));
  g.appendChild(el('ellipse', { cx: x, cy: y - 7, rx: 2.4, ry: 3 }));
  return g;
}

/**
 * Apply the active cascade beat's spotlight to the STABLE room nodes (only
 * toggles classes). Evidence comes from the incident stored in the graph.
 */
export function patchReception(nodes: RoomNodes, active: Incident | null): void {
  const { svg, strings, halos, guestTokens } = nodes;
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
    halos.get(key)?.classList.toggle('beat-string', lit);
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
