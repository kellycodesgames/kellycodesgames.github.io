// Frost drawings: the palace window, icicles and crystals. Returns SVG markup; no game logic.
import { cycleSpot } from './rules.js';
const W = 760, H = 650, CEIL = 112;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const num = v => (v < 0 ? `−${Math.abs(v)}` : String(v));

const DEFS = `<defs>
<linearGradient id="fp-ice" x1="0" x2="1"><stop offset="0" stop-color="#e8f6ff"/><stop offset=".2" stop-color="#a9dafc"/><stop offset=".45" stop-color="#e4f5ff"/><stop offset=".7" stop-color="#78b9ef"/><stop offset="1" stop-color="#3f7fcc"/></linearGradient>
<linearGradient id="fp-ice-lit" x1="0" x2="1"><stop offset="0" stop-color="#eef8ff"/><stop offset=".2" stop-color="#b9e3fd"/><stop offset=".45" stop-color="#f4fbff"/><stop offset=".7" stop-color="#8cc6f2"/><stop offset="1" stop-color="#5a96d8"/></linearGradient>
<linearGradient id="fp-frost" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".14" stop-color="#ffffff" stop-opacity=".2"/><stop offset=".5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#d9f1ff" stop-opacity=".25"/></linearGradient>
<radialGradient id="fp-cr" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#dff2ff" stop-opacity=".95"/><stop offset="1" stop-color="#a7d3f6" stop-opacity=".85"/></radialGradient>
<radialGradient id="fp-cre" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e0f7ee"/><stop offset="1" stop-color="#9ddcc2"/></radialGradient>
<radialGradient id="fp-crn" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fff7e0"/><stop offset="1" stop-color="#c9b8f5"/></radialGradient>
<filter id="fp-soft" x="-60%" y="-10%" width="220%" height="130%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="fp-spark"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#e6f5ff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="fp-glow" x="-40%" y="-10%" width="180%" height="120%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;

// Frost ferns etched on the glass (same drawing every time).
function fern(x, y, a, len, depth) {
  if (!depth || len < 4) return '';
  const x2 = x + len * Math.cos(a), y2 = y + len * Math.sin(a);
  let p = `M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  for (let k = 1; k <= 3; k++) {
    const t = k / 4, bx = x + (x2 - x) * t, by = y + (y2 - y) * t;
    p += fern(bx, by, a + 0.9, len * 0.42, depth - 1) + fern(bx, by, a - 0.9, len * 0.42, depth - 1);
  }
  return p + fern(x2, y2, a + 0.15, len * 0.7, depth - 1);
}
const FERNS = [[0, 650, -0.9, 105], [0, 650, -0.4, 85], [760, 650, -2.25, 105], [760, 650, -2.75, 85], [0, 400, -0.15, 60], [760, 400, -3, 60], [380, 650, -1.95, 55], [380, 650, -1.2, 55]]
  .map(([x, y, a, l]) => fern(x, y, a, l, 4)).join('');

const SPARKLES = Array.from({ length: 26 }, (_, k) => {
  const x = (k * 151) % 730 + 15, y = (k * 97) % 540 + 90, r = 2 + (k % 4);
  return `<g class="twinkle" style="animation-delay:${((k * 0.37) % 3.2).toFixed(2)}s"><circle cx="${x}" cy="${y}" r="${r * 3}" fill="url(#fp-spark)"/>`
    + `<path d="M${x - r * 2.5} ${y}H${x + r * 2.5}M${x} ${y - r * 2.5}V${y + r * 2.5}" stroke="#fff" stroke-width="1.2"/>`
    + `<path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}" stroke="#9fd0f6" stroke-width=".8"/></g>`;
}).join('');

function cornice() {
  let scallops = '';
  for (let x = 0; x <= W; x += 38) scallops += `Q${x + 19} ${CEIL + 10} ${x + 38} ${CEIL}`;
  let drips = '';
  for (let x = 12; x < W; x += 29) drips += `<path d="M${x - 3} ${CEIL + 2}L${x} ${CEIL + 8 + ((x * 7) % 11)}L${x + 3} ${CEIL + 2}Z" fill="#e9f6ff" stroke="#fff"/>`;
  return `<path d="M0 ${CEIL - 30}H${W}V${CEIL}${scallops}L0 ${CEIL}Z" fill="#ffffff"/>`
    + `<path d="M0 ${CEIL - 30}H${W}" stroke="#b9d8f2" stroke-width="2"/><path d="M0 ${CEIL - 22}H${W}" stroke="#e8f4fc" stroke-width="5"/>`
    + `<path d="M0 ${CEIL}${scallops}" fill="none" stroke="#b9d8f2" stroke-width="2"/>${drips}`;
}

const MUNTINS = `<g opacity=".9"><line x1="380" y1="0" x2="380" y2="${H}" stroke="#fff" stroke-width="7"/><line x1="0" y1="340" x2="${W}" y2="340" stroke="#fff" stroke-width="7"/></g>`
  + `<g><line x1="376" y1="0" x2="376" y2="${H}" stroke="#c5dcf0" stroke-width="1.5"/><line x1="0" y1="336" x2="${W}" y2="336" stroke="#c5dcf0" stroke-width="1.5"/></g>`;
const FROST = `<path class="fern" d="${FERNS}"/><path class="fern-shadow" d="${FERNS}" transform="translate(1 1)"/>`;
const BACKDROP = DEFS + MUNTINS + FROST;
// Squares grow on one large pane, so the crossbars don't run through the figures.
const OPEN_PANE = DEFS + FROST;

