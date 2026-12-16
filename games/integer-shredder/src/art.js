// Drawings for Integer Shredder: the end-on pipe (Level 1) and the pipe seen from the bottom, looking uphill (Level 2 and the race).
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
  svg('text', { x: endX(x), y: endY(x) - 22, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: '#9a4a22' }, g, 'TARGET');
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

/* ---------- Level 2 and the race: from the bottom of the pipe, looking uphill. ---------- */
// x runs across the pipe and up the walls (minus is left); y runs along it, plus up the screen (uphill).
// Past each lip (|x| > 6) the grid carries on into the air, tilted outward so it can be seen.
// The camera slides along the pipe; it shows y from camY − 2.5 (nearest) to camY + 22 (farthest).
const FLAT = 2, ARC = LIP_X - FLAT + 0.5, R3 = ARC * 2 / Math.PI;
const CAM = { back: 15, z: 10.5, pitch: 20 * Math.PI / 180, f: 700, cx: 370, cy: 330, slope: 0.32 };
export const NEAR = 2.5, FAR = 22, RUNOUT = 3;   // a short run-out past the finish, so the finish isn't at the screen's edge
export const CAM_MIN = -GRID_Y - RUNOUT + NEAR, CAM_MAX = GRID_Y - 6;   // near the top the camera can come close; the far end is then sky
export const view = { camY: CAM_MAX };
export const clampCam = y => Math.max(CAM_MIN, Math.min(CAM_MAX, y));
function world(x, y) {
  const ax = Math.abs(x), sg = Math.sign(x);
  let lx = x, h = 0;
  if (ax > FLAT) { const t = Math.min(ax - FLAT, ARC) / R3; lx = sg * (FLAT + R3 * Math.sin(t)); h = R3 * (1 - Math.cos(t)); }
  if (ax > FLAT + ARC) { const a = ax - FLAT - ARC; lx += sg * a * 0.85; h += a * 0.75; } // past the lip: up and out into the air
  return [lx * 0.95, y - (view.camY - CAM.back), h * 0.9 + CAM.slope * (y - view.camY)];
}
export function P(x, y, lift = 0) {
  const [wx, dist, wz] = world(x, y);
  const rz = wz + lift - CAM.z;
  const depth = dist * Math.cos(CAM.pitch) - rz * Math.sin(CAM.pitch);
  const up = dist * Math.sin(CAM.pitch) + rz * Math.cos(CAM.pitch);
  return [CAM.cx + CAM.f * wx / depth, CAM.cy - CAM.f * up / depth];
}
export const unitPx = y => P(0.5, y)[0] - P(-0.5, y)[0];   // how wide one step looks at this distance
const pt = (x, y) => P(x, y).map(v => v.toFixed(1)).join(' ');
const LIP = LIP_X + 0.5, AIR = GRID_X + 0.5;
const range = (a, b, step) => { const out = []; for (let v = a; v <= b + 1e-9; v += step) out.push(v); return out; };
const line = (parent, pts, attrs) => svg('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + pt(...p)).join(' '), fill: 'none', ...attrs }, parent);
const band = (parent, x0, x1, y0, y1, fill) => {
  const xs = range(x0, x1, 0.25);
  svg('path', { d: xs.map((x, i) => (i ? 'L' : 'M') + pt(x, y0)).join(' ') + ' ' + xs.reverse().map(x => 'L' + pt(x, y1)).join(' ') + 'Z', fill, stroke: fill, 'stroke-width': 0.6 }, parent);
};

export function drawGridView(root) {
  root.replaceChildren();
  const yNear = Math.max(-GRID_Y - RUNOUT, view.camY - NEAR), yFar = Math.min(GRID_Y + 0.5, view.camY + FAR), ys = range(yNear, yFar, 0.5);
  const yGrid = Math.max(yNear, -GRID_Y - 0.5), ysGrid = range(yGrid, yFar, 0.5);
  svg('rect', { width: 740, height: 600, fill: '#bcd7e8' }, root);
  const [, hy] = P(0, yFar);
  svg('path', { d: `M0 ${hy + 20} L140 ${hy - 70} L260 ${hy - 10} L380 ${hy - 100} L520 ${hy - 25} L640 ${hy - 80} L740 ${hy - 10} V600 H0Z`, fill: '#dde9f1' }, root);
  // the deck beside the pipe
  for (const sg of [-1, 1]) {
    const [nx, ny] = P(sg * LIP, yNear), [fx, fy] = P(sg * LIP, yFar);
    svg('path', { d: ys.map((y, i) => (i ? 'L' : 'M') + pt(sg * LIP, y)).join(' ') + ` L${sg < 0 ? -80 : 820} ${fy} L${sg < 0 ? -80 : 820} ${ny + 300} L${nx} ${ny + 300}Z`, fill: '#c9dbe7' }, root);
  }
  // the top of the pipe: a flat deck you drop in from
  if (yFar >= GRID_Y) {
    const [lx, ly] = P(-LIP, GRID_Y + 0.5), [rx, ry] = P(LIP, GRID_Y + 0.5);
    svg('path', { d: `M${lx} ${ly} L${rx} ${ry} L${rx} ${ry - 30} L${lx} ${ly - 30}Z`, fill: '#c9dbe7' }, root);
  }
  // snow, far rows first, lighter on the floor and darker up the walls
  for (let y = Math.ceil(yFar) - 1; y >= Math.floor(yNear); y--) {
    const y0 = Math.max(y, yNear), y1 = Math.min(y + 1, yFar);
    if (y1 <= y0) continue;
    band(root, -FLAT - 0.5, FLAT + 0.5, y0, y1, '#f7fbfd');
    for (const sg of [-1, 1]) {
      band(root, ...(sg < 0 ? [-4.5, -FLAT - 0.5] : [FLAT + 0.5, 4.5]), y0, y1, '#eaf2f8');
      band(root, ...(sg < 0 ? [-LIP, -4.5] : [4.5, LIP]), y0, y1, '#dce8f1');
    }
  }
  const yLines = range(Math.ceil(yGrid), Math.floor(yFar), 1);
  for (const y of yLines) line(root, range(-LIP, LIP, 0.25).map(x => [x, y]), { stroke: y === 0 ? INK : y % 5 === 0 ? '#8fb0c6' : '#b4cbdb', 'stroke-width': y === 0 ? 2.4 : y % 5 === 0 ? 1.6 : 1 });
  for (let x = -LIP_X; x <= LIP_X; x++) line(root, ysGrid.map(y => [x, y]), { stroke: x === 0 ? INK : '#b4cbdb', 'stroke-width': x === 0 ? 2.4 : 1 });
  // finish line across the bottom of the pipe (the arch over it is drawn last, on top)
  const finishInView = yNear <= -GRID_Y && yFar >= -GRID_Y;
  if (finishInView) line(root, range(-LIP, LIP, 0.25).map(x => [x, -GRID_Y]), { stroke: '#a93e20', 'stroke-width': 5, 'stroke-dasharray': '14 8' });
  // the air past each lip: a see-through panel with a dashed grid
  for (const sg of [-1, 1]) {
    const g = svg('g', { class: 'air' }, root);
    svg('path', { d: `M${pt(sg * LIP, yGrid)} L${pt(sg * AIR, yGrid)} L${pt(sg * AIR, yFar)} L${pt(sg * LIP, yFar)}Z`, fill: '#ffffff59' }, g);
    for (let x = LIP_X + 1; x <= GRID_X; x++) line(g, ysGrid.map(y => [sg * x, y]), { stroke: '#7fa7c2', 'stroke-width': 1, 'stroke-dasharray': '4 4' });
    for (const y of yLines) line(g, [[sg * LIP, y], [sg * AIR, y]], { stroke: y ? '#7fa7c2' : INK, 'stroke-width': y ? 1 : 2, 'stroke-dasharray': y ? '4 4' : 'none' });
    const [ax, ay] = P(sg * (GRID_X - 1.5), Math.min(yFar - 2, view.camY + 12));
    svg('text', { x: ax, y: ay, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#3d5d74', 'letter-spacing': '.12em' }, g, 'AIR');
  }
  for (const sg of [-1, 1]) line(root, ys.map(y => [sg * LIP, y]), { stroke: '#7d97aa', 'stroke-width': 4 });
  // labels: y up the middle every 2, x along one row near the camera every 2 (out into the air)
  for (const y of yLines) {
    if (y % 2) continue;
    const [px, py] = P(0, y), size = Math.max(10, Math.min(15, unitPx(y) * 0.42));
    svg('text', { x: px + 5, y: py - 3, 'font-size': size, 'font-weight': 700, fill: INK, 'paint-order': 'stroke', stroke: '#f7fbfd', 'stroke-width': 3 }, root, num(y));
  }
  const rowY = Math.round(view.camY + 1);
  for (let x = -GRID_X; x <= GRID_X; x += 2) {
    if (!x) continue;
    const [px, py] = P(x, rowY);
    svg('text', { x: px, y: py + 15, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: x < 0 ? RED : BLUE, 'paint-order': 'stroke', stroke: '#fff', 'stroke-width': 3 }, root, num(x));
  }
  const [lx, ly] = P(-GRID_X - 0.3, rowY), [rx, ry] = P(GRID_X + 0.3, rowY);
  svg('text', { x: Math.max(14, lx), y: ly - 4, 'font-size': 13, 'font-weight': 800, fill: RED }, root, 'x −');
  svg('text', { x: Math.min(726, rx), y: ry - 4, 'text-anchor': 'end', 'font-size': 13, 'font-weight': 800, fill: BLUE }, root, 'x +');
  const [ux, uy] = P(0, yFar);
  svg('text', { x: ux, y: uy - 8, 'text-anchor': 'middle', 'font-size': 12, fill: '#3d5d74' }, root, yFar >= GRID_Y ? 'top of the pipe' : 'uphill · y +');
  if (finishInView) finishArch(root);
  return svg('g', { id: 'grid-layer' }, root);
}

// A finish arch across the pipe: two poles up from the walls and a banner between them.
function finishArch(root) {
  const g = svg('g', { class: 'finish-arch' }, root), X = 5.8, TOP = 1.9, BOT = 1.2, y = -GRID_Y;
  for (const sg of [-1, 1]) {
    const [bx, by] = P(sg * X, y), [tx, ty] = P(sg * X, y, TOP);
    svg('line', { x1: bx, y1: by, x2: tx, y2: ty, stroke: '#3b4652', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  }
  const corners = [P(-X, y, TOP), P(X, y, TOP), P(X, y, BOT), P(-X, y, BOT)];
  svg('path', { d: `M${corners.map(c => c.join(' ')).join(' L')}Z`, fill: '#a93e20', stroke: '#fff', 'stroke-width': 2 }, g);
  const cx = corners.reduce((t, c) => t + c[0], 0) / 4, cy = corners.reduce((t, c) => t + c[1], 0) / 4, h = corners[3][1] - corners[0][1];
  svg('text', { x: cx, y: cy, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': Math.max(12, h * 0.72), 'font-weight': 800, fill: '#fff', 'letter-spacing': '.18em' }, g, 'FINISH');
}

// Spots on the pipe. kind: dropin, carve, finish or spot (a flag on the snow); trick (a star in the air).
const SPOT_TEXT = { dropin: 'DROP IN', carve: 'NEXT', finish: 'FINISH', trick: 'TRICK', spot: '' };
export function spot(parent, x, y, kind, state = 'next') {
  const s = Math.max(0.45, unitPx(y) / 40);
  const g = svg('g', { class: `spot ${kind} ${state}` }, parent);
  let [px, py] = P(x, y);
  if (kind === 'trick') {
    // a star floats a little above its point on the air grid, with a dotted line down to the point
    const [gx, gy] = [px, py];
    [px, py] = P(x, y, STAR_LIFT);
    svg('line', { x1: gx, y1: gy, x2: px, y2: py, stroke: '#9a4a22', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, g);
    svg('ellipse', { cx: gx, cy: gy, rx: 5 * s, ry: 2.5 * s, fill: '#9a4a22' }, g);
  }
  if (state === 'next') svg('circle', { cx: px, cy: py, r: 19 * s, fill: '#f0b429', class: 'glow' }, g);
  if (kind === 'trick') {
    const star = Array.from({ length: 10 }, (_, i) => { const r = (i % 2 ? 5.5 : 13) * s, a = -Math.PI / 2 + i * Math.PI / 5; return `${(px + r * Math.cos(a)).toFixed(1)} ${(py + r * Math.sin(a)).toFixed(1)}`; });
    svg('path', { d: `M${star.join(' L')}Z`, fill: state === 'done' ? '#2e8b3a' : '#f0b429', stroke: '#9a4a22', 'stroke-width': 1.5 }, g);
  } else {
    svg('line', { x1: px, y1: py, x2: px, y2: py - 30 * s, stroke: '#3b4652', 'stroke-width': 2.5 * s }, g);
    svg('path', { d: `M${px} ${py - 30 * s} L${px + 16 * s} ${py - 24 * s} L${px} ${py - 18 * s}Z`, fill: state === 'done' ? '#2e8b3a' : kind === 'finish' ? '#a93e20' : '#d77d32' }, g);
    svg('ellipse', { cx: px, cy: py, rx: 5 * s, ry: 2.5 * s, fill: INK }, g);
  }
  const text = state === 'next' ? SPOT_TEXT[kind] : '';
  if (text) svg('text', { x: px, y: py - (kind === 'trick' ? 22 : 38) * s, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: '#9a4a22', 'paint-order': 'stroke', stroke: '#fff', 'stroke-width': 3 }, g, text);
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
export const inView = p => p.y >= view.camY - NEAR && p.y <= view.camY + FAR;
export const STAR_LIFT = 1.1;   // how high trick stars float above the air grid (the rider flies through them)
export function shadow(parent, x, y) {
  const [px, py] = P(x, y), s = Math.max(0.3, unitPx(y) / 46);
  return svg('ellipse', { cx: px, cy: py, rx: 22 * s, ry: 6 * s, fill: '#1d334633' }, parent);
}
// How far the rider leans into a wall: square to the snow, so leaning in toward the middle of the pipe.
export const lean = x => -Math.sign(x) * Math.max(0, Math.min(1, (Math.abs(x) - 2) / 4.5)) * 40;
