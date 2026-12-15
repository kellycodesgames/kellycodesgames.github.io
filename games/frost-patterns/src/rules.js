// Frost Patterns: shared math helpers (no web page code), so they can be checked on their own.

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = n => String(n).split('').map(d => SUP[d]).join('');
const powerOnesCycle = base => {
  const out = [];
  let d = base % 10;
  while (!out.includes(d)) { out.push(d); d = (d * base) % 10; }
  return out;
};

// The block that repeats, for patterns drawn on the frost wheel.
export const cycleItems = p => (p.kind === 'cycle' ? [...p.items] : powerOnesCycle(p.base));

// The value of term n (n starts at 1).
export function termAt(p, n) {
  switch (p.kind) {
    case 'cycle': return p.items[cycleSpot(n, p.items.length).spot - 1];
    case 'arith': return p.first + (n - 1) * p.step;
    case 'square': return n * n;
    case 'triangle': return (n * (n + 1)) / 2;
    case 'border-inside': return Math.max(0, n - 2) ** 2;
    case 'power-ones': {
      const c = powerOnesCycle(p.base);
      return c[cycleSpot(n, c.length).spot - 1];
    }
    default: throw new Error(`Unknown pattern kind: ${p.kind}`);
  }
}

// Where term n lands in a cycle of `length`: whole laps, the leftover, and the spot (1..length).
export function cycleSpot(n, length) {
  const laps = Math.floor(n / length);
  const leftover = n % length;
  return { laps, leftover, spot: leftover === 0 ? length : leftover };
}

// For an adding pattern, term n = a·n + b.
export const nthFormula = p => ({ a: p.step, b: p.first - p.step });

export function formatFormula({ a, b }) {
  const an = a === 1 ? 'n' : a === -1 ? '−n' : `${a < 0 ? '−' : ''}${Math.abs(a)}n`;
  if (b === 0) return an;
  if (a < 0) return `${b} − ${Math.abs(a) === 1 ? '' : Math.abs(a)}n`;
  return `${an} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
}

const clean = text => String(text ?? '').replace(/[−–—]/g, '-').replace(/[\s,]/g, '');

export function parseAnswer(text) {
  const t = clean(text);
  return /^-?\d+$/.test(t) ? Number(t) : null;
}

// Reads a linear formula like "4n-1", "-1+4n", "n*4 - 1" into { a, b }, or null.
export function parseFormula(text) {
  const t = clean(text).toLowerCase().replace(/[×*·]/g, '');
  if (!t || !/^[-+0-9n]+$/.test(t)) return null;
  const parts = t.match(/[+-]?[^+-]+/g);
  if (!parts || parts.join('') !== t) return null;
  let a = 0, b = 0, sawN = false;
  for (const part of parts) {
    const m = part.match(/^([+-]?)(\d*)(n?)(\d*)$/);
    if (!m || (m[3] === '' && (m[2] === '' || m[4] !== '')) || (m[2] && m[4])) return null;
    const sign = m[1] === '-' ? -1 : 1;
    const digits = m[2] || m[4];
    if (m[3]) { sawN = true; a += sign * (digits ? Number(digits) : 1); } else b += sign * Number(digits);
  }
  return sawN ? { a, b } : null;
}