// One icicle outline: tapers to a fine point, with gentle ripples and a slight bend.
function iciclePath(cx, top, L, w, seed) {
  const steps = Math.max(18, Math.round(L / 9));
  const bend = ((seed * 37) % 7 - 3) * 0.9;
  const left = [], right = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ripple = 1 + 0.1 * Math.sin(t * L / 13 + seed) * (1 - t);
    const hw = w * Math.pow(1 - t, 0.9) * ripple;
    const x = cx + bend * t * t;
    const y = top + t * L;
    left.push(`${(x - hw).toFixed(1)} ${y.toFixed(1)}`);
    right.unshift(`${(x + hw).toFixed(1)} ${y.toFixed(1)}`);
  }
  return { d: `M${left.join('L')}L${right.join('L')}Z`, tipX: cx + bend };
}

function icicle(cx, L, { ghost = false, lit = false, cls = '', delay = 0, broken = false, seed = 1 }) {
  const top = CEIL - 4, w = 22;
  const main = iciclePath(cx, top, L + 4, w, seed);
  if (ghost) return `<path class="ghost" d="${main.d}"/>`;
  const fill = lit ? 'url(#fp-ice-lit)' : 'url(#fp-ice)';
  const side1 = iciclePath(cx - w - 4, top, Math.min(80, L * 0.38), 8, seed + 2);
  const side2 = iciclePath(cx + w + 3, top, Math.min(56, L * 0.26), 6, seed + 5);
  const side3 = iciclePath(cx + w - 6, top, Math.min(34, L * 0.18), 5, seed + 9);
  const piece = p => `<path d="${p.d}" fill="${fill}"/><path d="${p.d}" fill="url(#fp-frost)"/><path d="${p.d}" fill="none" stroke="#5f9ad6" stroke-opacity=".55" stroke-width="1.6"/><path d="${p.d}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width=".7"/>`;
  let rings = '';
  for (let y = top + 26; y < top + L - 30; y += 34) {
    const t = (y - top) / L, hw = w * Math.pow(1 - t, 0.9) * 0.85;
    rings += `<path d="M${cx - hw} ${y}Q${cx} ${y + 6} ${cx + hw} ${y}" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.2"/>`;
  }
  const tipY = top + L + 4;
  let out = `<g class="${cls}" style="animation-delay:${delay}s">`
    + `<path d="${main.d}" fill="#8fc0ec" opacity=".45" filter="url(#fp-soft)" transform="translate(3 4)"/>`
    + piece(side1) + piece(side2) + piece(side3) + piece(main) + rings
    + `<path d="M${cx - 9} ${top + 10}Q${cx - 6} ${top + L * 0.5} ${main.tipX - 1} ${tipY - 16}" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".95"/>`
    + `<path d="M${cx + 8} ${top + 14}Q${cx + 6} ${top + L * 0.35} ${cx + 4} ${top + L * 0.55}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`
    + `<circle cx="${main.tipX}" cy="${tipY + 3}" r="3.2" fill="#ffffff" stroke="#8cc4ef" stroke-width="1"/>`
    + `<path d="M${main.tipX - 7} ${tipY + 3}H${main.tipX + 7}M${main.tipX} ${tipY - 4}V${tipY + 10}" stroke="#ffffff" stroke-width="1.2" opacity=".9"/>`;
  if (broken) {
    const y = top + L * 0.55;
    out += `<path d="M${cx - 30} ${y}l10 -6l10 6l10 -6l10 6l10 -6" fill="none" stroke="#fff" stroke-width="6"/><path d="M${cx - 30} ${y}l10 -6l10 6l10 -6l10 6l10 -6" fill="none" stroke="#7fb4e3" stroke-width="1.5"/>`;
  }
  return `${out}</g>`;
}

// Badge sizes; compact (phone) drawings use bigger numbers so they stay readable when scaled down.
const SIZES = { normal: { h: 40, ch: 15, label: 72 }, compact: { h: 60, ch: 24, label: 102 } };
function badge(cx, y, text, ghost, size) {
  const t = esc(text);
  const w = Math.max(size.h * 1.2, t.length * size.ch + 20);
  return `<rect class="${ghost ? 'ghost-badge' : 'badge'}" x="${cx - w / 2}" y="${y}" width="${w}" height="${size.h}" rx="${size.h / 2}"/>`
    + `<text class="badge-text" x="${cx}" y="${y + size.h * 0.7}">${t}</text>`;
}

// Which icicles to show: terms near the start, then the jump and the far jump once they are asked.
export function layout(f) {
  if (f.stage === 'make') return f.mode === 'dials' ? [] : [1, 2, 3, 4, 5].map(n => ({ n }));
  const asking = f.stage === 'predict' ? f.targets[f.next] : null;
  const known = new Set([1, 2, 3, 4, 5, ...f.revealed]);
  const items = [];
  const lastNear = known.has(7) ? 7 : known.has(6) ? 6 : 5;
  for (let n = 1; n <= lastNear; n++) items.push({ n });
  if (asking === 6 || asking === 7) items.push({ n: asking, ghost: true });
  for (const n of f.targets.slice(2)) {
    if (known.has(n) || asking === n) items.push({ dots: true }, { n, ghost: !known.has(n) });
  }
  return items;
}

