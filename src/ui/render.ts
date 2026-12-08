// Renderer: builds the room's SVG nodes ONCE per level, then PATCHES only the
// attributes/classes that change. This preserves DOM node identity across
// re-renders — the requirement for cascade animation (LOG.md D13, Sol + Kimi).
// Never innerHTML the board: it destroys pointer capture, animation targets,
// and is an injection hazard for planner CSV text.
//
// Layout: a fixed viewBox computed from table coordinates; round tables with
// radial seats; relationship strings on a dedicated layer; guest tokens in
// their own group (stable identity).

import type { ViewSnapshot, EphemeralState } from './controller.js';
import type { Wedding } from '../schema.js';
import type { Incident } from './cascade.js';

const SEAT_R = 20;
const TABLE_R = 66;
const RING = 96;

export interface RoomNodes {
  svg: SVGSVGElement;
  seatEls: Map<string, SVGGElement>;
  strings: Map<string, SVGLineElement>;
  guestTokens: Map<string, SVGGElement>; // guest id -> token element (reparentable)
  selectedGuest: string | null;
}

/** Build all room nodes for a level. Called once per level load. */
export function buildRoom(root: HTMLElement, view: ViewSnapshot): RoomNodes {
  root.textContent = '';
  const { tables, seats, near } = view.room;
  const xs = tables.map((t) => t.x);
  const ys = tables.map((t) => t.y);
  const minX = Math.min(...xs, 0) - 160;
  const minY = Math.min(...ys, 0) - 160;
  const maxX = Math.max(...xs, 0) + 160;
  const maxY = Math.max(...ys, 0) + 160;
  const vb = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  const svg = el('svg', { viewBox: vb, class: 'room', xmlns: 'http://www.w3.org/2000/svg' });
  const defs = el('defs', {});
  defs.innerHTML = `
    <marker id="arrow-owes" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
      <path d="M0,0 L6,3 L0,6 Z" fill="#c88"></path></marker>
    <marker id="arrow-crush" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
      <path d="M0,0 L6,3 L0,6 Z" fill="#88c"></path></marker>`;
  svg.appendChild(defs);

  // Layer order (bottom to top): near links, tables, strings, seats, tokens.
  const nearLayer = el('g', { class: 'near-layer' });
  const tableLayer = el('g', { class: 'table-layer' });
  const stringLayer = el('g', { class: 'string-layer' });
  const seatLayer = el('g', { class: 'seat-layer' });
  const tokenLayer = el('g', { class: 'token-layer' });
  const nearMap = new Map(tables.map((t) => [t.id, t]));
  for (const n of near) {
    const a = nearMap.get(n.a);
    const b = nearMap.get(n.b);
    if (!a || !b) continue;
    nearLayer.appendChild(el('line', {
      x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'near-link',
    }));
  }
  for (const t of tables) {
    tableLayer.appendChild(el('circle', { cx: t.x, cy: t.y, r: TABLE_R, class: 'table', 'data-table-id': t.id }));
    const label = el('text', { x: t.x, y: t.y - TABLE_R - 10, 'text-anchor': 'middle', class: 'table-label' });
    label.textContent = t.name;
    tableLayer.appendChild(label);
  }
  svg.append(nearLayer, tableLayer, stringLayer, seatLayer, tokenLayer);

  // One <g data-seat-id> per seat, with a circle + a text label placeholder.
  const seatEls = new Map<string, SVGGElement>();
  const seatById = new Map<string, { x: number; y: number }>();
  for (const s of seats) {
    const t = nearMap.get(s.table);
    if (!t) continue;
    const angle = (s.idx / Math.max(1, countSeats(seats, s.table))) * 2 * Math.PI - Math.PI / 2;
    const x = t.x + RING * Math.cos(angle);
    const y = t.y + RING * Math.sin(angle);
    seatById.set(s.id, { x, y });
    const g = el('g', { class: 'seat', 'data-seat-id': s.id, tabindex: '0', role: 'button' });
    g.appendChild(el('circle', { cx: x, cy: y, r: SEAT_R, class: 'seat-circle' }));
    const txt = el('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'seat-label' });
    txt.textContent = '';
    g.appendChild(txt);
    seatLayer.appendChild(g);
    seatEls.set(s.id, g);
  }

  root.appendChild(svg);
  return {
    svg, seatEls,
    strings: new Map(),
    guestTokens: new Map(),
    selectedGuest: null,
  };
}

/** Patch the room from a fresh view snapshot (no DOM replacement). */
export function patchRoom(nodes: RoomNodes, view: ViewSnapshot, ui: EphemeralState): void {
  const { seated, guests, social, room } = view;
  const stringLayer = nodes.svg.querySelector('.string-layer')!;
  const tokenLayer = nodes.svg.querySelector('.token-layer')!;
  const seatById = seatPositions(room);

  // --- Guest tokens: create once, then reparent to the correct seat / lobby ---
  // We keep a token element per guest (stable identity). New guests (level
  // change) get new tokens; removed ones are detached.
  const seatedByGuest = new Map(seated.map((s) => [s.guest, s]));
  const seen = new Set<string>();
  for (const g of guests) {
    seen.add(g.guest);
    let token = nodes.guestTokens.get(g.guest);
    if (!token) {
      token = el('g', { class: 'guest-token', 'data-guest-id': g.guest, tabindex: '0', role: 'button' });
      token.appendChild(el('circle', { cx: 0, cy: 0, r: SEAT_R - 4, class: 'token-circle' }));
      const initial = el('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'token-label' });
      initial.textContent = initials(g.name);
      token.appendChild(initial);
      nodes.guestTokens.set(g.guest, token);
    }
    const s = seatedByGuest.get(g.guest);
    if (s) {
      // Seated: an SVG token in the room (stable identity, reparent only on change).
      const pos = seatById.get(s.seat);
      if (pos) token.setAttribute('transform', `translate(${pos.x},${pos.y})`);
      // Tag the token with its seat so a click on the token ALSO resolves to a
      // seat id (tap-to-seat / swap). Without this the token intercepts clicks
      // meant for the seat circle beneath it.
      token.setAttribute('data-seat-id', s.seat);
      token.classList.remove('in-lobby');
      token.classList.add('seated');
      if (token.parentNode !== tokenLayer) tokenLayer.appendChild(token);
      token.classList.toggle('selected', ui.selectedGuest === g.guest);
    } else {
      token.removeAttribute('data-seat-id');
      // Lobby: owned by the HTML lobby list (draggable chips), NOT the SVG.
      token.remove();
    }
  }
  for (const [id, token] of nodes.guestTokens) {
    if (!seen.has(id)) { token.remove(); nodes.guestTokens.delete(id); }
  }

  // --- Relationship strings: one per (a,b,kind), keyed for stable identity ---
  const guestSeat = new Map(seated.map((s) => [s.guest, s.seat]));
  const wantStrings = new Set<string>();
  for (const e of social) {
    const sa = guestSeat.get(e.a);
    const sb = guestSeat.get(e.b);
    if (!sa || !sb) continue; // only draw strings between seated guests
    const key = stringKey(e.a, e.b, e.kind);
    wantStrings.add(key);
    const pa = seatById.get(sa);
    const pb = seatById.get(sb);
    if (!pa || !pb) continue;
    let line = nodes.strings.get(key);
    if (!line) {
      line = el('line', { class: 'string', 'data-string-key': key });
      stringLayer.appendChild(line);
      nodes.strings.set(key, line);
    }
    line.setAttribute('x1', String(pa.x));
    line.setAttribute('y1', String(pa.y));
    line.setAttribute('x2', String(pb.x));
    line.setAttribute('y2', String(pb.y));
    line.setAttribute('class', `string string-${e.kind.toLowerCase()}`);
    if (e.kind === 'OWES') line.setAttribute('marker-end', 'url(#arrow-owes)');
    else if (e.kind === 'CRUSH_ON') line.setAttribute('marker-end', 'url(#arrow-crush)');
    else line.removeAttribute('marker-end');
    const involved = ui.selectedGuest === e.a || ui.selectedGuest === e.b;
    line.classList.toggle('dimmed', ui.selectedGuest !== null && !involved);
    line.classList.toggle('highlight', involved);
  }
  for (const [key, line] of nodes.strings) {
    if (!wantStrings.has(key)) { line.remove(); nodes.strings.delete(key); }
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

/**
 * Apply the active cascade beat's spotlight to the STABLE room nodes. Called
 * after patchRoom each render; it only toggles classes, so DOM identity (and
 * any in-flight CSS/WAAPI animation) survives. Evidence comes from the
 * incident stored in the graph — never guessed here (Sol + Kimi advice).
 */
export function patchReception(nodes: RoomNodes, active: Incident | null): void {
  const { svg, strings, guestTokens } = nodes;
  svg.classList.toggle('reception-active', active !== null);

  // Tables: highlight the incident's table.
  const tableLayer = svg.querySelector('.table-layer');
  if (tableLayer) {
    for (const child of Array.from(tableLayer.children)) {
      // table circles + labels are interleaved; the label text holds the name.
      // We match by the incident tbl id via the seat data instead — but circles
      // have no id, so tag them at build time (see buildRoom: data-table-id).
      child.classList.remove('active-table');
    }
    if (active) {
      const activeCircle = tableLayer.querySelector(`[data-table-id="${active.tbl}"]`);
      activeCircle?.classList.add('active-table');
    }
  }

  // Guest tokens: light the involved guests.
  const involved = new Set(active?.involved ?? []);
  for (const [id, token] of guestTokens) {
    token.classList.toggle('beat-guest', active !== null && involved.has(id));
  }

  // Relationship strings: light the responsible one(s) for the beat. For a
  // wave-0 spark, the FEUDS_WITH/EX_OF/OWES string between a and b; for later
  // waves, the string that links the joiner to the cause is approximated by
  // any string touching an involved guest (still evidence-driven: involved[]).
  for (const [key, line] of strings) {
    let lit = false;
    if (active) {
      const [a, b] = key.split('|');
      if (active.wave === 0) {
        lit = (a === active.a && b === active.b) || (a === active.b && b === active.a);
      } else {
        lit = active.involved.some((g) => a === g || b === g);
      }
    }
    line.classList.toggle('beat-string', lit);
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
export function nearestSeat(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  hitRadiusCssPx = 44,
): string | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const local = pt.matrixTransform(ctm.inverse());
  let best: { id: string; d: number } | null = null;
  const ctmScale = Math.hypot(ctm.a, ctm.b) || 1;
  const radiusSvg = hitRadiusCssPx / ctmScale;
  for (const el of svg.querySelectorAll<SVGGElement>('[data-seat-id]')) {
    const circle = el.querySelector('circle');
    if (!circle) continue;
    const cx = Number(circle.getAttribute('cx'));
    const cy = Number(circle.getAttribute('cy'));
    const d = Math.hypot(local.x - cx, local.y - cy);
    const id = String(el.getAttribute('data-seat-id'));
    if (d <= radiusSvg && (!best || d < best.d || (d === best.d && id < best.id))) {
      best = { id, d };
    }
  }
  return best?.id ?? null;
}

function stringKey(a: string, b: string, kind: string): string {
  const undirected = !['OWES', 'CRUSH_ON'].includes(kind);
  const [x, y] = undirected && a > b ? [b, a] : [a, b];
  return `${x}|${y}|${kind}`;
}

function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
}

function countSeats(seats: { table: string }[], table: string): number {
  return seats.filter((s) => s.table === table).length;
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

export function levelLabel(w: Wedding): string {
  return `${w.name} — ${w.guests.length} guests`;
}
