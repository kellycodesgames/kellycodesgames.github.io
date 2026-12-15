// Reads a typed rule that uses n, like "(n + 2)² + 3" or "n(n+1)/2", and works it out for a value of n.
// Supports + − × ÷ * / ^, superscript ² and ³, brackets, and writing 2n or (n+1)(n+1) for multiplying.

const SUPERS = { '²': 2, '³': 3 };

function tokenize(text) {
  const src = String(text ?? '').toLowerCase()
    .replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  const tokens = [];
  for (let i = 0; i < src.length;) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/\d/.test(ch)) {
      let j = i;
      while (j < src.length && /[\d.]/.test(src[j])) j++;
      tokens.push({ t: 'num', v: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (ch === 'n') { tokens.push({ t: 'n' }); i++; continue; }
    if (SUPERS[ch]) { tokens.push({ t: 'sup', v: SUPERS[ch] }); i++; continue; }
    if ('+-*/^()'.includes(ch)) { tokens.push({ t: ch }); i++; continue; }
    return null;
  }
  return tokens;
}

// Turns the tokens into a function of n, or null if they don't make a rule.
function parse(tokens) {
  let i = 0;
  const peek = () => tokens[i]?.t;
  const startsFactor = () => ['num', 'n', '('].includes(peek());
  function expr() {
    let left = term();
    while (left && (peek() === '+' || peek() === '-')) {
      const op = tokens[i++].t;
      const right = term();
      if (!right) return null;
      const l = left;
      left = op === '+' ? n => l(n) + right(n) : n => l(n) - right(n);
    }
    return left;
  }
  function term() {
    let left = unary();
    while (left) {
      if (peek() === '*' || peek() === '/') {
        const op = tokens[i++].t;
        const right = unary();
        if (!right) return null;
        const l = left;
        left = op === '*' ? n => l(n) * right(n) : n => l(n) / right(n);
      } else if (startsFactor()) {
        const right = power();
        if (!right) return null;
        const l = left;
        left = n => l(n) * right(n);
      } else break;
    }
    return left;
  }
  function unary() {
    if (peek() === '-') { i++; const u = unary(); return u && (n => -u(n)); }
    if (peek() === '+') { i++; return unary(); }
    return power();
  }
  function power() {
    let base = primary();
    while (base && peek() === 'sup') { const k = tokens[i++].v; const b = base; base = n => b(n) ** k; }
    if (base && peek() === '^') {
      i++;
      const exp = unary();
      if (!exp) return null;
      const b = base;
      return n => b(n) ** exp(n);
    }
    return base;
  }
  function primary() {
    const tok = tokens[i];
    if (!tok) return null;
    if (tok.t === 'num') { i++; return () => tok.v; }
    if (tok.t === 'n') { i++; return n => n; }
    if (tok.t === '(') {
      i++;
      const inner = expr();
      if (!inner || peek() !== ')') return null;
      i++;
      return inner;
    }
    return null;
  }
  const fn = expr();
  return fn && i === tokens.length ? fn : null;
}

export function compileRule(text) {
  const tokens = tokenize(text);
  if (!tokens || !tokens.length) return null;
  const fn = parse(tokens);
  return fn ? { fn, usesN: tokens.some(t => t.t === 'n') } : null;
}

export function evaluateRule(text, n) {
  const rule = compileRule(text);
  if (!rule) return null;
  const v = rule.fn(n);
  return Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : null;
}

// True if the typed rule uses n and gives the same terms as want(n) for n = 1 to 8.
export function sameRule(text, want, ns = [1, 2, 3, 4, 5, 6, 7, 8]) {
  const rule = compileRule(text);
  if (!rule || !rule.usesN) return false;
  return ns.every(n => Math.abs(rule.fn(n) - want(n)) < 1e-9);
}