export function drawScene(f, { showGaps = false, grow = new Set(), compact = false, hints = 0 } = {}) {
  if (f.kind === 'repeating') return BACKDROP + drawRepeating(f, { grow, compact }) + cornice() + SPARKLES;
  if (f.kind === 'expanding') return OPEN_PANE + drawExpanding(f, { grow, compact, showGaps }) + SPARKLES;
  if (f.kind === 'squares' || f.kind === 'triangles') return OPEN_PANE + drawSquares(f, { grow, compact, showGaps, hints }) + SPARKLES;
  const size = compact ? SIZES.compact : SIZES.normal;
  const items = layout(f);
  let body = '';
  if (!items.length) {
    body = `<text class="scene-note" x="${W / 2}" y="300">Make your own pattern,</text><text class="scene-note" x="${W / 2}" y="344">then grow your icicles</text>`;
  } else {
    const weight = it => (it.dots ? 0.45 : 1);
    const unit = (W - 50) / items.reduce((s, it) => s + weight(it), 0);
    let x = 25;
    const near = [1, 2, 3, 4, 5, 6, 7].map(n => f.terms(n));
    const lo = Math.min(...near), hi = Math.max(...near);
    const length = v => 50 + ((v - lo) / (hi - lo || 1)) * 210;
    const tips = [];
    items.forEach(it => {
      const cx = x + (unit * weight(it)) / 2;
      x += unit * weight(it);
      if (it.dots) { body += `<text class="dots" x="${cx}" y="300">⋯</text>`; return; }
      const v = f.terms(it.n);
      const raw = length(v);
      const L = Math.min(compact ? 330 : 360, Math.max(30, raw));
      const far = it.n > 7;
      const animate = grow.has(it.n);
      body += `<g ${it.ghost ? 'data-ghost=""' : `data-term="${it.n}"`}>`
        + icicle(cx, L, { ghost: it.ghost, lit: far && !it.ghost, cls: animate ? 'grow' : '', delay: animate && it.n <= 5 ? (it.n - 1) * 0.12 : 0, broken: far && raw > 360 && !it.ghost, seed: it.n })
        + `<g class="${animate ? 'appear' : ''}" style="animation-delay:${animate ? 0.6 : 0}s">${badge(cx, CEIL + L + 12, it.ghost ? '?' : num(v), it.ghost, size)}</g>`
        + `<text class="term-label" x="${cx}" y="${CEIL + L + size.label}">term ${it.n}</text></g>`;
      if (!it.ghost && it.n <= 7) tips.push({ n: it.n, cx, v });
    });
    if (showGaps) {
      for (let i = 1; i < tips.length; i++) {
        if (tips[i].n !== tips[i - 1].n + 1) continue;
        const d = tips[i].v - tips[i - 1].v;
        body += `<text class="gap-label" x="${(tips[i].cx + tips[i - 1].cx) / 2}" y="${CEIL + 34}">${d > 0 ? '+' : '−'}${Math.abs(d)}</text>`;
      }
    }
  }
  return BACKDROP + body + cornice() + SPARKLES;
}

export function describeScene(f) {
  if (f.kind === 'expanding') {
    const items = expandingItems(f).filter(it => !it.dots);
    if (!items.length) return 'Frost waiting to spread across the glass.';
    return `Frost spreading from a center crystal: ${items.map(it => `term ${it.n} ${it.ghost ? 'is hidden' : `has ${it.n > 7 ? 'too many tips to count' : `${f.terms(it.n)} tips`}`}`).join(', ')}.`;
  }
  if (f.kind === 'squares' || f.kind === 'triangles') {
    const items = squareItems(f).filter(it => !it.dots);
    const what = f.kind === 'squares' ? 'Square figures made of frost tiles' : 'Triangles made of star snowflakes';
    return `${what}: ${items.map(it => `figure ${it.n} ${it.ghost ? 'is hidden' : `has ${f.terms(it.n)}`}`).join(', ')}.`;
  }
  if (f.kind === 'repeating') {
    const items = repeatingLayout(f).filter(it => !it.dots);
    if (!items.length) return 'An arched frosty window, waiting for crystals.';
    return `Crystals hanging from the ceiling: ${items.map(it => `term ${it.n} ${it.ghost ? 'is hidden' : `is ${f.terms(it.n)}`}`).join(', ')}.`;
  }
  const items = layout(f).filter(it => !it.dots);
  if (!items.length) return 'An arched frosty window, waiting for icicles.';
  return `Icicles hanging from the ceiling: ${items.map(it => `term ${it.n} ${it.ghost ? 'is hidden' : `is ${num(f.terms(it.n))}`}`).join(', ')}.`;
}

// ---------- Repeating: hanging crystals, tinted by their spot in the repeating part, and a crystal ring ----------
const TINTS = [['#c4e8ff', '#5f9ad6'], ['#ddd2ff', '#7d68c9'], ['#c7f1e3', '#3f9a7c'], ['#ffd9ea', '#c0608c'], ['#fff0c4', '#b88a1e'], ['#d3e3ff', '#4a6fc0'], ['#ead9ff', '#9a62c9'], ['#cdf3fb', '#3c96ad']];

