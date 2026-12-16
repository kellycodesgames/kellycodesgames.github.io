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
// `facing` is in compass degrees: 0 = N (back to us), 90 = E (facing right), 180 = S (facing us).
// Body parts are placed in 3D around the skater, then flattened onto the screen,
// so any angle works and the skater keeps some thickness when seen from the side.
// Poses: 'spin' (arms over the head, free leg crossed in front), 'ready' (gliding, arms out),
// 'crouch' (knees bent, just before take-off), 'air' (arms pulled in, ankles crossed) and
// 'land' (one bent knee, free leg stretched behind, arms out).
export const POSES = ['spin', 'ready', 'crouch', 'air', 'land'];
export function drawCloseupAt(costume, facing, { lift = 0, pose = 'spin' } = {}) {
  const a = facing * Math.PI / 180;
  const sin = Math.round(Math.sin(a) * 1e6) / 1e6;
  const cos = Math.round(Math.cos(a) * 1e6) / 1e6;
  const toward = -cos; // +1 facing us, -1 back to us
  const cx = 125;
  const f = n => +n.toFixed(1);
  // lat = to the skater's right, fwd = in front of the skater. Returns screen x and depth (+ = nearer us).
  const at = (lat, fwd) => ({ x: f(cx + lat * cos + fwd * sin), depth: lat * sin - fwd * cos });
  const dress = costume === 'dress';

  // Gold arrow on the ice, pointing the way the skater faces.
  const tip = { x: f(cx + 62 * sin), y: f(352 + 13 * toward) };
  const ang = Math.atan2(tip.y - 352, tip.x - cx);
  const barb = k => `${f(tip.x - 12 * Math.cos(ang + k))},${f(tip.y - 12 * Math.sin(ang + k))}`;
  const arrow = `<path class="cu-arrow" d="M${cx} 352 L${tip.x} ${tip.y} M${barb(0.5)} L${tip.x} ${tip.y} L${barb(-0.5)}"/>`;

  // Legs, by pose. Points are [lat, fwd, y]; a leg with no knee is straight.
  const legClass = dress ? 'leg' : 'leg trouser';
  const drop = pose === 'crouch' ? 12 : pose === 'land' ? 8 : 0;   // upper body lowers when knees bend
  const hipY = (dress ? 204 : 196) + drop;
  const LEGS = {
    spin:   { stand: { hip: -6, knee: null, ankle: [-4, 0, 330] }, free: { hip: 6, knee: [4, 20, 258], ankle: [-3, 9, 296] } },
    ready:  { stand: { hip: -6, knee: null, ankle: [-4, 0, 330] }, free: { hip: 6, knee: [8, -8, 266], ankle: [10, -22, 318] } },
    crouch: { stand: { hip: -6, knee: [-5, 12, 274], ankle: [-4, 0, 330] }, free: { hip: 6, knee: [7, 6, 276], ankle: [8, -10, 324] } },
    air:    { stand: { hip: -6, knee: null, ankle: [2, -1, 330] }, free: { hip: 6, knee: null, ankle: [-3, 2, 326] } },
    land:   { stand: { hip: -6, knee: [-5, 12, 276], ankle: [-4, 0, 330] }, free: { hip: 6, knee: [8, -24, 246], ankle: [10, -50, 264] } },
  }[pose];
  const boot = (lat, fwd, y) => {
    const heel = at(lat, fwd), toe = at(lat, fwd + 11);
    const d = `M${heel.x} ${y} L${toe.x} ${y + 4}`;
    return `<path class="boot-edge" d="${d}"/><path class="boot-fill" d="${d}"/>`;
  };
  const leg = L => {
    const hip = at(L.hip, 0), [al, af, ay] = L.ankle, ank = at(al, af);
    const knee = L.knee ? at(L.knee[0], L.knee[1]) : null;
    const d = `M${hip.x} ${hipY}${knee ? ` L${knee.x} ${L.knee[2]}` : ''} L${ank.x} ${ay}`;
    return { svg: `<path class="${legClass}" d="${d}"/>${boot(al, af, ay + 4)}`, depth: knee ? knee.depth : ank.depth };
  };
  const standLeg = leg(LEGS.stand), freeLeg = leg(LEGS.free);
  const onIce = pose !== 'air';
  const b1 = at(LEGS.stand.ankle[0], -10), b2 = at(LEGS.stand.ankle[0], 18);
  const blade = onIce ? `<path class="blade" d="M${b1.x} 347 L${b2.x} 347"/>` : '';
  // Legs go under the clothes; the nearer leg is drawn last.
  const legs = freeLeg.depth < standLeg.depth ? freeLeg.svg + standLeg.svg : standLeg.svg + freeLeg.svg;

  // Body: real width across the shoulders and some depth front to back.
  const half = (w, d) => w * Math.abs(cos) + d * Math.abs(sin);
  const t1 = half(15, 9), t2 = half(17, 10);
  const top = dress
    ? `<path class="bodice" d="M${f(cx - t1)} 116 L${f(cx + t1)} 116 L${f(cx + t2)} 170 L${f(cx - t2)} 170 Z"/>`
    : `<path class="bodice" d="M${f(cx - t1)} 116 L${f(cx + t1)} 116 L${f(cx + t2 + 2)} 200 L${f(cx - t2 - 2)} 200 Z"/><path class="belt" d="M${f(cx - t2 - 2)} 196 H${f(cx + t2 + 2)}"/>`;
  // Pleats sit at fixed places around the skirt, so they slide across as the skater turns.
  // Only the ones on the near side of the skirt are drawn.
  const pleats = dress ? Array.from({ length: 10 }, (_, i) => {
    const t = (i + 0.5) * Math.PI / 5, lat = Math.sin(t), fwd = Math.cos(t);
    const top = at(19 * lat, 19 * fwd), hem = at(45 * lat, 45 * fwd);
    if (hem.depth <= 4) return '';
    const near = hem.depth / 45;
    return `<path class="pleat" d="M${top.x} ${f(168 + 2 * near)} L${hem.x} ${f(206 + 7 * near)}"/>`;
  }).join('') : '';
  const fTop = at(0, 19), fHem = at(0, 45);
  const frontStripe = dress && fHem.depth > 4
    ? `<path class="pleat-front" d="M${fTop.x} ${f(168 + 2 * fHem.depth / 45)} L${fHem.x} ${f(206 + 7 * fHem.depth / 45)}"/>` : '';
  const skirt = dress ? `<path class="skirt" d="M${cx - 19} 168 L${cx + 19} 168 L${cx + 45} 206 C ${cx + 25} 214, ${cx - 25} 214, ${cx - 45} 206 Z"/>${pleats}${frontStripe}` : '';
  const sparkles = dress && toward > 0.3
    ? `<g class="sparkles">${[[-6, 132], [5, 146], [-2, 160]].map(([d, y]) => `<circle cx="${f(cx + d * Math.abs(cos))}" cy="${y}" r="2"/>`).join('')}</g>` : '';

  // Arms, by pose: a ring over the head (spin), out to the sides (ready, crouch, land),
  // or pulled in tight to the chest (air). Arms on the far side are drawn behind the body.
  let armsBack = '', armsFront = '';
  if (pose === 'spin') {
    const k = Math.max(0.2, Math.abs(cos));
    const ax = x => f(cx + (x - cx) * k);
    armsBack = `<path class="arms" d="M${ax(104)} 132 C ${ax(80)} 100, ${ax(92)} 52, ${cx} 46 C ${ax(158)} 52, ${ax(170)} 100, ${ax(146)} 132"/>`;
  } else {
    const pts = pose === 'air'
      ? [[16, 0, 122], [18, 12, 146], [3, 14, 136]]          // shoulder, elbow, hand at the chest
      : pose === 'crouch'
        ? [[16, 0, 122], [32, 8, 134], [44, 16, 142]]         // out and a little forward
        : [[16, 0, 122], [32, 2, 128], [47, 4, 126]];         // out to the sides
    for (const side of [-1, 1]) {
      const p = pts.map(([l, w, y]) => ({ ...at(side * l, w), y: y + drop }));
      const d = `M${p[0].x} ${p[0].y} L${p[1].x} ${p[1].y} L${p[2].x} ${p[2].y}`;
      const arm = `<path class="arms limb" d="${d}"/>`;
      if (p[1].depth < 0) armsBack += arm; else armsFront += arm;
    }
  }
  const lowered = svg => (drop ? `<g transform="translate(0 ${drop})">${svg}</g>` : svg);

  // Head: hair all round, the face on the front, a bun (dress) or longer hair at the back (trousers).
  const faceVis = Math.max(0, Math.min(1, (toward + 0.45) / 1.0));
  const faceC = at(0, 7);
  let face = '';
  if (faceVis > 0.05) {
    const rx = f(12.5 * Math.pow(faceVis, 0.6)), fx = f(cx + 7 * sin);
    const ex = 4.6 * Math.max(0.15, toward);
    face = `<ellipse class="face" cx="${fx}" cy="99" rx="${rx}" ry="13"/>`
      + (toward > -0.1 ? [-1, 1].map(s => `<circle class="eye" cx="${f(cx + 10 * sin + s * ex)}" cy="97" r="1.9"/>`).join('')
        + `<path class="mouth" d="M${f(cx + 10 * sin - 3)} 105 q3 2.6 6 0"/>` : '');
  }
  const back = at(0, -14);
  const bun = dress ? `<circle class="bun" cx="${back.x}" cy="80" r="8"/>` : '';
  const nape = dress ? '' : `<path class="hair short" d="M${f(back.x - 7 - 8 * Math.abs(cos))} 96 Q ${back.x} 120 ${f(back.x + 7 + 8 * Math.abs(cos))} 96 Z"/>`;
  const hair = `<circle class="hair${dress ? '' : ' short'}" cx="${cx}" cy="95" r="17.5"/>`;
  const head = back.depth < 0
    ? `${bun}${nape}${hair}${face}`   // back of the head turned away from us
    : `${hair}${face}${nape}${bun}`;  // back of the head toward us

  return `
  <ellipse class="ice-shadow" cx="${cx}" cy="352" rx="80" ry="15"/>
  ${arrow}
  <g class="figure" data-pose="${pose}"${lift ? ` transform="translate(0 ${-f(lift)})"` : ''}>${lowered(armsBack)}${blade}${legs}${lowered(skirt + top + sparkles)}${lowered(armsFront)}${lowered(head)}</g>`;
}

