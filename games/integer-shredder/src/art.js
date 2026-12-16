// Drawings for Integer Shredder: the end-on pipe (Level 1) and the pipe seen from behind the rider (Level 2).
import { PIPE_MAX, GRID_X, GRID_Y, LIP_X } from './rules.js';

export const SVG_NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, parent = null, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  if (parent) parent.append(el);
  return el;
}
const num = n => (n < 0 ? '−' + -n : String(n));
const signed = n => (n > 0 ? '+' + n : num(n));
const RED = '#a5361f', BLUE = '#1f5fbf', INK = '#1d3346';

function sky(root) {
  svg('rect', { width: 740, height: 600, fill: '#bcd7e8' }, root);
  svg('path', { d: 'M0 230 L120 150 L230 200 L360 120 L500 190 L620 140 L740 200 V600 H0Z', fill: '#dde9f1' }, root);
}

/* ---------- Level 1: end-on view. The pipe's floor and walls are a number line. ---------- */
export const END = { U: 32, cx: 370, base: 440, flat: 4 };
const WALL_R = (PIPE_MAX - END.flat) * END.U;
export const endX = x => END.cx + x * END.U;
export function endY(x) {
  const d = Math.abs(x) - END.flat;
  if (d <= 0) return END.base;
  const dx = Math.min(d * END.U, WALL_R);
  return END.base - (WALL_R - Math.sqrt(WALL_R * WALL_R - dx * dx));
}
// Tilt of the board at x, in degrees, so the rider stands square to the wall.
export function endTilt(x) {
  const d = Math.abs(x) - END.flat;
  if (d <= 0) return 0;
  return -Math.sign(x) * Math.asin(Math.min(d * END.U / WALL_R, 1)) * 180 / Math.PI;
}

export function drawEndView(root) {
  root.replaceChildren();
  sky(root);
  const lipY = endY(PIPE_MAX);
  let d = `M${endX(-PIPE_MAX)} ${lipY - 6} `;
  for (let x = -PIPE_MAX; x <= PIPE_MAX + 0.001; x += 0.25) d += `L${endX(x).toFixed(1)} ${endY(x).toFixed(1)} `;
  d += `L${endX(PIPE_MAX)} ${lipY - 6} L740 ${lipY - 6} V600 H0 V${lipY - 6}Z`;
  svg('path', { d, fill: '#f7fbfd', stroke: '#7fa7c2', 'stroke-width': 3 }, root);
  svg('rect', { x: 0, y: lipY - 14, width: endX(-PIPE_MAX), height: 10, fill: '#8aa9bd' }, root);
  svg('rect', { x: endX(PIPE_MAX), y: lipY - 14, width: 740 - endX(PIPE_MAX), height: 10, fill: '#8aa9bd' }, root);
  svg('text', { x: 14, y: lipY - 24, 'font-size': 13, fill: INK }, root, 'LIP');
  svg('text', { x: 726, y: lipY - 24, 'font-size': 13, fill: INK, 'text-anchor': 'end' }, root, 'LIP');
  for (let x = -PIPE_MAX; x <= PIPE_MAX; x++) {
    const y = endY(x), major = x % 5 === 0, a = endTilt(x) * Math.PI / 180;
    // tick and label go "into" the snow, square to the surface
    const nx = -Math.sin(a), ny = Math.cos(a), len = major ? 18 : 10, lab = major ? 36 : 28;
    svg('line', { x1: endX(x), y1: y, x2: endX(x) + nx * len, y2: y + ny * len, stroke: x === 0 ? INK : '#5f87a3', 'stroke-width': major ? 3 : 1.5 }, root);
    const atLip = Math.abs(x) === PIPE_MAX; // at the lip the label would fall off the picture, so put it inside the pipe
    svg('text', {
      x: atLip ? endX(x) - Math.sign(x) * 30 : endX(x) + nx * lab, y: atLip ? y + 30 : y + ny * lab + 5, 'text-anchor': 'middle',
      'font-size': major ? 20 : 14, 'font-weight': major ? 800 : 400, fill: x < 0 ? RED : x > 0 ? BLUE : INK,
    }, root, signed(x));
  }
  svg('text', { x: 370, y: 560, 'text-anchor': 'middle', 'font-size': 14, fill: '#3d5d74' }, root, '← minus (left) · plus (right) →');
  const layer = svg('g', { id: 'end-layer' }, root);
  return layer;
}