function gem(cx, cy, w, h, spot, { ghost = false, text = '' } = {}) {
  const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy - h / 4} ${cx + w / 2},${cy + h / 4} ${cx},${cy + h / 2} ${cx - w / 2},${cy + h / 4} ${cx - w / 2},${cy - h / 4}`;
  if (ghost) return `<polygon class="ghost" points="${pts}"/><text class="gem-text" x="${cx}" y="${cy + 9}">?</text>`;
  const [fill, edge] = TINTS[(spot - 1) % TINTS.length];
  return `<polygon class="gem-shape" points="${pts}" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>`
    + `<polygon points="${cx},${cy - h / 2} ${cx + w / 2},${cy - h / 4} ${cx},${cy} ${cx - w / 2},${cy - h / 4}" fill="#ffffff" opacity=".55"/>`
    + `<path d="M${cx - w / 2} ${cy + h / 4}L${cx} ${cy}L${cx + w / 2} ${cy + h / 4}M${cx} ${cy}V${cy + h / 2}" stroke="#ffffff" stroke-opacity=".7" fill="none"/>`
    + `<text class="gem-text" x="${cx}" y="${cy + 9}">${esc(text)}</text>`;
}

export function repeatingLayout(f) {
  const c = f.shownCount();
  if (f.stage === 'make') return f.mode === 'dials' ? [] : Array.from({ length: c }, (_, i) => ({ n: i + 1 }));
  const asking = f.stage === 'predict' ? f.targets[f.next] : null;
  const known = new Set(f.revealed);
  const items = [];
  let last = c;
  if (known.has(c + 1)) last = c + 1;
  if (known.has(c + 2)) last = c + 2;
  for (let n = 1; n <= last; n++) items.push({ n });
  if (asking === c + 1 || asking === c + 2) items.push({ n: asking, ghost: true });
  for (const n of f.targets.slice(2)) if (known.has(n) || asking === n) items.push({ dots: true }, { n, ghost: !known.has(n), far: true });
  return items;
}

function drawRepeating(f, { grow, compact }) {
  const items = repeatingLayout(f);
  const L = f.block.length;
  if (!items.length) {
    // Make your own: show the repeating part as a ring preview while it's built.
    return ring(f, { cy: 330, compact, preview: true });
  }
  const weight = it => (it.dots ? 0.5 : 1);
  const unit = (W - 40) / items.reduce((a, it) => a + weight(it), 0);
  const gw = Math.min(compact ? 46 : 38, unit * 0.82), gh = gw * 1.7;
  let x = 20, out = '';
  items.forEach((it, idx) => {
    const cx = x + (unit * weight(it)) / 2;
    x += unit * weight(it);
    if (it.dots) { out += `<text class="dots" x="${cx}" y="${CEIL + 80}">⋯</text>`; return; }
    const drop = 26 + (idx % 2) * 30;
    const cy = CEIL + drop + gh / 2;
    const spot = ((it.n - 1) % L) + 1;
    const animate = grow.has(it.n);
    out += `<g ${it.ghost ? 'data-ghost=""' : `data-term="${it.n}"`} class="${animate ? 'grow' : ''}" style="animation-delay:${animate && grow.size > 1 ? (it.n - 1) * 0.07 : 0}s">`
      + `<line class="thread" x1="${cx}" y1="${CEIL}" x2="${cx}" y2="${cy - gh / 2}"/>`
      + gem(cx, cy, gw, gh, spot, { ghost: it.ghost, text: it.ghost ? '' : f.terms(it.n) })
      + `<text class="spot-label" x="${cx}" y="${cy + gh / 2 + (compact ? 26 : 18)}">${it.far ? `term ${it.n}` : it.n}</text></g>`;
  });
  if (f.stage !== 'make') out += ring(f, { cy: compact ? 470 : 480, compact });
  return out;
}

function ring(f, { cy, compact, preview = false }) {
  const L = f.block.length;
  const cx = W / 2, R = L <= 2 ? 70 : compact ? 118 : 108;
  const far = f.targets[3];
  const lit = f.revealed.includes(far) ? cycleSpot(far, L).spot : null;
  if (!L) return `<text class="scene-note" x="${cx}" y="${cy}">Tap digits to make</text><text class="scene-note" x="${cx}" y="${cy + 44}">the part that repeats</text>`;
  let out = `<circle class="ring-line" cx="${cx}" cy="${cy}" r="${R}"/>`;
  const gw = compact ? 46 : 38, gh = gw * 1.15;
  f.block.forEach((v, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / L;
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    out += `<g data-spot="${i + 1}" class="${lit === i + 1 ? 'lit' : ''}">${gem(x, y, gw, gh, i + 1, { text: v })}`
      + `<text class="spot-label" x="${cx + (R + gw + 4) * Math.cos(a)}" y="${cy + (R + gw + 4) * Math.sin(a) + 5}">spot ${i + 1}</text></g>`;
  });
  out += `<text class="ring-text" x="${cx}" y="${cy - 4}">repeats</text><text class="ring-text" x="${cx}" y="${cy + (compact ? 36 : 26)}">every ${L} terms</text>`;
  return out;
}

// ---------- Squares: hanging panes of frost tiles, plus a row of extra tiles ----------
const squareItems = f => (f.stage === 'make' && f.mode === 'dials' ? [1, 2, 3].map(n => ({ n, preview: true })) : layout(f));

// Squares and Triangles share this layout; only the figure drawing differs.
function drawSquares(f, { grow, compact, showGaps, hints = 0 }) {
  const drawFigure = f.kind === 'triangles' ? drawTriangleFigure : drawSquareFigure;
  const items = squareItems(f);
  const size = compact ? SIZES.compact : SIZES.normal;
  const split = items.findIndex(it => it.dots);
  let near = split < 0 ? items : items.slice(0, split);
  const far = split < 0 ? [] : items.slice(split).filter(it => !it.dots);
  // Rows of extra crystals under a square, measured in crystals (they share the square's crystal size).
  const extraRows = side => (f.extra ? Math.ceil(f.extra / extraPerRow(side)) : 0);
  const labelH = size.h + size.label;
  if (far.length) near = near.slice(-2);
  let top0 = far.length ? 100 : 120;
  const roomH = (far.length ? 370 : 600) - top0 - labelH - (f.extra ? 10 : 0);
  const GAP = 26, AVAIL = W - 90;
  // Show as many of the latest figures as fit with crystals big enough to see (at least 3).
  const cellFor = list => Math.min(compact ? 60 : 46, (AVAIL - GAP * (list.length - 1)) / list.reduce((a, it) => a + f.sideOf(it.n), 0),
    Math.min(...list.map(it => roomH / (0.9 * (f.sideOf(it.n) + extraRows(f.sideOf(it.n))) + 0.2))));
  let hidden = 0;
  hidden = squareItems(f).findIndex(it => it.n === near[0].n);
  while (near.length > 3 && cellFor(near) < (compact ? 30 : 24)) { near = near.slice(1); hidden++; }
  const cell = cellFor(near);
  if (!far.length) {
    // Only one row: centre it on the glass (between the arch and the bottom).
    const tallest = Math.max(...near.map(it => 0.9 * (f.sideOf(it.n) + extraRows(f.sideOf(it.n))) + 0.2));
    top0 = Math.max(top0, Math.min(260, (H - (tallest * cell + labelH)) / 2 + 20));
  }
  let out = '';
  const slots = [];
  const widths = near.map(it => f.sideOf(it.n) * cell);
  const hiddenW = hidden ? 46 : 0;
  let x = (W - (widths.reduce((a, b) => a + b, 0) + GAP * (near.length - 1) + hiddenW)) / 2;
  if (hidden) {
    out += `<text class="dots" x="${x + 16}" y="${top0 + 40}">⋯</text><text class="term-label" x="${x + 16}" y="${top0 + 64}">1–${hidden}</text>`;
    x += hiddenW;
  }
  near.forEach((it, k) => {
    const cx = x + widths[k] / 2;
    out += drawFigure(f, it, cx, top0, cell, { grow, size, nearMax: 0 });
    if (!it.ghost) slots.push({ n: it.n, cx, v: f.terms(it.n) });
    x += widths[k] + GAP;
  });
  if (showGaps) {
    for (let i = 1; i < slots.length; i++) {
      if (slots[i].n !== slots[i - 1].n + 1) continue;
      out += `<text class="gap-label" x="${(slots[i].cx + slots[i - 1].cx) / 2}" y="${top0 - 18}">+${slots[i].v - slots[i - 1].v}</text>`;
    }
  }
  // Triangles: the second hint on the jump or far jump shows two copies making a rectangle.
  if (f.kind === 'triangles' && f.stage === 'predict' && f.next >= 2 && hints >= 2) return out + rectangleHint(f, compact);
  if (far.length) {
    // Far figures are too big to draw whole: show a 5 × 5 patch, broken off, with the real size on it.
    const top1 = 410;
    const room1 = 645 - top1 - labelH - (f.extra ? 10 : 0);
    const cell1 = Math.min(30, room1 / (0.9 * (5 + extraRows(5)) + 0.2));
    out += `<text class="dots" x="${W / 2}" y="${top1 - 26}">⋯ jumping ahead ⋯</text>`;
    far.forEach((it, k) => {
      const cx = W / 2 + (k - (far.length - 1) / 2) * (W / 2.4);
      out += drawFigure(f, it, cx, top1, cell1, { grow, size, nearMax: 4 });
    });
  }
  return out;
}

// A square figure drawn as frost crystals on the glass: side × side hexagonal plates, each with a
// snowflake etched inside. The newest layer (the right column and bottom row) glows, showing how the square grew.
function frostCrystal(x, y, r, glow, cls) {
  const ring = k => Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${(x + k * Math.cos(a)).toFixed(1)},${(y + k * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  let arms = '';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    const ex = x + r * 0.84 * Math.cos(a), ey = y + r * 0.84 * Math.sin(a);
    arms += `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if (r >= 7) {
      for (const t of [0.42, 0.68]) {
        const bx = x + (ex - x) * t, by = y + (ey - y) * t, bl = r * 0.22 * (1.1 - t);
        for (const sgn of [-1, 1]) {
          const b = a + sgn * Math.PI / 3;
          arms += `M${bx.toFixed(1)} ${by.toFixed(1)}l${(bl * Math.cos(b)).toFixed(1)} ${(bl * Math.sin(b)).toFixed(1)}`;
        }
      }
    }
  }
  const extra = cls.includes('extra');
  return `<g class="${cls}${glow ? ' new-layer' : ''}"${glow ? ' filter="url(#fp-glow)"' : ''}>`
    + `<polygon points="${ring(r)}" fill="${glow ? 'url(#fp-crn)' : extra ? 'url(#fp-cre)' : 'url(#fp-cr)'}" stroke="${glow ? '#b39ef0' : extra ? '#7cc9a8' : '#ffffff'}" stroke-width="${glow ? 1.8 : 1.4}"/>`
    + (r >= 7 ? `<polygon points="${ring(r * 0.62)}" fill="none" stroke="#ffffff" stroke-width=".9" opacity=".8"/>` : '')
    + `<path d="${arms}" stroke="${glow ? '#8f78de' : extra ? '#3f9a7c' : '#6fa9e0'}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".85"/>`
    + `<path d="${arms}" stroke="#ffffff" stroke-width=".6" fill="none" transform="translate(-.6 -.6)"/>`
    + `<circle cx="${x}" cy="${y}" r="${(r * 0.12).toFixed(1)}" fill="#ffffff"/></g>`;
}

