// Math helpers for Cozy Bakeshop: GCF/LCM, money in whole cents, and reading what students type.

export function gcd(...values) {
  return values.reduce((a, b) => {
    a = Math.abs(a); b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  });
}

export function lcm(...values) {
  return values.reduce((a, b) => Math.abs(a * b) / gcd(a, b));
}

/** Rounds dollars to the nearest cent (half a cent rounds up). */
export function roundCents(dollars) {
  return Math.round(dollars * 100 + 1e-9) / 100;
}

/** A percent of an amount in cents, rounded to the nearest cent. The percent is in hundredths (6.25% → 625). */
export function percentOfCents(cents, hundredthsOfPercent) {
  const total = cents * hundredthsOfPercent;
  const whole = Math.floor(total / 10000);
  return whole + (2 * (total - whole * 10000) >= 10000 ? 1 : 0);
}

const normalize = text => String(text ?? '')
  .replace(/[−‒–—]/g, '-')
  .replace(/[×xX·*⋅]/g, '*')
  .replace(/[\s,]/g, '');

/** Reads a typed number like "−36", "-$26.00", "$19.60", "1,200" or "25%". Returns NaN if it is not a number. */
export function parseNumber(text) {
  const s = normalize(text).replace(/%$/, '');
  const match = /^([+-])?(\$)?([+-])?(\d+(?:\.\d*)?|\.\d+)$/.exec(s);
  if (!match) return NaN;
  const [, sign1, dollar, sign2, digits] = match;
  if (sign1 && sign2) return NaN;
  if (sign2 && !dollar) return NaN;
  const value = Number(digits);
  return (sign1 || sign2) === '-' ? -value : value;
}

/**
 * Reads a number sentence that multiplies numbers, like "(−3) × 12", "12 × (−3)" or "(−4)(−15)".
 * Returns { factors, value } or { error } where error is 'empty', 'single-number', 'not-product' or 'unreadable'.
 */
export function parseSentence(text) {
  const s = normalize(text).replace(/\$/g, '');
  if (!s) return { error: 'empty' };
  if (/[÷/]/.test(s)) return { error: 'not-product' };
  if (/[^0-9.()+\-*]/.test(s)) return { error: 'unreadable' };
  let i = 0;
  const fail = error => { throw Object.assign(new Error(error), { code: error }); };

  function number() {
    const match = /^(\d+(?:\.\d+)?|\.\d+)/.exec(s.slice(i));
    if (!match) fail('unreadable');
    i += match[0].length;
    return Number(match[0]);
  }
  function factor() {
    let sign = 1, signs = 0;
    while (s[i] === '-' || s[i] === '+') { if (s[i] === '-') sign = -sign; signs++; i++; }
    if (signs > 1) fail('unreadable');
    if (s[i] === '(') {
      i++;
      const inner = product();
      if (s[i] !== ')') fail('unreadable');
      i++;
      inner[0] *= sign;
      return inner;
    }
    return [sign * number()];
  }
  function product() {
    const factors = factor();
    for (;;) {
      if (s[i] === '*') { i++; factors.push(...factor()); }
      else if (s[i] === '(') factors.push(...factor());
      else break;
    }
    return factors;
  }

  try {
    const factors = product();
    if (i < s.length) return { error: s[i] === '+' || s[i] === '-' ? 'not-product' : 'unreadable' };
    if (factors.length === 1) return { error: 'single-number' };
    return { factors: factors.map(f => (Object.is(f, -0) ? 0 : f)), value: factors.reduce((a, b) => a * b, 1) };
  } catch (error) {
    if (error.code) return { error: error.code };
    throw error;
  }
}

const cents = value => Math.round(Math.abs(value) * 100);

/**
 * Checks a typed number sentence against a situation: the same numbers (in any order), with the
 * same number of negative factors. `step` is { factors: [magnitudes], negatives, answer }.
 */
