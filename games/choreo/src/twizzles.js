// Choreo: twizzle math (no web page code).
// The skater starts `start` metres past the start line; each twizzle travels `step` metres.
// So twizzle n is at step × n + start.

export const RINK_LENGTH = 60; // metres

export const TWIZZLE_LEVELS = [
  { level: 1, name: 'Start at 0 m', starts: [0], steps: [3, 4, 5, 6], showWorking: true, ruleFirst: false, farChoices: false },
  { level: 2, name: 'Start further in', starts: [1, 2, 3, 4, 5], steps: [3, 4, 5, 6], showWorking: true, ruleFirst: false, farChoices: false },
  { level: 3, name: 'Write the rule first', starts: [1, 2, 3, 4, 5, 6, 7, 8, 9], steps: [3, 4, 5, 6, 7, 8, 9], showWorking: false, ruleFirst: true, farChoices: true },
];

export const positionAt = ({ start, step }, n) => start + step * n;
export const workingFor = ({ start, step }, n) => `${step} × ${n}${start ? ` + ${start}` : ''}`;
export const ruleText = ({ start, step }) => `${step} × n${start ? ` + ${start}` : ''}`;

// Reads "151", "151 m" or working like "3 × 50 + 1". Only numbers, + − × ÷ and brackets are
// allowed; anything else gives null. (A small parser: no eval.)
export function readAnswer(text) {
  const src = String(text).trim().replace(/\s*m\s*$/i, '')
    .replace(/[×xX*]/g, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-');
  if (!src || /[^0-9.+\-*/() ]/.test(src)) return null;
  const tokens = src.match(/\d+(\.\d+)?|[+\-*/()]/g);
  if (!tokens || tokens.join('') !== src.replace(/ /g, '')) return null;
  let i = 0;
  const peek = () => tokens[i];
  const number = () => {
    const t = tokens[i];
    if (t === '(') { i++; const v = sum(); if (tokens[i++] !== ')') throw 0; return v; }
    if (t === '-') { i++; return -number(); }
    if (!/^\d/.test(t ?? '')) throw 0;
    i++; return Number(t);
  };
  const product = () => {
    let v = number();
    while (peek() === '*' || peek() === '/') {
      const op = tokens[i++], w = number();
      if (op === '/' && w === 0) throw 0;
      v = op === '*' ? v * w : v / w;
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (peek() === '+' || peek() === '-') { const op = tokens[i++]; const w = product(); v = op === '+' ? v + w : v - w; }
    return v;
  };
  try {
    const v = sum();
    return i === tokens.length && Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : null;
  } catch { return null; }
}

// "151 m, about 2½ rinks long".
export function rinkNote(m) {
  if (m < RINK_LENGTH) return `${m} m, still on the rink`;
  if (m === RINK_LENGTH) return `${m} m, exactly one rink long`;
  const halves = Math.round((m / RINK_LENGTH) * 2);
  const whole = Math.floor(halves / 2), half = halves % 2 ? '½' : '';
  return `${m} m, about ${whole || ''}${half} rink${halves > 2 ? 's' : ''} long`;
}

// Four answers for a hard far twizzle: the right one and three common mistakes.
export function choicesFor(p, n, random = Math.random) {
  const right = positionAt(p, n);
  const mistakes = [
    p.step * n,                 // forgot the start
    positionAt(p, n - 1),       // one twizzle too few
    positionAt(p, n + 1),       // one twizzle too many
    (p.step + p.start) * n,     // multiplied the start too
  ].filter((v, k, all) => v !== right && all.indexOf(v) === k);
  const wrong = [];
  const pool = [...mistakes];
  while (wrong.length < 3 && pool.length) wrong.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  const all = [right, ...wrong];
  for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; }
  return all;
}