const extraPerRow = side => Math.max(side, 4);

function drawSquareFigure(f, it, cx, top, cell, { grow, size, nearMax }) {
  const far = it.n > 7;
  const side = f.sideOf(it.n);
  const drawSide = far ? nearMax + 1 : side;
  const r = cell / 1.95, dx = cell, dy = r * 1.75;
  const w = (drawSide - 1) * dx + 2 * r, h = (drawSide - 1) * dy + 2 * r;
  const x0 = cx - w / 2 + r, y0 = top + r;
  const animate = grow.has(it.n);
  const growing = !far && it.n > 1;
  let g = '';
  if (it.ghost) {
    g += `<rect class="ghost" x="${cx - w / 2}" y="${top}" width="${w}" height="${h}" rx="10"/>`;
  } else {
    for (let row = 0; row < drawSide; row++) for (let c = 0; c < drawSide; c++) {
      const glow = growing && (c === drawSide - 1 || row === drawSide - 1);
      g += frostCrystal(x0 + c * dx, y0 + row * dy, r, glow, 'tile');
    }
    if (far) {
      const y = top + h * 0.5;
      const zig = `M${cx - w / 2 - 8} ${y}l${w / 5} -7l${w / 5} 7l${w / 5} -7l${w / 5} 7l${w / 5 + 16} -7`;
      g += `<path d="${zig}" fill="none" stroke="#fff" stroke-width="10"/><path d="${zig}" fill="none" stroke="#7fb4e3" stroke-width="1.5"/>`
        + `<rect x="${cx - 46}" y="${top + h * 0.22 - 18}" width="92" height="26" rx="13" fill="#ffffffdd"/><text class="side-label" x="${cx}" y="${top + h * 0.22}">${side} × ${side}</text>`;
    }
  }
  let bottom = top + h;
  if (f.extra && !it.ghost) {
    // Extra crystals: the same size as the square's crystals, in a mint tint, in rows under the square.
    const per = extraPerRow(drawSide);
    for (let k = 0; k < f.extra; k++) {
      const inRow = Math.min(per, f.extra - Math.floor(k / per) * per);
      const ex = cx - ((inRow - 1) * dx) / 2 + (k % per) * dx, ey = bottom + r + 10 + Math.floor(k / per) * dy;
      g += frostCrystal(ex, ey, r, false, 'extra-tile');
    }
    bottom += 10 + (Math.ceil(f.extra / per) - 1) * dy + 2 * r;
  }
  const label = it.preview ? `figure ${it.n}` : `term ${it.n}`;
  return `<g ${it.ghost ? 'data-ghost=""' : `data-term="${it.n}"`} class="${animate ? 'appear' : ''}" style="animation-delay:${animate && grow.size > 1 ? (it.n - 1) * 0.15 : 0}s">${g}`
    + `${badge(cx, bottom + 10, it.ghost ? '?' : num(f.terms(it.n)), it.ghost, size)}<text class="term-label" x="${cx}" y="${bottom + 10 + size.label - 12}">${label}</text></g>`;
}

