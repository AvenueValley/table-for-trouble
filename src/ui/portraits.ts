// Procedural character portraits: "toy busts".
//
// Every guest gets a face, generated at runtime from their name (so the same
// name is always the same person, on every level) — no image assets, no
// network. Each portrait is a round framed bust built from a small set of
// bold parts, in the same ink-outline style as the rest of the board:
// skin tone, face shape, hairstyle + colour, eyes, brows, mouth, facial hair,
// glasses, earrings, a flower or hat, and a collar in their party's colour.
//
// The mood comes from the guest's trait, so the face tells you something the
// rules care about: Hotheads frown, Peacemakers smile, Correspondents smirk.
//
// portraitMarkup() is a PURE function (string in, SVG markup out), so it is
// deterministic and testable headlessly. Colours that must follow the theme
// are CSS classes (see .pt-* in style.css); only skin/hair/hat tones are
// inline custom properties.
//
// Facial hair follows a gender cue read from the NAME (gen.ts genderCue): a
// feminine name never gets a beard/mustache, a masculine name may, and an
// ambiguous name may get either (the small intentional bit of ambiguity). The
// bride/groom "side" is a wedding-side/party-colour flag, NOT gender, so it is
// never used to decide facial hair.

import { genderCue } from '../gen.js';

const SKIN = ['#FBE0C8', '#F3CBA5', '#E3AE86', '#C68D66', '#9A6B4B', '#6F4B34'];
const HAIR = ['#2A1B18', '#4B2F21', '#7B4B2C', '#B5642F', '#DCC08A', '#EBDDB8', '#A3A3A3', '#EFECE6'];
const DYED = ['#C65B8F', '#5F86B8', '#2E9E6B'];
const HATS = ['#D43D6B', '#F2B632', '#4AA8DD', '#2E9E6B', '#3B2330'];
const HAIR_STYLES = ['short', 'side', 'curly', 'bald', 'bun', 'bob', 'long', 'afro', 'pony', 'spiky', 'beanie'] as const;
const FACE_SHAPES = [
  { rx: 8.6, ry: 9.6 },
  { rx: 9.2, ry: 9.0 },
  { rx: 8.0, ry: 10.0 },
] as const;

/** The 40x40 box the portrait is drawn in. */
export const PORTRAIT_SIZE = 40;

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hair = (d: string) => `<path class="pt-hair pt-line mid" d="${d}"/>`;

function hairParts(style: string): { back: string; front: string } {
  const cap = hair('M11.4 16.5 Q10.8 6.8 20 6.6 Q29.2 6.8 28.6 16.5 Q27 11.2 20 11.2 Q13 11.2 11.4 16.5 Z');
  switch (style) {
    case 'side':
      return { back: '', front: hair('M11.2 17 Q10.4 6.4 20 6.4 Q29.6 6.4 28.8 17 Q27.4 10.4 17.5 9.6 Q13 11 11.2 17 Z') };
    case 'curly': {
      const curls = [[12.6, 11.5, 3], [15.6, 8.2, 3.2], [20, 7, 3.3], [24.4, 8.2, 3.2], [27.4, 11.5, 3], [11.6, 15, 2.4], [28.4, 15, 2.4]];
      return {
        back: '',
        front: curls.map(([x, y, r]) => `<circle class="pt-hair pt-line mid" cx="${x}" cy="${y}" r="${r}"/>`).join(''),
      };
    }
    case 'bald':
      return { back: '', front: '' };
    case 'bun':
      return {
        back: '<circle class="pt-hair pt-line mid" cx="20" cy="5.6" r="3.8"/>',
        front: hair('M11.6 15.5 Q11 7.6 20 7.4 Q29 7.6 28.4 15.5 Q26.5 11.6 20 11.6 Q13.5 11.6 11.6 15.5 Z'),
      };
    case 'bob':
      return {
        back: hair('M9.8 14 Q8.2 24 11.5 26.2 L28.5 26.2 Q31.8 24 30.2 14 Z'),
        front: hair('M11.2 16 Q11 7 20 7 Q29 7 28.8 16 Q26 11.4 20 12 Q14 11.4 11.2 16 Z'),
      };
    case 'long':
      return {
        // The lower edge follows the frame's arc, so no clip path is needed.
        back: hair('M9.6 14 Q7.6 24 4.8 31.1 A19 19 0 0 0 35.2 31.1 Q32.4 24 30.4 14 Z'),
        front: hair('M11.2 17 Q10.8 6.6 20 6.6 Q29.2 6.6 28.8 17 Q26.5 10.5 20 9.4 Q13.5 10.5 11.2 17 Z'),
      };
    case 'afro':
      return {
        back: '<circle class="pt-hair pt-line mid" cx="20" cy="13.6" r="12.2"/>',
        front: hair('M11.8 14 Q12.4 8.6 20 8.4 Q27.6 8.6 28.2 14 Q26 10.8 20 10.6 Q14 10.8 11.8 14 Z'),
      };
    case 'pony':
      return {
        back: '<ellipse class="pt-hair pt-line mid" cx="30" cy="15.5" rx="2.3" ry="4.6"/>',
        front: hair('M11.2 17 Q10.4 6.4 20 6.4 Q29.6 6.4 28.8 17 Q27.4 10.4 17.5 9.6 Q13 11 11.2 17 Z'),
      };
    case 'spiky':
      return {
        back: '',
        front: hair('M11.2 16 L12 9 L14.4 11.4 L16.4 6.6 L18.8 10 L20.6 5.8 L22.8 10 L25.4 6.8 L27 11.2 L28.8 9 L28.8 16 Q26.5 12 20 12 Q13.5 12 11.2 16 Z'),
      };
    case 'beanie':
      return {
        back: '',
        front: '<path class="pt-hat pt-line mid" d="M10.9 14.6 Q11 5.6 20 5.6 Q29 5.6 29.1 14.6 Z"/>'
          + '<path class="pt-hat2 pt-line thin" d="M10.7 12.4 Q20 10.2 29.3 12.4 L29.1 15 Q20 12.8 10.9 15 Z"/>',
      };
    default:
      return { back: '', front: cap };
  }
}

