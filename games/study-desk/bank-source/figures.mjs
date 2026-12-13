// Shared drawing helpers for problem figures (simple SVG, white background, Georgia labels).
export const svgWrap = (w, h, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" font-family="Georgia, serif" font-size="16">${body}</svg>`;
export const STROKE = 'stroke="#1d2a35" stroke-width="2"';
export const FILL = '#eef4f8', SHADE = '#b9d2e6';
export const text = (x, y, t, anchor = 'middle', size = 16) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}">${t}</text>`;
export const poly = (pts, fill = FILL, extra = '') => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" ${STROKE} ${extra}/>`;
export const line = (a, b, extra = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${STROKE} ${extra}/>`;

/** An n-by-n grid of unit squares. */
export function squareGrid(n, s = 50, m = 20) {
  let body = poly([[m, m], [m + n * s, m], [m + n * s, m + n * s], [m, m + n * s]]);
  for (let i = 1; i < n; i++) body += line([m + i * s, m], [m + i * s, m + n * s]) + line([m, m + i * s], [m + n * s, m + i * s]);
  return svgWrap(2 * m + n * s, 2 * m + n * s, body, `A ${n} by ${n} grid of small squares.`);
}

/** Simple bar chart. bars: [[label, value]], yMax, yStep. */
export function barChart(bars, { yMax, yStep, title = '', yLabel = '' }) {
  const W = 360, H = 240, L = 50, B = 200, T = 30, bw = 40, gap = (W - L - 20 - bars.length * bw) / (bars.length + 1);
  const y = v => B - ((B - T) * v) / yMax;
  let body = text(W / 2, 18, title, 'middle', 15);
  for (let v = 0; v <= yMax; v += yStep) body += `<line x1="${L}" y1="${y(v)}" x2="${W - 20}" y2="${y(v)}" stroke="#c9d3db" stroke-width="1"/>` + text(L - 8, y(v) + 5, v, 'end', 13);
  bars.forEach(([lab, v], i) => {
    const x = L + gap + i * (bw + gap);
    body += `<rect x="${x}" y="${y(v)}" width="${bw}" height="${B - y(v)}" fill="${SHADE}" ${STROKE}/>` + text(x + bw / 2, B + 18, lab, 'middle', 13);
  });
  body += line([L, T - 6], [L, B]) + line([L, B], [W - 20, B]);
  if (yLabel) body += `<text x="14" y="${(T + B) / 2}" font-size="13" text-anchor="middle" transform="rotate(-90 14 ${(T + B) / 2})">${yLabel}</text>`;
  return svgWrap(W, H, body, `Bar chart: ${title}. ${bars.map(([l, v]) => `${l} ${v}`).join(', ')}.`);
}
