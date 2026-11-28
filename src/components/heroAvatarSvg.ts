import type { HeroDef } from '../shared/heroes';

// Draws a QLove hero/villain as a 100×100 comic-style SVG bust: thick ink outlines, cel
// shading, glowing eyes and a burst background. Pure string building — no assets, no network.

const INK = '#15111C';
const OUT = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;

function clamp(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/** Lighten (amt > 0) or darken (amt < 0) a #RRGGBB color. */
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (amt >= 0) {
    r += (255 - r) * amt;
    g += (255 - g) * amt;
    b += (255 - b) * amt;
  } else {
    r *= 1 + amt;
    g *= 1 + amt;
    b *= 1 + amt;
  }
  return `#${((clamp(r) << 16) | (clamp(g) << 8) | clamp(b)).toString(16).padStart(6, '0')}`;
}

function emblemSvg(kind: HeroDef['emblem'], color: string, suit: string): string {
  const badge = `<circle cx="50" cy="90" r="9.5" fill="${shade(suit, -0.35)}" ${OUT}/>`;
  let icon = '';
  switch (kind) {
    case 'star':
      icon = `<polygon fill="${color}" points="50,83 52.1,87.9 57.4,88.3 53.3,91.7 54.6,96.8 50,94 45.4,96.8 46.7,91.7 42.6,88.3 47.9,87.9"/>`;
      break;
    case 'bolt':
      icon = `<polygon fill="${color}" points="52,82 45,91.5 49.5,91.5 47.5,98 55.5,88 51,88 53.5,82"/>`;
      break;
    case 'moon':
      icon = `<path fill="${color}" d="M53.5 83.5 A7 7 0 1 0 53.5 96.5 A5.5 5.5 0 1 1 53.5 83.5Z"/>`;
      break;
    case 'shield':
      icon = `<circle cx="50" cy="90" r="6" fill="none" stroke="${color}" stroke-width="2.2"/><circle cx="50" cy="90" r="2.2" fill="${color}"/>`;
      break;
    case 'flame':
      icon = `<path fill="${color}" d="M50 82 C55 87 56 90.5 53.5 94.5 C52 97 48 97 46.5 94.5 C44 91 46.5 87.5 48.3 86 C48.3 88.5 50 89.3 51 88.4 C51.8 86 50.4 84.2 50 82Z"/>`;
      break;
    case 'leaf':
      icon = `<path fill="${color}" d="M44.5 95.5 C44.5 87 50 83 57 83 C57 91 51.5 96 44.5 95.5Z"/>`;
      break;
    case 'wave':
      icon = `<path d="M43 91 Q46.5 86 50 91 T57 91" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>`;
      break;
    case 'diamond':
      icon = `<polygon fill="${color}" points="50,82.5 56,90 50,97.5 44,90"/>`;
      break;
    case 'gear':
      icon = `<circle cx="50" cy="90" r="5.2" fill="none" stroke="${color}" stroke-width="2.6" stroke-dasharray="2.6 1.4"/><circle cx="50" cy="90" r="1.8" fill="${color}"/>`;
      break;
    case 'spark':
      icon = `<path fill="${color}" d="M50 82.5 L51.8 88.2 L57.5 90 L51.8 91.8 L50 97.5 L48.2 91.8 L42.5 90 L48.2 88.2Z"/>`;
      break;
  }
  return badge + icon;
}

function hairBack(h: NonNullable<HeroDef['hair']>): string {
  const f = `fill="${h.color}" ${OUT}`;
  switch (h.style) {
    case 'long':
      return `<path ${f} d="M30 42 Q26 70 36 75 L64 75 Q74 70 70 42 Z"/>`;
    case 'ponytail':
      return `<path ${f} d="M63 32 Q83 38 76 66 Q71 55 64 47 Z"/>`;
    case 'bob':
      return `<path ${f} d="M30 44 Q28 64 36 64 L64 64 Q72 64 70 44 Z"/>`;
    case 'wavy':
      return `<path ${f} d="M30 42 Q22 56 28 66 Q24 73 33 77 L67 77 Q76 73 72 66 Q78 56 70 42 Z"/>`;
    case 'buns':
      return `<circle cx="32" cy="24" r="9" ${f}/><circle cx="68" cy="24" r="9" ${f}/>`;
    default:
      return '';
  }
}