export function endTarget(layer, x) {
  const g = svg('g', { class: 'target' }, layer);
  svg('ellipse', { cx: endX(x), cy: endY(x) - 4, rx: 24, ry: 9, fill: '#f0b429', class: 'glow' }, g);
  svg('ellipse', { cx: endX(x), cy: endY(x) - 4, rx: 11, ry: 4, fill: '#f0b429', stroke: '#9a4a22', 'stroke-width': 1.5 }, g);
  svg('text', { x: endX(x), y: endY(x) - 22, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: '#9a4a22' }, g, 'TRICK');
  return g;
}

/* ---------- The snowboarder ---------- */
const ARMS = 'M-8 -44 L-22 -34 M8 -44 L22 -34', ARMS_GRAB = 'M-8 -44 L-20 -10 M8 -44 L24 -50';
export function rider(parent) {
  const g = svg('g', { class: 'rider' }, parent);
  svg('ellipse', { cx: 0, cy: 3, rx: 30, ry: 6, fill: '#1d334626', class: 'shadow' }, g);
  const body = svg('g', { class: 'rider-body' }, g);
  svg('rect', { x: -30, y: -6, width: 60, height: 9, rx: 4.5, fill: '#c8372d' }, body);
  svg('path', { d: 'M-12 -6 L-6 -26 L6 -26 L12 -6', fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linejoin': 'round' }, body);
  svg('rect', { x: -9, y: -50, width: 18, height: 26, rx: 7, fill: '#2b6cb0' }, body);
  svg('path', { d: ARMS, stroke: '#2b6cb0', 'stroke-width': 6, 'stroke-linecap': 'round', class: 'arms' }, body);
  svg('circle', { cx: 0, cy: -60, r: 10, fill: '#f1d49a' }, body);
  svg('path', { d: 'M-11 -61 A11 11 0 0 1 11 -61 Z', fill: '#c8372d' }, body);
  svg('rect', { x: -8, y: -62, width: 16, height: 5, rx: 2, fill: '#33424f', class: 'goggles' }, body);
  return g;
}
export const place = (g, x, y, rot = 0, scale = 1) => g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})`);
// Spins are drawn by squeezing the rider sideways (a flat spin seen from the side); grabs reach down to the board.
export function pose(g, spin = 0, grab = false, airborne = false) {
  const c = Math.cos(spin * Math.PI / 180);
  const sx = Math.sign(c || 1) * Math.max(Math.abs(c), 0.12);
  g.querySelector('.rider-body').setAttribute('transform', `scale(${sx.toFixed(3)} 1)`);
  g.querySelector('.arms').setAttribute('d', grab ? ARMS_GRAB : ARMS);
  g.querySelector('.goggles').setAttribute('opacity', c < 0 ? 0 : 1); // facing away mid-spin
  g.querySelector('.shadow').setAttribute('opacity', airborne ? 0 : 1);
}

/* ---------- Level 2: behind the rider, looking down the pipe. ---------- */
// x runs across the pipe and up the walls; y runs along it (plus = uphill, toward the viewer).
// Past the lip (|x| > 8) the grid carries on into the air, tilted outward so it can be seen from behind.
// The drawing bends, but the math stays a flat grid: each (x, y) is just painted on the snow or in the air.
const FLAT = 3, ARC = LIP_X - FLAT + 0.5, R3 = ARC * 2 / Math.PI;
const CAM = { y: 50, z: 0.35 * 50 + 28, pitch: 40 * Math.PI / 180, f: 2250, cx: 370, cy: 250, slope: 0.35 }; // far away with a long lens, so downhill cells stay big enough to tap
export const Y_NEAR = GRID_Y + 1.5;   // the drop-in end, nearest the viewer
function world(x, y) {
  const ax = Math.abs(x), sg = Math.sign(x);
  let lx = x, h = 0;
  if (ax > FLAT) { const t = Math.min(ax - FLAT, ARC) / R3; lx = sg * (FLAT + R3 * Math.sin(t)); h = R3 * (1 - Math.cos(t)); }
  if (ax > FLAT + ARC) { const a = ax - FLAT - ARC; lx += sg * a * 0.85; h += a * 0.75; } // past the lip: up and out into the air
  return [lx * 0.94, CAM.y - y, h * 0.8 + CAM.slope * y];
}
export function P(x, y, lift = 0) {
  const [wx, dist, wz] = world(x, y);
  const rz = wz + lift - CAM.z;
  const depth = dist * Math.cos(CAM.pitch) - rz * Math.sin(CAM.pitch);
  const up = dist * Math.sin(CAM.pitch) + rz * Math.cos(CAM.pitch);
  return [CAM.cx + CAM.f * wx / depth, CAM.cy - CAM.f * up / depth];
}
export const unitPx = y => P(0.5, y)[0] - P(-0.5, y)[0];   // how wide one step looks at this depth
const pt = (x, y) => P(x, y).map(v => v.toFixed(1)).join(' ');
const LIP = LIP_X + 0.5, AIR = GRID_X + 0.5;
const line = (parent, pts, attrs) => svg('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + pt(...p)).join(' '), fill: 'none', ...attrs }, parent);
const range = (a, b, step) => { const out = []; for (let v = a; v <= b + 1e-9; v += step) out.push(v); return out; };

export function drawGridView(root) {
  root.replaceChildren();
  sky(root);
  const yFar = -GRID_Y - 0.5, yNear = Y_NEAR + 0.5, ys = range(yFar, yNear, 0.5);
  // deck on both sides, at the height of the lip
  for (const sg of [-1, 1]) {
    const [nx, ny] = P(sg * LIP, yNear), [fx, fy] = P(sg * LIP, yFar);
    svg('path', { d: ys.map((y, i) => (i ? 'L' : 'M') + pt(sg * LIP, y)).join(' ') + ` L${sg < 0 ? -50 : 790} ${ny} L${sg < 0 ? -50 : 790} ${fy} L${fx} ${fy}Z`, fill: '#c9dbe7' }, root);
  }
  // snow, far strips first, shaded lighter on the floor and darker up the walls
  for (let y = yFar; y < yNear; y += 1) {
    for (let x = -LIP; x < LIP - 0.01; x += 0.5) {
      const m = Math.abs(x + 0.25), fill = m <= FLAT ? '#f7fbfd' : m < 6 ? '#eaf2f8' : '#dce8f1';
      svg('path', { d: `M${pt(x, y)} L${pt(x + 0.5, y)} L${pt(x + 0.5, y + 1)} L${pt(x, y + 1)}Z`, fill, stroke: fill, 'stroke-width': 0.6 }, root);
    }
  }
  for (let y = -GRID_Y; y <= GRID_Y; y++) line(root, range(-LIP, LIP, 0.25).map(x => [x, y]), { stroke: y === 0 ? INK : '#a9c3d5', 'stroke-width': y === 0 ? 2.4 : 1 });
  for (let x = -LIP_X; x <= LIP_X; x++) line(root, ys.map(y => [x, y]), { stroke: x === 0 ? INK : '#a9c3d5', 'stroke-width': x === 0 ? 2.4 : 1 });
  // the air past each lip: a see-through panel with a dashed grid
  for (const sg of [-1, 1]) {
    const g = svg('g', { class: 'air' }, root);
    svg('path', { d: `M${pt(sg * LIP, yFar)} L${pt(sg * AIR, yFar)} L${pt(sg * AIR, yNear)} L${pt(sg * LIP, yNear)}Z`, fill: '#ffffff59' }, g);
    for (let x = LIP_X + 1; x <= GRID_X; x++) line(g, ys.map(y => [sg * x, y]), { stroke: '#7fa7c2', 'stroke-width': 1, 'stroke-dasharray': '4 4' });
    for (let y = -GRID_Y; y <= GRID_Y; y++) line(g, [[sg * LIP, y], [sg * AIR, y]], { stroke: y ? '#7fa7c2' : INK, 'stroke-width': y ? 1 : 2, 'stroke-dasharray': y ? '4 4' : 'none' });
    const [ax, ay] = P(sg * (GRID_X - 1), -GRID_Y + 1.5);
    svg('text', { x: ax, y: ay, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#3d5d74', 'letter-spacing': '.12em' }, g, 'AIR');
  }
  for (const sg of [-1, 1]) line(root, ys.map(y => [sg * LIP, y]), { stroke: '#7d97aa', 'stroke-width': 4 });
  // axis labels: x along the y = 0 line, y along the x = 0 line
  for (let x = -GRID_X; x <= GRID_X; x += 2) {
    if (!x) continue;
    const [px, py] = P(x, 0);
    svg('text', { x: px, y: py + 16, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: x < 0 ? RED : BLUE, 'paint-order': 'stroke', stroke: '#f7fbfd', 'stroke-width': 3 }, root, num(x));
  }
  for (let y = -GRID_Y; y <= GRID_Y; y += 2) {
    if (!y) continue;
    const [px, py] = P(0, y), s = Math.max(11, Math.min(15, unitPx(y) * 0.4));
    svg('text', { x: px + 6, y: py - 3, 'font-size': s, 'font-weight': 700, fill: INK, 'paint-order': 'stroke', stroke: '#f7fbfd', 'stroke-width': 3 }, root, num(y));
  }
  const [ox, oy] = P(0, 0);
  svg('text', { x: ox + 6, y: oy - 3, 'font-size': 12, 'font-weight': 800, fill: INK }, root, '0');
  const [ux, uy] = P(0, -GRID_Y - 0.5);
  svg('text', { x: ux, y: uy - 6, 'text-anchor': 'middle', 'font-size': 12, fill: '#3d5d74' }, root, 'downhill · y −');
  const cells = svg('g', { id: 'cells' }, root);
  for (let y = -GRID_Y; y <= GRID_Y; y++) for (let x = -GRID_X; x <= GRID_X; x++) {
    svg('path', {
      class: 'cell', 'data-x': x, 'data-y': y,
      d: `M${pt(x - 0.5, y - 0.5)} L${pt(x + 0.5, y - 0.5)} L${pt(x + 0.5, y + 0.5)} L${pt(x - 0.5, y + 0.5)}Z`,
    }, cells);
  }
  return { cells, layer: svg('g', { id: 'grid-layer' }, root) };
}

// Run markers: an orange cone to carve around, a green ramp to take off, a gold star for a trick, a green ring to land.
export function marker(parent, x, y, kind, faded = false) {
  const [px, py] = P(x, y), s = Math.max(0.5, unitPx(y) / 40);
  const g = svg('g', { class: `marker ${kind}${faded ? ' faded' : ''}` }, parent);
  if (kind === 'carve') svg('path', { d: `M${px} ${py - 20 * s} L${px + 9 * s} ${py} L${px - 9 * s} ${py}Z`, fill: '#d77d32', stroke: '#9a4a22', 'stroke-width': 1 }, g);
  if (kind === 'takeoff') svg('path', { d: `M${px - 13 * s} ${py} L${px + 13 * s} ${py} L${px} ${py - 15 * s}Z`, fill: '#2e8b3a', stroke: '#1d5c27', 'stroke-width': 1 }, g);
  if (kind === 'land') svg('ellipse', { cx: px, cy: py, rx: 13 * s, ry: 6.5 * s, fill: 'none', stroke: '#2e8b3a', 'stroke-width': 3.5 }, g);
  if (kind === 'trick') {
    svg('circle', { cx: px, cy: py, r: 17 * s, fill: '#f0b429', class: 'glow' }, g);
    const star = Array.from({ length: 10 }, (_, i) => { const r = (i % 2 ? 5.5 : 13) * s, a = -Math.PI / 2 + i * Math.PI / 5; return `${(px + r * Math.cos(a)).toFixed(1)} ${(py + r * Math.sin(a)).toFixed(1)}`; });
    svg('path', { d: `M${star.join(' L')}Z`, fill: '#f0b429', stroke: '#9a4a22', 'stroke-width': 1.5 }, g);
  }
  return g;
}

export function label(parent, x, y, text, color, dy = -40) {
  const [px, py] = P(x, y), s = Math.max(0.6, Math.min(1.1, unitPx(y) / 40));
  return svg('text', { x: px, y: py + dy * s, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: color, 'paint-order': 'stroke', stroke: '#fff', 'stroke-width': 4 }, parent, text);
}

export function trickSpot(parent, x, y) {
  const g = marker(parent, x, y, 'trick');
  g.classList.add('target');
  label(g, x, y, 'TRICK SPOT', '#9a4a22', -28);
  return g;
}
export function wrongSpot(parent, x, y, text) {
  const [px, py] = P(x, y), s = Math.max(0.5, unitPx(y) / 40);
  const g = svg('g', { class: 'wrong-spot' }, parent);
  svg('circle', { cx: px, cy: py, r: 8 * s, fill: '#ffffffaa', stroke: '#6b7680', 'stroke-width': 3 }, g);
  svg('path', { d: `M${px - 5 * s} ${py - 5 * s} L${px + 5 * s} ${py + 5 * s} M${px + 5 * s} ${py - 5 * s} L${px - 5 * s} ${py + 5 * s}`, stroke: '#6b7680', 'stroke-width': 2.5 }, g);
  svg('text', { x: px, y: py + 24 * s + 6, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#5d6b75', 'paint-order': 'stroke', stroke: '#fff', 'stroke-width': 3 }, g, text);
  return g;
}

/* ---------- Flat map in the corner: the same points on an ordinary graph ---------- */
const STEP = 5, MAP = { w: 2 * GRID_X * STEP + 20, h: 2 * GRID_Y * STEP + 38 };
MAP.x = 740 - MAP.w - 10; MAP.y = 600 - MAP.h - 10;
export const mapXY = (x, y) => [MAP.x + MAP.w / 2 + x * STEP, MAP.y + 18 + (MAP.h - 18) / 2 - y * STEP];
export function drawMap(root) {
  const g = svg('g', { id: 'flat-map', 'aria-hidden': 'true' }, root);
  svg('rect', { x: MAP.x, y: MAP.y, width: MAP.w, height: MAP.h, rx: 8, fill: '#ffffffee', stroke: INK }, g);
  svg('text', { x: MAP.x + MAP.w / 2, y: MAP.y + 14, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: INK }, g, 'FLAT MAP');
  for (const sg of [-1, 1]) {
    const [ax, ay] = mapXY(sg * LIP, GRID_Y), [bx, by] = mapXY(sg * AIR, -GRID_Y);
    svg('rect', { x: Math.min(ax, bx), y: ay, width: Math.abs(bx - ax), height: by - ay, fill: '#e3eef6' }, g);
  }
  for (let i = -GRID_X; i <= GRID_X; i++) {
    const [ax, ay] = mapXY(i, -GRID_Y), [bx, by] = mapXY(i, GRID_Y);
    svg('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: i ? '#c7d6e1' : INK, 'stroke-width': i ? 0.6 : 1.5 }, g);
  }
  for (let i = -GRID_Y; i <= GRID_Y; i++) {
    const [cx, cy] = mapXY(-GRID_X, i), [dx, dy] = mapXY(GRID_X, i);
    svg('line', { x1: cx, y1: cy, x2: dx, y2: dy, stroke: i ? '#c7d6e1' : INK, 'stroke-width': i ? 0.6 : 1.5 }, g);
  }
  for (const sg of [-1, 1]) { const [lx, ly] = mapXY(sg * LIP, GRID_Y), [, ly2] = mapXY(0, -GRID_Y); svg('line', { x1: lx, y1: ly, x2: lx, y2: ly2, stroke: '#7d97aa', 'stroke-width': 1.5 }, g); }
  return svg('g', {}, g);
}
const MAP_COLORS = { carve: '#d77d32', takeoff: '#2e8b3a', land: '#2e8b3a', trick: '#f0b429', spot: '#f0b429' };
export function mapDot(layer, x, y, kind) {
  const [px, py] = mapXY(x, y);
  if (kind === 'wrong') return svg('circle', { cx: px, cy: py, r: 3, fill: 'none', stroke: '#6b7680', 'stroke-width': 1.5 }, layer);
  if (kind === 'rider') return svg('circle', { cx: px, cy: py, r: 3.5, fill: '#c8372d' }, layer);
  return svg('circle', { cx: px, cy: py, r: 3.5, fill: MAP_COLORS[kind] || BLUE, stroke: '#1d3346', 'stroke-width': 0.8 }, layer);
}