// ---------- Triangles: rows of star snowflakes ----------
// An open six-pointed snowflake with lacy branches. The newest row glows lavender; extras are mint.
function starFlake(x, y, R, glow, cls) {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    const ex = x + R * Math.cos(a), ey = y + R * Math.sin(a);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`;
    if (R >= 7) {
      for (const t of [0.45, 0.72]) {
        const bx = x + (ex - x) * t, by = y + (ey - y) * t, bl = R * 0.32 * (1.1 - t);
        for (const sg of [-1, 1]) {
          const b = a + sg * Math.PI / 4;
          d += `M${bx.toFixed(1)} ${by.toFixed(1)}l${(bl * Math.cos(b)).toFixed(1)} ${(bl * Math.sin(b)).toFixed(1)}`;
        }
      }
    }
  }
  const extra = cls.includes('extra');
  const color = glow ? '#9a86e0' : extra ? '#3f9a7c' : '#78b6ec';
  return `<g class="${cls}${glow ? ' new-layer' : ''}"${glow ? ' filter="url(#fp-glow)"' : ''}>`
    + `<circle cx="${x}" cy="${y}" r="${(R * 0.95).toFixed(1)}" fill="#ffffff" opacity="0"/>`
    + `<path d="${d}" stroke="${color}" stroke-width="${Math.max(1.6, R * 0.13).toFixed(1)}" stroke-linecap="round" fill="none"/>`
    + `<path d="${d}" stroke="#ffffff" stroke-width="${Math.max(0.6, R * 0.05).toFixed(1)}" stroke-linecap="round" fill="none"/>`
    + `<circle cx="${x}" cy="${y}" r="${Math.max(1.5, R * 0.15).toFixed(1)}" fill="#ffffff" stroke="${color}"/></g>`;
}

function drawTriangleFigure(f, it, cx, top, cell, { grow, size, nearMax }) {
  const far = it.n > 7;
  const rows = f.sideOf(it.n);
  const drawRows = far ? nearMax + 1 : rows;
  const R = cell * 0.54, dx = cell, dy = cell * 0.88;
  const w = (drawRows - 1) * dx + 2 * R, h = (drawRows - 1) * dy + 2 * R;
  const animate = grow.has(it.n);
  const growing = !far && it.n > 1;
  let g = '';
  if (it.ghost) {
    g += `<path class="ghost" d="M${cx} ${top - 4}L${cx + w / 2 + 4} ${top + h + 2}L${cx - w / 2 - 4} ${top + h + 2}Z"/>`;
  } else {
    for (let r = 0; r < drawRows; r++) {
      for (let k = 0; k <= r; k++) g += starFlake(cx + (k - r / 2) * dx, top + R + r * dy, R, growing && r === drawRows - 1, 'flake');
    }
    if (far) {
      const y = top + h * 0.6;
      const zig = `M${cx - w / 2 - 8} ${y}l${w / 5} -7l${w / 5} 7l${w / 5} -7l${w / 5} 7l${w / 5 + 16} -7`;
      g += `<path d="${zig}" fill="none" stroke="#fff" stroke-width="10"/><path d="${zig}" fill="none" stroke="#7fb4e3" stroke-width="1.5"/>`
        + `<rect x="${cx - 46}" y="${top + h * 0.3 - 18}" width="92" height="26" rx="13" fill="#ffffffdd"/><text class="side-label" x="${cx}" y="${top + h * 0.3}">${rows} rows</text>`;
    }
  }
  let bottom = top + h;
  if (f.extra && !it.ghost) {
    const per = extraPerRow(drawRows);
    for (let k = 0; k < f.extra; k++) {
      const inRow = Math.min(per, f.extra - Math.floor(k / per) * per);
      const ex = cx - ((inRow - 1) * dx) / 2 + (k % per) * dx, ey = bottom + R + 10 + Math.floor(k / per) * dy;
      g += starFlake(ex, ey, R, false, 'extra-tile');
    }
    bottom += 10 + (Math.ceil(f.extra / per) - 1) * dy + 2 * R;
  }
  const label = it.preview ? `figure ${it.n}` : `term ${it.n}`;
  return `<g ${it.ghost ? 'data-ghost=""' : `data-term="${it.n}"`} class="${animate ? 'appear' : ''}" style="animation-delay:${animate && grow.size > 1 ? (it.n - 1) * 0.15 : 0}s">${g}`
    + `${badge(cx, bottom + 10, it.ghost ? '?' : num(f.terms(it.n)), it.ghost, size)}<text class="term-label" x="${cx}" y="${bottom + 10 + size.label - 12}">${label}</text></g>`;
}

// Two copies of a staircase triangle make a rows × (rows + 1) rectangle, so one triangle is half of it.
// Drawn with a small triangle (up to 6 rows) when the real one is too big to show.
function rectangleHint(f, compact) {
  const n = f.targets[f.next];
  const s = f.sideOf(n);
  const k = Math.min(s, 6);
  const cell = compact ? 34 : 28, R = cell * 0.46;
  const x0 = 110, y0 = 400;
  let out = `<g data-hint-picture=""><rect x="40" y="360" width="680" height="${compact ? 270 : 250}" rx="18" fill="#ffffffcc" stroke="#cfe3f4"/>`;
  for (let r = 0; r < k; r++) {
    for (let c = 0; c <= k; c++) {
      const mine = c <= r;
      const flake = starFlake(x0 + c * cell, y0 + R + r * cell * 0.92, R, !mine, mine ? 'flake' : 'copy');
      out += mine ? flake : `<g opacity=".6">${flake}</g>`;
    }
  }
  const tx = x0 + (k + 1) * cell + 30;
  const small = k < s ? `<text class="term-label" x="${tx}" y="${y0 + 150}" style="text-anchor:start">(drawn with ${k} rows)</text>` : '';
  out += `<text class="hint-line" x="${tx}" y="${y0 + 30}">Two copies make a</text>`
    + `<text class="hint-line" x="${tx}" y="${y0 + 64}">${s} × ${s + 1} rectangle,</text>`
    + `<text class="hint-line strong" x="${tx}" y="${y0 + 108}">so one is ${s} × ${s + 1} ÷ 2</text>${small}</g>`;
  return out;
}

// ---------- Expanding: frost spreading outward from a center crystal ----------
// Term 1 has `tips` tips. Each step, every tip splits into `mult` new tips, so term n has tips × mult^(n − 1).
const expandingItems = f => (f.stage === 'make' && f.mode === 'dials' ? [1, 2, 3].map(n => ({ n, preview: true })) : layout(f));
const MAX_DRAWN_TIPS = 81;

function tipGlyph(x, y, r, glow) {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k;
    d += `M${x.toFixed(1)} ${y.toFixed(1)}l${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  }
  const color = glow ? '#9a86e0' : '#78b6ec';
  return `<g class="tip"${glow ? ' filter="url(#fp-glow)"' : ''}><path class="tip-line" d="${d}" stroke="${color}" stroke-width="${Math.max(1.2, r * 0.34).toFixed(1)}"/>`
    + `<path class="tip-line" d="${d}" stroke="#ffffff" stroke-width="${Math.max(0.5, r * 0.13).toFixed(1)}"/>`
    + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(1, r * 0.32).toFixed(1)}" fill="#ffffff" stroke="${color}" stroke-width=".8"/></g>`;
}