/**
 * The inner SVG markup for one portrait, drawn in a 40x40 box. Wrap it in
 * `<svg viewBox="0 0 40 40">` (HTML) or place it in a `<g>` (the board).
 */
export function portraitMarkup(seed: string, side: string, traits: readonly string[] = []): string {
  const r = mulberry32(fnv1a(seed));
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const chance = (p: number) => r() < p;
  const party = side === 'groom' ? 'groom' : 'bride';

  const skin = pick(SKIN);
  const hairColor = chance(0.12) ? pick(DYED) : pick(HAIR);
  const hat = pick(HATS);
  const shape = pick(FACE_SHAPES);
  const style = pick(HAIR_STYLES);
  const parts = hairParts(style);

  const tempest = traits.includes('hothead');
  const dove = traits.includes('peacemaker');
  const grapevine = traits.includes('gossip');

  // --- hair on the far side of the head ---
  let out = `<g class="pt" style="--skin:${skin};--hair:${hairColor};--hat:${hat};--hat2:${hat === '#3B2330' ? '#F2B632' : '#FFFDF6'}">`;
  out += `<circle class="pt-bg side-${party}" cx="20" cy="20" r="19"/>`;
  out += parts.back;

  // --- shoulders, neck, collar ---
  out += '<path class="pt-top pt-line mid side-' + party + '" d="M15.2 28.2 Q9 29.4 3.6 29.6 A19 19 0 0 0 36.4 29.6 Q31 29.4 24.8 28.2 Z"/>';
  out += '<path class="pt-skin pt-line thin" d="M17 23.5 h6 v5.2 q-3 1.6 -6 0 Z"/>';
  const collar = r();
  if (party === 'groom') {
    out += '<path class="pt-shirt pt-line thin" d="M15.2 28.2 L20 33.4 L24.8 28.2 Z"/>';
    if (collar < 0.45) out += '<path class="pt-tie pt-line thin" d="M19 31.2 h2 l0.9 4.4 h-3.8 Z"/>';
    else if (collar < 0.8) out += '<path class="pt-tie pt-line thin" d="M16.4 29.8 L20 31.4 L16.4 33 Z M23.6 29.8 L20 31.4 L23.6 33 Z"/><circle class="pt-tie" cx="20" cy="31.4" r="1"/>';
  } else {
    out += '<path class="pt-skin pt-line thin" d="M15.4 28.3 Q20 33.6 24.6 28.3 Z"/>';
    if (collar < 0.5) out += '<path class="pt-stroke gold" d="M16.4 29.4 Q20 33 23.6 29.4"/>';
  }

  // --- ears + head ---
  out += '<circle class="pt-skin pt-line thin" cx="11.5" cy="18.5" r="1.9"/><circle class="pt-skin pt-line thin" cx="28.5" cy="18.5" r="1.9"/>';
  out += `<ellipse class="pt-skin pt-line bold" cx="20" cy="17.5" rx="${shape.rx}" ry="${shape.ry}"/>`;

  // --- facial hair (congruent with the name's gender cue) ---
  const cue = genderCue(seed);
  const canBeard = cue !== 'fem';
  const facial = r();
  const bearded = canBeard && facial < 0.2 && style !== 'long' && style !== 'bob';
  if (bearded) out += hair('M12.4 20 Q12.6 26.8 20 27.2 Q27.4 26.8 27.6 20 Q25.6 23.6 20 24 Q14.4 23.6 12.4 20 Z');
  const mustache = canBeard && !bearded && facial < 0.34;
  if (mustache) out += hair('M15.4 21.4 Q20 19.4 24.6 21.4 Q22.4 22.6 20 21.8 Q17.6 22.6 15.4 21.4 Z');

  // --- hair on the near side ---
  out += parts.front;

  // --- brows: the trait shows here first ---
  if (tempest) out += '<path class="pt-stroke" d="M14.2 14.2 L17.8 15.6 M22.2 15.6 L25.8 14.2"/>';
  else if (grapevine) out += '<path class="pt-stroke" d="M14.4 15 L17.6 14.7 M22.4 13.9 L25.8 14.4"/>';
  else if (dove) out += '<path class="pt-stroke" d="M14.2 15.1 L17.6 14.5 M22.4 14.5 L25.8 15.1"/>';
  else out += '<path class="pt-stroke" d="M14.4 14.9 L17.6 14.5 M22.4 14.5 L25.6 14.9"/>';

  // --- eyes ---
  const eyeStyle = r();
  let mouth: string;
  if (tempest) mouth = chance(0.6) ? 'frown' : 'flat';
  else if (dove) mouth = 'smile';
  else if (grapevine) mouth = 'smirk';
  else mouth = pick(['smile', 'smile', 'flat', 'smirk', 'open']);
  const happyEyes = eyeStyle < 0.2 && mouth === 'smile';
  if (happyEyes) out += '<path class="pt-stroke" d="M15.2 17.9 Q16.4 16.3 17.6 17.9 M22.4 17.9 Q23.6 16.3 24.8 17.9"/>';
  else if (eyeStyle < 0.55) out += '<circle class="pt-eye" cx="16.4" cy="17.7" r="1.45"/><circle class="pt-eye" cx="23.6" cy="17.7" r="1.45"/>';
  else out += '<ellipse class="pt-eye" cx="16.4" cy="17.7" rx="1.25" ry="1.75"/><ellipse class="pt-eye" cx="23.6" cy="17.7" rx="1.25" ry="1.75"/>';

  // --- glasses ---
  if (chance(0.28)) {
    if (chance(0.6)) out += '<circle class="pt-lens" cx="16.4" cy="17.7" r="2.7"/><circle class="pt-lens" cx="23.6" cy="17.7" r="2.7"/><path class="pt-stroke thin" d="M19.1 17.5 H20.9"/>';
    else out += '<rect class="pt-lens" x="13.5" y="15.3" width="5.8" height="4.8" rx="1.1"/><rect class="pt-lens" x="20.7" y="15.3" width="5.8" height="4.8" rx="1.1"/><path class="pt-stroke thin" d="M19.3 17.3 H20.7"/>';
  }

  // --- cheeks + mouth ---
  if (chance(0.55)) out += '<circle class="pt-blush" cx="14.6" cy="20.7" r="1.5"/><circle class="pt-blush" cx="25.4" cy="20.7" r="1.5"/>';
  if (mouth === 'smile') out += '<path class="pt-stroke" d="M17.2 21.8 Q20 24.2 22.8 21.8"/>';
  else if (mouth === 'frown') out += '<path class="pt-stroke" d="M17.2 23.4 Q20 21.4 22.8 23.4"/>';
  else if (mouth === 'smirk') out += '<path class="pt-stroke" d="M17.2 22.4 Q20.6 23.9 23.4 21.2"/>';
  else if (mouth === 'open') out += '<ellipse class="pt-eye" cx="20" cy="22.9" rx="1.7" ry="1.4"/>';
  else out += '<path class="pt-stroke" d="M17.6 22.6 H22.4"/>';

  // --- finishing touches ---
  if (!bearded && chance(0.3)) out += '<circle class="pt-gold" cx="11.3" cy="21.4" r="1.05"/><circle class="pt-gold" cx="28.7" cy="21.4" r="1.05"/>';
  if (style !== 'beanie' && style !== 'bald' && chance(0.16)) {
    const fx = 27.2, fy = 9.8;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * Math.PI - Math.PI / 2;
      out += `<circle class="pt-flower" cx="${(fx + 1.7 * Math.cos(a)).toFixed(2)}" cy="${(fy + 1.7 * Math.sin(a)).toFixed(2)}" r="1.25"/>`;
    }
    out += `<circle class="pt-gold" cx="${fx}" cy="${fy}" r="1"/>`;
  }
  out += '<circle class="pt-frame" cx="20" cy="20" r="19"/>';
  out += '</g>';
  return out;
}

/** A standalone <svg> element (for HTML: drag ghost, beat cards). */
export function portraitSvg(seed: string, side: string, traits: readonly string[], className = ''): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${PORTRAIT_SIZE} ${PORTRAIT_SIZE}`);
  svg.setAttribute('class', `pt-svg ${className}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = portraitMarkup(seed, side, traits);
  return svg;
}