function hairFront(h: NonNullable<HeroDef['hair']>): string {
  const f = `fill="${h.color}" ${OUT}`;
  const shine = `fill="none" stroke="${shade(h.color, 0.45)}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"`;
  switch (h.style) {
    case 'spiky':
      return `<path ${f} d="M31 41 L34 23 L39.5 30 L43.5 17 L50 27 L56.5 17 L60.5 30 L66 23 L69 41 Q50 30 31 41Z"/><path ${shine} d="M41 28 L44 21"/>`;
    case 'flame':
      return `<path ${f} d="M31 41 L32 19 L38.5 27 L42 10 L50 22 L58 10 L61.5 27 L68 19 L69 41 Q50 30 31 41Z"/><path fill="#FDE047" d="M42 32 L45 21 L50 28 L55 21 L58 32 Q50 28 42 32Z"/>`;
    case 'mohawk':
      return `<path ${f} d="M43 31 L41.5 9 L47 16 L50 5 L53 16 L58.5 9 L57 31 Q50 28 43 31Z"/><path ${shine} d="M47 14 L48.5 22"/>`;
    case 'bob':
      return `<path ${f} d="M31 43 Q30 20 50 21 Q70 20 69 43 Q68 34 60 32 L57 36.5 L53 31 L48 36.5 L44 31 Q35 33 31 43Z"/><path ${shine} d="M38 26 Q44 23 50 23.5"/>`;
    default:
      return `<path ${f} d="M31 42 Q31 20 50 21 Q69 20 69 42 Q62 30 50 31 Q38 30 31 42Z"/><path ${shine} d="M38 26 Q44 23 51 23.5"/>`;
  }
}

function eyesSvg(d: HeroDef, masked: boolean): string {
  const glow = d.eyes === 'glow' || masked;
  if (glow) {
    const c = d.eyeColor ?? '#FFFFFF';
    // glowing slits with a soft halo
    return `<g filter="url(#glow)"><path d="M37.5 43.5 Q42 40 46.5 43.5 Q42 46 37.5 43.5Z" fill="${c}"/><path d="M53.5 43.5 Q58 40 62.5 43.5 Q58 46 53.5 43.5Z" fill="${c}"/></g>`;
  }
  const iris = d.eyeColor ?? '#5B3A29';
  const eye = (cx: number) =>
    `<ellipse cx="${cx}" cy="43.6" rx="3.9" ry="3.3" fill="#FFFFFF" stroke="${INK}" stroke-width="1.2"/>` +
    `<circle cx="${cx + 0.4}" cy="43.9" r="2.3" fill="${iris}"/>` +
    `<circle cx="${cx + 0.4}" cy="43.9" r="1.2" fill="${INK}"/>` +
    `<circle cx="${cx + 1.3}" cy="42.8" r="0.8" fill="#FFFFFF"/>`;
  return eye(42) + eye(58);
}