function frostSeg(x, y, x2, y2, w) {
  const d = `M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  return `<path d="${d}" stroke="#ffffff" stroke-width="${(w + 2).toFixed(1)}" stroke-linecap="round"/><path d="${d}" stroke="#9fc6ea" stroke-width="${w.toFixed(1)}" stroke-linecap="round"/>`;
}

// Draws one term as a radial frost figure of the given radius. Returns { svg, drawnTips, capped }.
function frostBurst(f, n, cx, cy, R) {
  const a = f.tips, r = f.mult;
  let splits = n - 1;
  // Too many tips to draw? Draw fewer levels and add a glowing halo to show there's more.
  let capped = false;
  while (a * r ** splits > MAX_DRAWN_TIPS) { splits -= 1; capped = true; }
  const arms = a > 1 ? a : splits > 0 ? r : 0;
  const levels = a > 1 ? splits + 1 : splits; // the arms are the first level
  if (!arms) return { svg: tipGlyph(cx, cy, Math.min(14, R * 0.4), false), drawnTips: 1, capped };
  const tips = a > 1 ? a * r ** splits : r ** splits;
  const tipR = Math.max(2.2, Math.min(9, (R * 2.2) / Math.sqrt(tips + 4)));
  let len0 = 0;
  for (let k = 0; k < levels; k++) len0 += 0.66 ** k;
  len0 = (R - tipR) / len0;
  let svg = '';
  const grow = (x, y, ang, wedge, len, level) => {
    const x2 = x + len * Math.cos(ang), y2 = y + len * Math.sin(ang);
    svg += frostSeg(x, y, x2, y2, Math.max(0.8, 2.4 - level * 0.45));
    if (level === levels - 1) { svg += tipGlyph(x2, y2, tipR, n > 1); return; }
    const child = wedge / r;
    // ×2 splits fan out wider so the frost fills its circle instead of growing in two narrow tufts.
    const fan = r === 2 ? 1.7 : 1;
    for (let k = 0; k < r; k++) grow(x2, y2, ang + (k - (r - 1) / 2) * child * fan, child, len * 0.66, level + 1);
  };
  for (let k = 0; k < arms; k++) {
    const wedge = (2 * Math.PI) / arms;
    grow(cx, cy, (arms === 2 ? 0 : -Math.PI / 2) + k * wedge, wedge * 0.86, len0, 0);
  }
  svg += `<circle cx="${cx}" cy="${cy}" r="${Math.max(2.5, R * 0.05).toFixed(1)}" fill="#ffffff" stroke="#78b6ec"/>`;
  if (capped) svg = `<circle cx="${cx}" cy="${cy}" r="${(R + 6).toFixed(1)}" fill="none" stroke="#c9b8f5" stroke-width="10" opacity=".35" filter="url(#fp-glow)"/>` + svg;
  return { svg, drawnTips: tips, capped };
}

// A badge showing a power, like 3 × 2¹¹, with a real raised exponent.
function powerBadge(cx, y, f, n, size) {
  const base = `${f.tips > 1 ? `${f.tips} × ` : ''}${f.mult}`;
  const w = Math.max(size.h * 1.6, (base.length + String(n - 1).length * 0.7) * size.ch + 26);
  return `<rect class="badge" x="${cx - w / 2}" y="${y}" width="${w}" height="${size.h}" rx="${size.h / 2}"/>`
    + `<text class="badge-text" x="${cx}" y="${y + size.h * 0.7}">${esc(base)}<tspan class="badge-sup" dy="${(-size.h * 0.28).toFixed(1)}">${n - 1}</tspan></text>`;
}

function drawExpanding(f, { grow, compact, showGaps }) {
  const size = compact ? SIZES.compact : SIZES.normal;
  const items = expandingItems(f);
  const split = items.findIndex(it => it.dots);
  let near = split < 0 ? items : items.slice(0, split);
  const far = split < 0 ? [] : items.slice(split).filter(it => !it.dots);
  // Show the latest few terms big enough to see the tips; earlier ones collapse into "⋯ 1–k".
  const keep = far.length ? 3 : 4;
  const hidden = Math.max(0, near.length - keep);
  near = near.slice(hidden);
  const hiddenW = hidden ? 50 : 0;
  const unit = (W - 60 - hiddenW) / Math.max(near.length, 3);
  const R = Math.max(26, Math.min(far.length ? 70 : 95, unit / 2 - 8));
  const cy = far.length ? 110 + R : 300 - size.h;
  let out = '';
  const x0 = (W - unit * near.length + hiddenW) / 2;
  if (hidden) out += `<text class="dots" x="${x0 - 30}" y="${cy + 8}">⋯</text><text class="term-label" x="${x0 - 30}" y="${cy + 32}">1–${near[0].n - 1}</text>`;
  const centers = [];
  near.forEach((it, k) => {
    const cx = x0 + unit * (k + 0.5);
    const animate = grow.has(it.n);
    let g;
    if (it.ghost) g = `<circle class="ghost" cx="${cx}" cy="${cy}" r="${R}"/>`;
    else g = frostBurst(f, it.n, cx, cy, R).svg;
    const label = it.preview ? `figure ${it.n}` : `term ${it.n}`;
    out += `<g ${it.ghost ? 'data-ghost=""' : `data-term="${it.n}"`} class="${animate ? 'appear' : ''}" style="animation-delay:${animate && grow.size > 1 ? (it.n - 1) * 0.15 : 0}s">${g}`
      + `${badge(cx, cy + R + 14, it.ghost ? '?' : num(f.terms(it.n)), it.ghost, size)}<text class="term-label" x="${cx}" y="${cy + R + 14 + size.label - 12}">${label}</text></g>`;
    centers.push({ n: it.n, cx, ghost: it.ghost });
  });
  if (showGaps) {
    for (let i = 1; i < centers.length; i++) {
      if (centers[i - 1].ghost) continue;
      out += `<text class="gap-label" x="${(centers[i].cx + centers[i - 1].cx) / 2}" y="${cy + 5}">× ${f.mult}</text>`;
    }
  }
  if (far.length) {
    const top1 = cy + R + size.h + size.label + 10;
    const R1 = Math.max(40, Math.min(92, (H - top1 - size.h - size.label - 30) / 2));
    const cy1 = top1 + R1 + 18;
    out += `<text class="dots" x="${W / 2}" y="${top1}">⋯ jumping ahead ⋯</text>`;
    far.forEach((it, k) => {
      const cx = W / 2 + (k - (far.length - 1) / 2) * (W / 2.4);
      const g = it.ghost ? `<circle class="ghost" cx="${cx}" cy="${cy1}" r="${R1}"/>` : frostBurst(f, it.n, cx, cy1, R1).svg;
      const b = it.ghost ? badge(cx, cy1 + R1 + 12, '?', true, size) : powerBadge(cx, cy1 + R1 + 12, f, it.n, size);
      out += `<g ${it.ghost ? 'data-ghost=""' : `data-term="${it.n}"`} class="${grow.has(it.n) ? 'appear' : ''}">${g}${b}`
        + `<text class="term-label" x="${cx}" y="${cy1 + R1 + 12 + size.label - 12}">term ${it.n}</text></g>`;
    });
  }
  return out;
}
