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
    <g class="clockwise-cue" aria-hidden="true">
      <path d="M${-(R + 46) * Math.cos(Math.PI / 3)} ${-(R + 46) * Math.sin(Math.PI / 3)} A ${R + 46} ${R + 46} 0 0 1 ${(R + 46) * Math.cos(Math.PI / 3)} ${-(R + 46) * Math.sin(Math.PI / 3)}"/>
      <path class="head" d="M${(R + 46) * Math.cos(Math.PI / 3) - 14} ${-(R + 46) * Math.sin(Math.PI / 3) - 8} L${(R + 46) * Math.cos(Math.PI / 3)} ${-(R + 46) * Math.sin(Math.PI / 3)} L${(R + 46) * Math.cos(Math.PI / 3) - 6} ${-(R + 46) * Math.sin(Math.PI / 3) + 14}"/>
      <text x="${-(R + 46) * Math.cos(Math.PI / 3) - 8}" y="${-(R + 46) * Math.sin(Math.PI / 3) - 4}" text-anchor="end">clockwise</text>
    </g>
    <g id="skater-turn">
      <ellipse rx="34" ry="12" class="shoulders"/>
      <circle r="13" class="head"/>
      <path class="facing" d="M0 -16 L0 -76 M-10 -63 L0 -80 L10 -63"/>
    </g>
  </g>`;
}

// The close-up skater, seen from the south edge of the rink (the viewer stands at S, looking N).
// `facing` is in compass degrees: 0 = N (back to us), 90 = E (profile, facing right),
// 180 = S (facing us), 270 = W. Any angle works, so a turn can be animated smoothly.
export function drawCloseupAt(costume, facing) {
  const a = facing * Math.PI / 180;
  const side = Math.sin(a);          // +1 facing right (E), -1 facing left (W)
  const toward = Math.round(-Math.cos(a) * 1e6) / 1e6;      // +1 facing us (S), -1 facing away (N)
  const width = 0.38 + 0.62 * Math.abs(toward); // how wide the body looks from here
  const cx = 125;
  const f = n => +n.toFixed(1);
  const sx = x => f(cx + (x - cx) * width);     // squeeze toward the middle

  // Gold arrow on the ice, in perspective, pointing the way the skater faces.
  const ice = { x: cx, y: 352 };
  const tip = { x: f(ice.x + 62 * side), y: f(ice.y + 13 * toward) };
  const arrowAngle = Math.atan2(tip.y - ice.y, tip.x - ice.x);
  const head = k => `${f(tip.x - 12 * Math.cos(arrowAngle + k))},${f(tip.y - 12 * Math.sin(arrowAngle + k))}`;
  const arrow = `<path class="cu-arrow" d="M${ice.x} ${ice.y} L${tip.x} ${tip.y} M${head(0.5)} L${tip.x} ${tip.y} L${head(-0.5)}"/>`;

  // Free leg: bent, foot crossed in front of the standing leg, in the facing direction.
  const knee = { x: f(cx + 4 + 20 * side), y: 262 };
  const foot = { x: f(cx + 2 + 8 * side), y: 298 };
  const legClass = costume === 'dress' ? 'leg' : 'leg trouser';
  const freeLeg = `<path class="${legClass}" d="M${f(cx + 6 * width)} ${costume === 'dress' ? 208 : 196} L${knee.x} ${knee.y} L${foot.x} ${foot.y}"/>
    <path class="boot" d="M${f(foot.x - 7)} ${foot.y - 6} h14 v12 h-14 z"/>`;
  const standLeg = `<path class="${legClass}" d="M${f(cx - 6 * width)} ${costume === 'dress' ? 208 : 196} L${cx - 4} 330"/>
    <path class="boot" d="M${cx - 12} 322 h16 v20 h-16 z"/>`;
  const bladeHalf = 4 + 18 * Math.abs(side);
  const blade = `<path class="blade" d="M${f(cx - 4 - bladeHalf * Math.sign(side || 1))} 346 H${f(cx - 4 + bladeHalf * Math.sign(side || 1))}"/>`;

  // Body.
  const top = costume === 'dress'
    ? `<path class="bodice" d="M${sx(110)} 116 L${sx(140)} 116 L${sx(144)} 170 L${sx(106)} 170 Z"/>
       <path class="skirt" d="M${sx(106)} 168 L${sx(144)} 168 L${sx(170)} 206 C ${sx(150)} 214, ${sx(100)} 214, ${sx(80)} 206 Z"/>`
    : `<path class="bodice" d="M${sx(108)} 116 L${sx(142)} 116 L${sx(146)} 200 L${sx(104)} 200 Z"/>
       <path class="belt" d="M${sx(104)} 196 H${sx(146)}"/>`;
  const arms = `<path class="arms" d="M${sx(104)} 132 C ${sx(80)} 100, ${sx(92)} 52, ${cx} 46 C ${sx(158)} 52, ${sx(170)} 100, ${sx(146)} 132"/>`;

  // Head: face features slide toward the facing side; hair bun sits at the back of the head.
  const faceShow = toward > -0.15;
  const eyes = faceShow
    ? [-1, 1].map(k => `<circle class="eye" cx="${f(cx + 9 * side + k * 5.5 * Math.max(toward, 0.05))}" cy="94" r="1.9"/>`).join('')
      + `<path class="mouth" d="M${f(cx + 10 * side - 3 * Math.max(toward, .2))} 103 q${f(3 * Math.max(toward, .2))} 3 ${f(6 * Math.max(toward, .2))} 0"/>`
    : '';
  const short = costume === 'trousers'; // short, neutral hair; the dress costume has a bun
  const bun = short ? '' : `<circle class="bun" cx="${f(cx - 17 * side)}" cy="${f(84 - 4 * Math.max(-toward, 0))}" r="8"/>`;
  let hairCap;
  if (short) {
    const nape = Math.abs(side) > 0.2
      ? `<ellipse class="hair short-side" cx="${f(cx - 11 * side)}" cy="93" rx="${f(7 * Math.abs(side))}" ry="10"/>` : '';
    hairCap = toward >= 0
      ? `<path class="hair short" d="M107 97 C 104 70, 146 70, 143 97 C 140 88, 132 84, 125 85 C 118 84, 110 88, 107 97Z"/>${nape}`
      : `<path class="hair short" d="M107 101 C 103 70, 147 70, 143 101 C 136 106, 114 106, 107 101Z"/>`;
  } else {
    hairCap = toward >= 0
      ? `<path class="hair" d="M108 92 C 108 74, 142 74, 142 92 C 136 84, 116 84, 108 92Z"/>`
      : `<circle class="hair" cx="${cx}" cy="94" r="17.5"/>`;
  }
  const headParts = toward >= 0
    ? `${bun}<circle class="face" cx="${cx}" cy="96" r="17"/>${hairCap}${eyes}`
    : `<circle class="face" cx="${cx}" cy="96" r="17"/>${hairCap}${eyes}${bun}`;

  // Draw order: the free leg is in front when the skater faces us, behind when facing away.
  const body = toward >= 0
    ? `${standLeg}${top}${freeLeg}`
    : `${freeLeg}${standLeg}${top}`;

  return `
  <ellipse class="ice-shadow" cx="${cx}" cy="352" rx="80" ry="15"/>
  ${arrow}
  <g class="figure">${blade}${body}${arms}${headParts}
    ${costume === 'dress' && toward >= 0 ? '<g class="sparkles"><circle cx="118" cy="132" r="2"/><circle cx="130" cy="146" r="2"/><circle cx="122" cy="160" r="2"/></g>' : ''}
  </g>`;
}
