// Choreo drawings (SVG strings): the rink seen from above, and the close-up skater.
import { DIRECTIONS, facingAt } from './spins.js';

export const CENTER = { x: 300, y: 245 };
const R = 118; // compass radius
const point = (dir, r) => {
  const a = (DIRECTIONS.indexOf(dir) * 45 - 90) * Math.PI / 180;
  return { x: +(Math.cos(a) * r).toFixed(1), y: +(Math.sin(a) * r).toFixed(1) };
};

// The rink from above. `known` = spin numbers already shown or answered; the skater group
// is drawn facing N and turned by the page (so the turn can be animated).
export function drawRink(r, known) {
  const four = r.level <= 2;
  const labels = DIRECTIONS.map(d => {
    const p = point(d, R + 30);
    const dim = four && d.length === 2;
    return `<text class="dir${dim ? ' dim' : ''}" x="${p.x}" y="${p.y + 6}">${d}</text>`;
  }).join('');

  // Faint arrows for earlier spins, labelled with every spin that faced that way.
  const byDir = new Map();
  for (const n of known) {
    const d = facingAt(r, n);
    byDir.set(d, [...(byDir.get(d) || []), n]);
  }
  const ghosts = [...byDir].map(([d, ns]) => {
    const tip = point(d, R - 22), lab = point(d, R - 2);
    const text = ns.length > 3 ? `${ns.slice(0, 3).join(', ')}…` : ns.join(', ');
    return `<line class="ghost-arrow" x1="0" y1="0" x2="${tip.x}" y2="${tip.y}"/>
      <text class="ghost-label" x="${lab.x}" y="${lab.y + 5}">${text}</text>`;
  }).join('');
  const start = point(r.start, R - 22);

  return `
  <defs><radialGradient id="ice" cx="42%" cy="48%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d6e9f8"/></radialGradient></defs>
  <rect class="boards" x="14" y="14" width="732" height="452" rx="180" fill="url(#ice)"/>
  <line class="red-line" x1="380" y1="14" x2="380" y2="466"/>
  <line class="blue-line" x1="220" y1="14" x2="220" y2="466"/>
  <line class="blue-line" x1="540" y1="14" x2="540" y2="466"/>
  <g transform="translate(${CENTER.x} ${CENTER.y})">
    <circle class="compass-ring" r="${R}"/>
    ${labels}
    <circle class="start-dot" cx="${start.x}" cy="${start.y}" r="6"><title>Start</title></circle>
    ${ghosts}
    <g id="skater-turn" class="skater-turn">
      <ellipse rx="34" ry="12" class="shoulders"/>
      <circle r="13" class="head"/>
      <path class="facing" d="M0 -16 L0 -76 M-10 -63 L0 -80 L10 -63"/>
    </g>
  </g>`;
}

// The close-up skater, front view in an upright spin. Only the costume changes.
export function drawCloseup(costume) {
  const legs = costume === 'dress'
    ? `<path class="leg" d="M134 208 L132 260 L114 296"/><path class="leg" d="M118 208 L118 330"/>`
    : `<path class="leg trouser" d="M134 196 L132 260 L114 296"/><path class="leg trouser" d="M118 196 L118 330"/>`;
  const top = costume === 'dress'
    ? `<path class="bodice" d="M110 116 L140 116 L144 170 L106 170 Z"/><path class="skirt" d="M106 168 L144 168 L172 206 C 150 214, 100 214, 78 206 Z"/>`
    : `<path class="bodice" d="M108 116 L142 116 L146 200 L104 200 Z"/><path class="belt" d="M104 196 h42"/>`;
  return `
  <ellipse class="ice-shadow" cx="125" cy="352" rx="80" ry="14"/>
  <g class="swirls"><path d="M40 170 A 90 30 0 0 0 210 170"/><path d="M60 250 A 70 22 0 0 0 190 250"/></g>
  <g class="figure">
    <path class="arms" d="M104 132 C 80 100, 92 52, 125 46 C 158 52, 170 100, 146 132"/>
    <circle class="face" cx="125" cy="96" r="17"/>
    <path class="hair" d="M108 92 C 108 74, 142 74, 142 92 C 136 84, 116 84, 108 92Z"/>
    ${legs}${top}
    <g class="sparkles"><circle cx="118" cy="132" r="2"/><circle cx="130" cy="146" r="2"/><circle cx="122" cy="160" r="2"/></g>
    <path class="boot" d="M110 322 h16 v20 h-20 z"/><path class="blade" d="M100 348 h32"/>
    <path class="boot" d="M106 290 l14 6 l-6 16 l-16 -4 z"/>
  </g>`;
}
