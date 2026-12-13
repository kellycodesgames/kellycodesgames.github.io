// Shared helpers for the SHSAT-style bank: number formatting and figures.
// Exact fractions and the basic drawing helpers come from the Hunter bank, so both banks draw alike.
export { F, Frac } from '../../study-desk/bank-source/frac.mjs';
export { svgWrap, text, poly, line, STROKE, FILL, SHADE, barChart } from '../../study-desk/bank-source/figures.mjs';
import { Frac } from '../../study-desk/bank-source/frac.mjs';
import { svgWrap, text, line } from '../../study-desk/bank-source/figures.mjs';

export const TOPICS = {
  NUM: 'Numbers and operations',
  PCT: 'Percents',
  RATIO: 'Ratios, rates and proportions',
  ALG: 'Expressions, equations and inequalities',
  GEO: 'Geometry and measurement',
  STAT: 'Statistics and probability',
  SENSE: 'Number sense and counting',
};

export const MINUS = '−';
const num = v => (v instanceof Frac ? v.value : Number(v));
const sign = (t, neg) => (neg ? MINUS + t : t);

/** A plain number: 1,250 or −3.75 (rounds away float noise). */
export function n(v, digits = 6) {
  const x = Number(num(v).toFixed(digits));
  const [int, dec] = String(Math.abs(x)).split('.');
  return sign(Number(int).toLocaleString('en-US') + (dec ? '.' + dec : ''), x < 0);
}
/** A fraction in lowest terms: 3/4, −5/12, or a whole number. */
export function frac(v) { const f = Frac.of(v); return f.d === 1 ? n(f.n) : sign(`${Math.abs(f.n)}/${f.d}`, f.n < 0); }
/** A mixed number when bigger than 1: 2 1/4, −1 2/3. */
export function mixed(v) {
  const f = Frac.of(v); if (f.d === 1) return n(f.n);
  const a = Math.abs(f.n), w = Math.floor(a / f.d), r = a % f.d;
  return sign(w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`, f.n < 0);
}
/** Money: $1,250 for whole dollars, $11.52 otherwise. */
export const money = v => { const x = Math.round(num(v) * 100) / 100; return sign('$' + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 }), x < 0); };
export const money2 = v => { const x = num(v); return sign('$' + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), x < 0); };
export const pct = v => n(v) + '%';
export const unit = u => v => `${n(v)} ${u}`;
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ---------- figures ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** An HTML table, like the data tables on the test. rows: arrays of cells. */
export function table(caption, head, rows, label) {
  return `<table class="fig-table" aria-label="${esc(label || caption)}"><caption>${esc(caption)}</caption><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

/** A number line from lo to hi with tick labels every `every`, and labeled points {x, label}. */
export function numberLine(lo, hi, { every = 1, points = [], ticks = 1, label } = {}) {
  const W = 460, m = 30, y = 60, X = v => m + ((v - lo) / (hi - lo)) * (W - 2 * m);
  let b = line([10, y], [W - 10, y]) + `<path d="M10 ${y} l10 -6 v12z M${W - 10} ${y} l-10 -6 v12z" fill="#1d2a35"/>`;
  for (let v = lo; v <= hi + 1e-9; v += ticks) {
    const major = Math.abs(((v - lo) / every) - Math.round((v - lo) / every)) < 1e-9;
    b += line([X(v), y - (major ? 8 : 5)], [X(v), y + (major ? 8 : 5)]);
    if (major) b += text(X(v), y + 28, n(v), 'middle', 15);
  }
  for (const p of points) b += `<circle cx="${X(p.x)}" cy="${y}" r="5" fill="#1d2a35"/>` + text(X(p.x), y - 16, p.label, 'middle', 16);
  return svgWrap(W, 100, b, label || `A number line from ${n(lo)} to ${n(hi)}.`);
}

/** A box plot on a scale. five = [min, q1, median, q3, max]. */
export function boxPlot(rows, { lo, hi, every, title, label }) {
  const W = 460, m = 30, X = v => m + ((v - lo) / (hi - lo)) * (W - 2 * m), rowH = 56, top = title ? 34 : 10;
  let b = title ? text(W / 2, 20, title, 'middle', 15) : '';
  rows.forEach(({ name, five }, i) => {
    const y = top + i * rowH + 26, [mn, q1, md, q3, mx] = five.map(X);
    if (name) b += text(m, y - 20, name, 'start', 14);
    b += line([mn, y], [q1, y]) + line([q3, y], [mx, y]) + line([mn, y - 9], [mn, y + 9]) + line([mx, y - 9], [mx, y + 9]);
    b += `<rect x="${q1}" y="${y - 13}" width="${q3 - q1}" height="26" fill="#eef4f8" stroke="#1d2a35" stroke-width="2"/>` + line([md, y - 13], [md, y + 13]);
  });
  const ay = top + rows.length * rowH + 14;
  b += line([10, ay], [W - 10, ay]);
  for (let v = lo; v <= hi + 1e-9; v += every / 2) {
    const major = Math.abs((v - lo) / every - Math.round((v - lo) / every)) < 1e-9;
    b += line([X(v), ay - (major ? 7 : 4)], [X(v), ay + (major ? 7 : 4)]);
    if (major) b += text(X(v), ay + 24, n(v), 'middle', 14);
  }
  return svgWrap(W, ay + 34, b, label);
}

/** A coordinate grid (first quadrant) with an optional shaded polygon, points and lines. */
export function grid({ xMax, yMax, step, unitPx = 14, shade, points = [], segments = [], xLabel = 'x', yLabel = 'y', label }) {
  const m = 40, W = xMax * unitPx + m + 30, H = yMax * unitPx + m + 20, X = x => m + x * unitPx, Y = y => H - m + 10 - y * unitPx;
  let b = '';
  for (let x = 0; x <= xMax; x += step) b += `<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(yMax)}" stroke="#c9d4dc" stroke-width="1"/>` + (x ? text(X(x), Y(0) + 20, n(x), 'middle', 13) : '');
  for (let y = 0; y <= yMax; y += step) b += `<line x1="${X(0)}" y1="${Y(y)}" x2="${X(xMax)}" y2="${Y(y)}" stroke="#c9d4dc" stroke-width="1"/>` + (y ? text(X(0) - 8, Y(y) + 5, n(y), 'end', 13) : '');
  if (shade) b += `<polygon points="${shade.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="#b9d2e6" stroke="#1d2a35" stroke-width="2"/>`;
  for (const [a, c] of segments) b += line([X(a[0]), Y(a[1])], [X(c[0]), Y(c[1])], 'stroke-width="2.5"');
  b += line([X(0), Y(0)], [X(xMax) + 14, Y(0)]) + line([X(0), Y(0)], [X(0), Y(yMax) - 14]);
  b += text(X(xMax) + 20, Y(0) + 5, xLabel, 'start', 15) + text(X(0), Y(yMax) - 20, yLabel, 'middle', 15) + text(X(0) - 10, Y(0) + 18, 'O', 'end', 14);
  for (const p of points) b += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="#1d2a35"/>` + (p.label ? text(X(p.x) + 8, Y(p.y) - 8, p.label, 'start', 14) : '');
  return svgWrap(W, H, b, label);
}