export function checkSentence(step, text) {
  const parsed = parseSentence(text);
  if (parsed.error) return { ok: false, reason: parsed.error };
  const want = step.factors.map(cents).sort((a, b) => a - b).join();
  const got = parsed.factors.map(cents).sort((a, b) => a - b).join();
  if (want !== got) return { ok: false, reason: 'wrong-numbers' };
  const negatives = parsed.factors.filter(f => f < 0).length;
  if (negatives < step.negatives) return { ok: false, reason: 'missing-negative' };
  if (negatives > step.negatives) return { ok: false, reason: 'extra-negative' };
  return { ok: true, value: parsed.value };
}

/**
 * Checks a complete equation like "(−3) × 12 = −36" (either side may hold the multiplication).
 * Reasons: hints 'empty', 'unreadable', 'no-equals', 'no-result', 'single-number', 'not-product';
 * mistakes 'wrong-numbers', 'missing-negative', 'extra-negative' (the setup) or 'wrong-result'.
 */
export function checkEquation(step, text) {
  const raw = String(text ?? '').trim();
  if (!raw) return { ok: false, reason: 'empty' };
  const sides = raw.split('=');
  if (sides.length === 1) return { ok: false, reason: 'no-equals' };
  if (sides.length > 2) return { ok: false, reason: 'unreadable' };
  let [left, right] = sides.map(side => side.trim());
  if (!left || !right) return { ok: false, reason: 'no-result' };
  if (!Number.isNaN(parseNumber(left)) && Number.isNaN(parseNumber(right))) [left, right] = [right, left];
  const result = parseNumber(right);
  if (Number.isNaN(result)) return { ok: false, reason: parseSentence(right).error === 'unreadable' ? 'unreadable' : 'no-result' };
  const setup = checkSentence(step, left);
  if (!setup.ok) return setup;
  if (Math.round(result * 100) !== Math.round(setup.value * 100)) return { ok: false, reason: 'wrong-result', value: setup.value };
  return { ok: true, value: setup.value };
}

/**
 * Works out typed math like "24 × 0.75 × 1.0625", "$42 × 18%" or "(3.00 − 2.40) ÷ 2.40".
 * Supports + − × ÷ (also x * / ·), parentheses, decimals, $ signs and percents (18% = 0.18).
 * Returns { value } or { error }.
 */
export function evaluateExpression(text) {
  const s = normalize(text).replace(/\$/g, '').replace(/÷/g, '/');
  if (!s) return { error: 'empty' };
  if (/[^0-9.()+\-*/%]/.test(s)) return { error: 'unreadable' };
  let i = 0;
  const fail = () => { throw Object.assign(new Error('unreadable'), { code: 'unreadable' }); };
  function number() {
    const match = /^(\d+(?:\.\d*)?|\.\d+)/.exec(s.slice(i));
    if (!match) fail();
    i += match[0].length;
    let value = Number(match[0]);
    if (s[i] === '%') { value /= 100; i++; }
    return value;
  }
  function factor() {
    if (s[i] === '-') { i++; return -factor(); }
    if (s[i] === '+') { i++; return factor(); }
    if (s[i] === '(') {
      i++;
      const value = expr();
      if (s[i] !== ')') fail();
      i++;
      if (s[i] === '%') { i++; return value / 100; }
      return value;
    }
    return number();
  }
  function term() {
    let value = factor();
    for (;;) {
      if (s[i] === '*') { i++; value *= factor(); }
      else if (s[i] === '/') { i++; const d = factor(); if (d === 0) throw Object.assign(new Error('divide'), { code: 'divide-by-zero' }); value /= d; }
      else if (s[i] === '(') value *= factor();
      else return value;
    }
  }
  function expr() {
    let value = term();
    for (;;) {
      if (s[i] === '+') { i++; value += term(); }
      else if (s[i] === '-') { i++; value -= term(); }
      else return value;
    }
  }
  try {
    const value = expr();
    if (i < s.length || !Number.isFinite(value)) return { error: 'unreadable' };
    return { value };
  } catch (error) {
    if (error.code) return { error: error.code };
    throw error;
  }
}