// ---------- Twizzles: the rink from above, with a metre ruler along the ice ----------
// 0 m sits at the start line on the left. The ruler shows 30 m when twizzle 10 fits in that,
// otherwise the whole 60 m rink; either way it fits left of the close-up window.
export const TW = { x0: 60, width: 450, y: 250 };
export function twLayout(r, rinkLength = 60) {
  const span = r.start + r.step * 10 <= 30 ? 30 : rinkLength;
  return { span, x: m => TW.x0 + m * (TW.width / span) };
}

// `known` = twizzle numbers already shown or answered. The skater group (#tw-skater) is drawn at
// the start and moved/turned by the page, so the travel can be animated.
export function drawTwizzleRink(r, known, rinkLength = 60) {
  const { span, x: twX } = twLayout(r, rinkLength);
  const pos = n => r.start + r.step * n;
  const onIce = known.filter(n => pos(n) <= span);
  const off = known.filter(n => pos(n) > span);
  const latest = known.length ? Math.max(...known) : 0;
  const tick = span <= 30 ? 1 : 5, label = span <= 30 ? 5 : 10;
  const ticks = Array.from({ length: span / tick + 1 }, (_, i) => i * tick).map(m =>
    `<line x1="${twX(m)}" y1="${m % label ? 406 : 398}" x2="${twX(m)}" y2="412"/>${m % label ? '' : `<text x="${twX(m)}" y="432">${m} m</text>`}`).join('');
  const path = known.length ? `<path class="tw-path" d="M${twX(r.start)} ${TW.y} H${twX(pos(Math.max(...onIce, 0)))}"/>` : '';
  const dots = onIce.map((n, i) => {
    const x = twX(pos(n)), below = i % 2 === 0;
    return `<circle class="tw-dot${n === latest ? ' latest' : ''}" cx="${x}" cy="${TW.y}" r="${span <= 30 ? 12 : 10}"/>
      <text class="tw-num" x="${x}" y="${TW.y + 5}">${n}</text>
      <text class="tw-dist" x="${x}" y="${below ? TW.y + 34 : TW.y - 22}">${pos(n)} m</text>`;
  }).join('');
  const far = off.length ? Math.max(...off) : null;
  const note = far === null ? ''
    : `<text class="tw-note" x="${twX(1)}" y="350">Twizzle ${far} is at ${pos(far)} m: ${pos(far) > rinkLength ? 'past the end of the rink!' : 'further down the rink.'}</text>`;
  return `
  <defs><radialGradient id="ice" cx="42%" cy="48%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d6e9f8"/></radialGradient></defs>
  <rect class="boards" x="14" y="14" width="732" height="452" rx="180" fill="url(#ice)"/>
  <line class="blue-line" x1="220" y1="14" x2="220" y2="466"/>
  <line class="blue-line" x1="540" y1="14" x2="540" y2="466"/>
  <g class="ruler">${ticks}<line x1="${twX(0)}" y1="412" x2="${twX(span)}" y2="412"/></g>
  <line class="start-line" x1="${twX(0)}" y1="130" x2="${twX(0)}" y2="380"/>
  <text class="tw-label" x="${twX(0) + 8}" y="126">start line</text>
  <circle class="tw-start" cx="${twX(r.start)}" cy="${TW.y}" r="5"/>
  ${path}${dots}${note}
  <g id="tw-skater" transform="translate(${twX(r.start)} ${TW.y}) rotate(90)">
    <g transform="scale(.62)">
      <ellipse rx="34" ry="12" class="shoulders"/>
      <circle r="13" class="head"/>
      <path class="facing" d="M0 -16 L0 -76 M-10 -63 L0 -80 L10 -63"/>
    </g>
  </g>`;
}