function browsSvg(kind: HeroDef['brows'], color: string): string {
  if (kind === 'none') return '';
  if (kind === 'sly') {
    return `<path d="M35.5 36.5 L46.5 39.5" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/><path d="M64.5 36.5 L53.5 39.5" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  return `<path d="M36.5 37.6 Q41.5 35 46 37.2" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/><path d="M54 37.2 Q58.5 35 63.5 37.6" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
}

function mouthSvg(kind: HeroDef['mouth'], lipColor?: string): string {
  const c = lipColor ?? INK;
  const w = lipColor ? 2.8 : 2.1;
  switch (kind) {
    case 'smile':
      return `<path d="M43.5 54 Q50 60 56.5 54" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    case 'smirk':
      return `<path d="M44 55.6 Q51 58 57 52.4" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    case 'grin':
      return `<path d="M38.5 51.5 Q50 65 61.5 51.5 Q50 55.5 38.5 51.5Z" fill="#FFFFFF" ${OUT}/><path d="M44.5 54 L44.5 57.4 M50 54.6 L50 59 M55.5 54 L55.5 57.4" stroke="${INK}" stroke-width="1"/>`;
    case 'neutral':
      return `<path d="M45 55.2 Q50 56.2 55 55.2" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
}

export function heroAvatarSvg(d: HeroDef, background: string): string {
  const coveredHead = d.headgear === 'cowl' || d.headgear === 'helmet';
  const browColor = d.hair ? shade(d.hair.color, -0.35) : INK;
  const p: string[] = [];

  p.push(`<defs>
<radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${shade(background, 0.35)}"/><stop offset="1" stop-color="${shade(background, -0.35)}"/></radialGradient>
<clipPath id="head"><ellipse cx="50" cy="44" rx="17.5" ry="19.5"/></clipPath>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`);

  // comic burst background
  p.push(`<rect width="100" height="100" fill="url(#bg)"/>`);
  const rays: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a1 = (i / 16) * Math.PI * 2;
    const a2 = a1 + Math.PI / 32;
    rays.push(
      `M50 40 L${(50 + Math.cos(a1) * 90).toFixed(1)} ${(40 + Math.sin(a1) * 90).toFixed(1)} L${(50 + Math.cos(a2) * 90).toFixed(1)} ${(40 + Math.sin(a2) * 90).toFixed(1)}Z`
    );
  }
  p.push(`<path d="${rays.join('')}" fill="#FFFFFF" opacity="0.09"/>`);

  // Zoom in so the face fills the frame (reads well even at 32px).
  p.push(`<g transform="translate(-11 -3) scale(1.22)">`);

  if (d.cape) p.push(`<path fill="${d.cape}" ${OUT} d="M11 104 L19 70 Q50 55 81 70 L89 104 Z"/>`);
  if (d.headgear === 'hood') p.push(`<path fill="${d.headgearColor}" ${OUT} d="M26 76 Q22 15 50 15 Q78 15 74 76 Z"/>`);
  if (d.hair && !coveredHead) p.push(hairBack(d.hair));

  // body, collar, emblem
  p.push(`<path fill="${d.suit}" ${OUT} d="M19 104 Q20 75 50 72.5 Q80 75 81 104 Z"/>`);
  p.push(`<path fill="${shade(d.suit, -0.25)}" d="M50 72.5 Q80 75 81 104 L64 104 Q66 82 50 78Z" opacity="0.6"/>`);
  p.push(`<path d="M37.5 74 L50 84 L62.5 74" fill="none" stroke="${d.accent}" stroke-width="3.2" stroke-linejoin="round"/>`);
  p.push(emblemSvg(d.emblem, d.accent, d.suit));

  // neck, ears, head
  const neck = coveredHead ? d.headgearColor! : d.skin;
  p.push(`<path fill="${neck}" ${OUT} d="M44 57 L44 72 Q50 75 56 72 L56 57 Z"/>`);
  p.push(`<path fill="${shade(neck, -0.2)}" d="M44 62 Q50 66 56 62 L56 59 L44 59Z" opacity="0.7"/>`);
  if (!coveredHead && d.headgear !== 'hood') {
    p.push(`<ellipse cx="32.5" cy="46" rx="3" ry="4.2" fill="${d.skin}" ${OUT}/><ellipse cx="67.5" cy="46" rx="3" ry="4.2" fill="${d.skin}" ${OUT}/>`);
  }
  p.push(`<ellipse cx="50" cy="44" rx="17.5" ry="19.5" fill="${d.skin}" ${OUT}/>`);
  // cel shading + rim light on the face
  p.push(`<g clip-path="url(#head)"><ellipse cx="60" cy="47" rx="12" ry="20" fill="${shade(d.skin, -0.22)}" opacity="0.55"/><path d="M36 34 Q38 28 44 26" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/></g>`);

  if (d.headgear === 'helmet') {
    p.push(`<path fill="${d.headgearColor}" ${OUT} d="M30.5 47 Q29.5 20.5 50 20 Q70.5 20.5 69.5 47 L69.5 59 Q60 65.5 50 65.5 Q40 65.5 30.5 59 Z"/>`);
    p.push(`<path fill="${shade(d.headgearColor!, -0.25)}" d="M58 22 Q70 26 69.5 47 L69.5 59 Q65 62 60 63.5 Q66 45 58 22Z" opacity="0.7"/>`);
    p.push(`<rect x="34.5" y="38.5" width="31" height="10" rx="5" fill="#0B1220" ${OUT}/>`);
    p.push(`<rect x="38" y="42" width="24" height="3" rx="1.5" fill="${d.eyeColor ?? '#7DD3FC'}" filter="url(#glow)"/>`);
  } else if (d.headgear === 'cowl') {
    p.push(`<path fill="${d.headgearColor}" ${OUT} d="M31.5 49 Q29.5 20 50 20 Q70.5 20 68.5 49 L66.5 53 Q58.5 47.5 50 50.5 Q41.5 47.5 33.5 53 Z"/>`);
    p.push(`<path d="M37 27 Q42 23 48 22.5" fill="none" stroke="${shade(d.headgearColor!, 0.35)}" stroke-width="1.6" stroke-linecap="round"/>`);
  }

  if (d.hair && !coveredHead) p.push(hairFront(d.hair));
  if (d.headgear === 'hood') {
    p.push(`<path fill="none" stroke="${shade(d.headgearColor!, -0.2)}" stroke-width="5.5" d="M30.5 62 Q27.5 23 50 22 Q72.5 23 69.5 62"/>`);
    p.push(`<path fill="none" stroke="${INK}" stroke-width="1.5" d="M27.8 62 Q25 20 50 19.3 Q75 20 72.2 62"/>`);
  }
  if (d.headgear === 'crown') {
    p.push(`<path fill="${d.headgearColor}" ${OUT} d="M33.5 30 L35.5 15 L42 24.5 L50 10 L58 24.5 L64.5 15 L66.5 30 Q50 25 33.5 30Z"/><circle cx="50" cy="21" r="1.8" fill="#FFFFFF"/>`);
  }
  if (d.headgear === 'tiara') {
    p.push(`<path fill="${d.headgearColor}" ${OUT} d="M39 26 L42 19 L45.5 23.5 L50 14.5 L54.5 23.5 L58 19 L61 26 Q50 23 39 26Z"/><circle cx="50" cy="21" r="1.7" fill="#F472B6"/>`);
  }

  // face
  const masked = d.mask === 'domino' || coveredHead;
  if (d.mask === 'domino') {
    p.push(`<path fill="${d.maskColor}" ${OUT} d="M32.5 40 Q41 34 50 39.5 Q59 34 67.5 40 L67.5 46.8 Q58.5 50.5 50 45.8 Q41.5 50.5 32.5 46.8 Z"/>`);
  }
  if (d.headgear !== 'helmet') {
    p.push(eyesSvg(d, masked));
    if (!coveredHead) p.push(browsSvg(d.brows, browColor));
    if (d.lashes) {
      p.push(`<path d="M37.8 42.2 L35 40.4 M38.6 40.8 L36.6 38.6 M62.2 42.2 L65 40.4 M61.4 40.8 L63.4 38.6" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`);
    }
    // nose + cheeks
    p.push(`<path d="M50.5 45.5 Q48.6 50 50.8 50.6" fill="none" stroke="${shade(d.skin, -0.35)}" stroke-width="1.4" stroke-linecap="round"/>`);
    if (!coveredHead) {
      p.push(`<ellipse cx="39.5" cy="50.5" rx="3" ry="1.8" fill="#F43F5E" opacity="0.18"/><ellipse cx="60.5" cy="50.5" rx="3" ry="1.8" fill="#F43F5E" opacity="0.18"/>`);
    }
  }
  if (d.extra === 'monocle') {
    p.push(`<circle cx="58" cy="43.6" r="5.4" fill="#FFFFFF" fill-opacity="0.12" stroke="#FCD34D" stroke-width="1.8"/><path d="M63.4 45 Q66.5 56 62 67" fill="none" stroke="#FCD34D" stroke-width="1"/>`);
  }
  if (d.extra === 'scar') {
    p.push(`<path d="M60 47 L64.5 53.5 M61.2 49.8 L63.6 48.4 M62.5 51.8 L64.9 50.4" stroke="#9F5F4A" stroke-width="1.2" stroke-linecap="round"/>`);
  }
  if (d.extra === 'freckles') {
    p.push(`<g fill="${shade(d.skin, -0.4)}"><circle cx="40" cy="49" r="0.8"/><circle cx="42.8" cy="50.2" r="0.8"/><circle cx="57.2" cy="50.2" r="0.8"/><circle cx="60" cy="49" r="0.8"/></g>`);
  }
  if (d.headgear !== 'helmet') p.push(mouthSvg(d.mouth, d.lipColor));

  p.push(`</g>`);
  // subtle vignette so the character pops
  p.push(`<rect width="100" height="100" fill="none" stroke="#000000" stroke-opacity="0.18" stroke-width="6"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${p.join('')}</svg>`;
}