// ---------- Jumps: the rink from above with the take-off direction and the turns ----------
// `halves` = turns in the air, counted in halves; `landed` shows the rings and the label.
export function drawJumpRink({ start = 'N', halves = 0, landed = false, label = '' }) {
  const c = { x: 300, y: 245 }, Rj = 118;
  const take = point(start, Rj - 20);
  const f2 = n => +n.toFixed(1);
  const whole = Math.floor(halves / 2), half = halves % 2;
  const rings = landed ? Array.from({ length: Math.min(whole, 6) }, (_, k) => `<circle class="jp-ring" r="${40 + k * 9}"/>`).join('') : '';
  const halfArc = landed && half ? (() => {
    const r0 = 40 + Math.min(whole, 6) * 9 + 6, a = point(start, r0), b = point(start, -r0);
    return `<path class="jp-half" d="M${a.x} ${a.y} A ${r0} ${r0} 0 0 1 ${b.x} ${b.y}" marker-end="url(#jp-ah)"/>`;
  })() : '';
  const labels = ['N', 'E', 'S', 'W'].map(d => { const p = point(d, Rj + 30); return `<text class="dir" x="${p.x}" y="${p.y + 6}">${d}</text>`; }).join('');
  return `
  <defs><radialGradient id="ice" cx="42%" cy="48%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d6e9f8"/></radialGradient>
  <marker id="jp-travel-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9fc6ea"/></marker>
  <marker id="jp-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3f78bd"/></marker></defs>
  <rect class="boards" x="14" y="14" width="732" height="452" rx="180" fill="url(#ice)"/>
  <line class="blue-line" x1="220" y1="14" x2="220" y2="466"/>
  <line class="blue-line" x1="540" y1="14" x2="540" y2="466"/>
  <g transform="translate(${c.x} ${c.y})">
    <circle class="compass-ring" r="${Rj}"/>
    ${labels}
    <path class="jp-travel" d="M-170 150 L-170 -40" marker-end="url(#jp-travel-ah)"/>
    <text class="jp-travel-label" x="-160" y="160">skating this way</text>
    <line class="jp-take" x1="0" y1="0" x2="${take.x}" y2="${take.y}"/>
    <text class="jp-take-label" x="${f2(take.x * 0.6 + 12)}" y="${f2(take.y * 0.6)}" text-anchor="start">take-off</text>
    ${rings}${halfArc}
    <g id="jp-skater">
      <ellipse rx="34" ry="12" class="shoulders"/>
      <circle r="13" class="head"/>
      <path class="facing" d="M0 -16 L0 -76 M-10 -63 L0 -80 L10 -63"/>
    </g>
  </g>
  ${landed && label ? `<text class="jp-label" x="${c.x}" y="452" text-anchor="middle">${label}</text>` : ''}`;
}
