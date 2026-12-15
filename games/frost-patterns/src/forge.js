// The Frost forge: make a pattern (Adding or Repeating), then predict terms. No web page code here.
import { sameRule } from './expr.js';
import { termAt, nthFormula, formatFormula, parseAnswer, parseFormula, cycleSpot, cycleItems, sup } from './rules.js';

export const MODES = ['dials', 'fill', 'write'];
export const MODE_LABELS = { dials: 'Dials', fill: 'Fill in the rule', write: 'Write the rule' };
export const DIAL_LIMITS = { start: { min: -20, max: 50 }, step: { min: -12, max: 12 }, side: { min: 1, max: 6 }, extra: { min: 0, max: 12 } };

const int = (random, lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
const signed = (x, first = false) => (x < 0 ? `${first ? '' : ' '}− ${Math.abs(x)}` : `${first ? '' : ' '}+ ${x}`);
const clamp = (v, { min, max }) => Math.min(max, Math.max(min, v));

export function createForge({ kind = 'adding', mode = 'dials', random = Math.random } = {}) {
  if (kind === 'repeating') return createRepeating(mode, random);
  if (kind === 'squares') return createSquares(mode, random);
  const f = {
    kind, mode, stage: 'make', next: 0, revealed: [], start: 3, step: 4,
    targets: [6, 7, int(random, 10, 15), int(random, 30, 100)],
    pattern() { return { kind: 'arith', first: this.start, step: this.step }; },
    terms(n) { return termAt(this.pattern(), n); },
    shown() { return [1, 2, 3, 4, 5].map(n => this.terms(n)); },
    formula() { return nthFormula(this.pattern()); },
    ruleText() { return `term n = ${formatFormula(this.formula())}`; },
  };
  if (mode !== 'dials') {
    const down = random() < 0.3;
    f.step = down ? -int(random, 3, 9) : int(random, 3, 12);
    f.start = down ? int(random, 40, 90) : int(random, -10, 30);
  }
  return f;
}

export function setDial(f, key, value) {
  if (f.stage !== 'make' || f.mode !== 'dials') return;
  let v = clamp(Math.round(Number(value) || 0), DIAL_LIMITS[key]);
  if (key === 'step' && v === 0) v = f.step > 0 ? -1 : 1;
  f[key] = v;
}

export function castDials(f) {
  if (f.mode !== 'dials' || f.stage !== 'make') return { ok: false, message: '' };
  if (f.kind === 'repeating') {
    if (f.block.length < 2) return { ok: false, message: 'Add at least 2 crystals to your block.' };
    const typed = f.block.join('');
    f.block = shortestBlock(f.block);
    f.setup();
    f.stage = 'predict';
    const shorter = f.block.join('') !== typed;
    return { ok: true, message: shorter ? `${typed} is really ${f.block.join('')} repeating, so your block is ${f.block.join('')}.` : '' };
  }
  f.stage = 'predict';
  return { ok: true, message: '' };
}

// Check a rule for the shown icicles: { a, b } blanks (fill) or { text } (write).
export function castRule(f, typed) {
  if (f.kind === 'repeating') return castRepeatingRule(f, typed);
  if (f.kind === 'squares') return castSquaresRule(f, typed);
  const want = f.formula();
  let ok = false;
  if (f.mode === 'fill') ok = parseAnswer(typed.a) === want.a && parseAnswer(typed.b) === want.b;
  if (f.mode === 'write') {
    const got = parseFormula(typed.text);
    ok = !!got && got.a === want.a && got.b === want.b;
  }
  if (!ok) {
    return { correct: false, message: `Not yet. Test your rule: with n = 1 it should make ${f.terms(1)}, and with n = 2 it should make ${f.terms(2)}.` };
  }
  f.stage = 'predict';
  return { correct: true, message: `The rule works! ${f.ruleText()}` };
}

function explainTarget(f, i) {
  if (f.kind === 'repeating') return explainRepeating(f, i);
  if (f.kind === 'squares') return explainSquares(f, i);
  const n = f.targets[i];
  const v = f.terms(n);
  if (i < 2) return `${f.terms(n - 1)}${signed(f.step)} = ${v}`;
  if (i === 2) {
    const k = n - 7;
    return `Term 7 is ${f.terms(7)}. ${k} more steps of ${signed(f.step, true).replace(' ', '')}: ${f.terms(7)}${signed(f.step).replace(/\d+$/, `${k} × ${Math.abs(f.step)}`)} = ${v}`;
  }
  const { a, b } = f.formula();
  return `Your rule: ${a} × ${n}${b === 0 ? '' : signed(b)} = ${v}`;
}

export function hintFor(f, level) {
  if (f.kind === 'repeating') return repeatingHints(f)[Math.min(level, HINT_COUNT - 1)];
  if (f.kind === 'squares') return squaresHints(f)[Math.min(level, HINT_COUNT - 1)];
  const i = f.next;
  const n = f.targets[i];
  const { a, b } = f.formula();
  const change = f.step > 0 ? `grows by ${f.step}` : `shrinks by ${Math.abs(f.step)}`;
  const hints = i < 2
    ? [`Each icicle ${change}.`, `Term ${n - 1} is ${f.terms(n - 1)}. Then ${f.step > 0 ? 'add' : 'take away'} ${Math.abs(f.step)}.`]
    : i === 2
      ? [`From term 7 to term ${n} is ${n - 7} steps.`, `${f.terms(7)}${signed(f.step).replace(/\d+$/, `${n - 7} × ${Math.abs(f.step)}`)}`]
      : [`Too far to count! Use your rule: ${f.ruleText()}.`, `Put n = ${n} in: ${a} × ${n}${b === 0 ? '' : signed(b)}`];
  return hints[Math.min(level, hints.length - 1)];
}
export const HINT_COUNT = 2;

export function predict(f, text) {
  if (f.stage !== 'predict') return { correct: false, message: '' };
  const n = f.targets[f.next];
  const got = f.kind === 'repeating' ? String(text ?? '').trim().toUpperCase() || null : parseAnswer(text);
  if (got === null) return { correct: false, message: f.kind === 'repeating' ? 'Type your answer first.' : 'Type a number first.' };
  if (got !== f.terms(n)) {
    return { correct: false, message: f.next < 2 ? 'Not yet. Look at how much each icicle changes.' : 'Not yet. Try again, or melt a hint.' };
  }
  const explain = explainTarget(f, f.next);
  f.revealed.push(n);
  f.next += 1;
  if (f.next === f.targets.length) f.stage = 'done';
  return { correct: true, message: `Yes! Term ${n} is ${f.terms(n)}.`, explain };
}

// ---- Which ways of making a pattern are open ----
// Each kind of pattern unlocks separately.
export const createProgress = ({ all = false } = {}) => ({ done: new Set(), all });
export function unlockedModes(p, kind = 'adding') {
  if (p.all) return [...MODES];
  const open = ['dials'];
  if (p.done.has(`${kind}:dials`)) open.push('fill');
  if (p.done.has(`${kind}:fill`)) open.push('write');
  return open;
}
export const recordFinish = (p, mode, kind = 'adding') => { p.done.add(`${kind}:${mode}`); };

// ---------- Repeating patterns ----------
const DECIMALS = [['1/7', '142857'], ['2/7', '285714'], ['3/7', '428571'], ['1/13', '076923'], ['5/11', '45'], ['2/27', '074'], ['4/37', '108'], ['7/11', '63']];
const WORDS = ['FROST', 'ICE', 'SNOW', 'GLACIER', 'CRYSTAL'];
const POWER_BASES = [2, 3, 7, 8, 9, 4];
export const BLOCK_MAX = 8;

// The shortest block that makes the same pattern, e.g. 3535 → 35.
export function shortestBlock(items) {
  for (let k = 1; k <= items.length; k++) {
    if (items.length % k === 0 && items.every((x, i) => x === items[i % k])) return items.slice(0, k);
  }
  return items;
}

function createRepeating(mode, random) {
  const f = {
    kind: 'repeating', mode, stage: 'make', next: 0, revealed: [], block: [], source: 'own', label: '',
    terms(n) { return this.block[cycleSpot(n, this.block.length).spot - 1]; },
    shownCount() { return Math.min(12, Math.max(5, this.block.length + 2)); },
    shown() { return Array.from({ length: this.shownCount() }, (_, i) => this.terms(i + 1)); },
    ruleText() { return `block ${this.block.join('')} · repeats every ${this.block.length}`; },
    setup() {
      const c = this.shownCount();
      this.targets = [c + 1, c + 2, Math.max(c + 3, int(random, 15, 25)), int(random, 50, 200)];
    },
  };
  if (mode !== 'dials') {
    const r = random();
    if (r < 0.45) {
      const [frac, digits] = DECIMALS[Math.floor(random() * DECIMALS.length)];
      Object.assign(f, { source: 'decimal', block: digits.split(''), label: `${frac} as a decimal`, unit: 'digit after the decimal point' });
    } else if (r < 0.8) {
      const base = POWER_BASES[Math.floor(random() * POWER_BASES.length)];
      Object.assign(f, { source: 'powers', block: cycleItems({ kind: 'power-ones', base }).map(String), label: `Ones digits of ${base}¹, ${base}², ${base}³, …`, base });
    } else {
      const word = WORDS[Math.floor(random() * WORDS.length)];
      Object.assign(f, { source: 'word', block: word.split(''), label: `${word}${word}${word}…` });
    }
  }
  f.setup();
  return f;
}

export function setBlock(f, text) {
  if (f.kind !== 'repeating' || f.stage !== 'make' || f.mode !== 'dials') return;
  f.block = String(text ?? '').replace(/\D/g, '').slice(0, BLOCK_MAX).split('');
  f.setup();
}

const cleanBlock = text => String(text ?? '').toUpperCase().replace(/[\s,.;·-]/g, '');

function castRepeatingRule(f, typed) {
  const L = f.block.length;
  const ok = f.mode === 'fill' ? parseAnswer(typed.every) === L : cleanBlock(typed.text) === f.block.join('');
  if (!ok) {
    return { correct: false, message: f.mode === 'fill'
      ? 'Not yet. Find where the pattern starts over, and count the crystals before that.'
      : 'Not yet. Start with term 1 and stop just before the pattern starts over.' };
  }
  f.stage = 'predict';
  return { correct: true, message: `That's the rule! ${f.ruleText()}` };
}

function explainRepeating(f, i) {
  const n = f.targets[i];
  const L = f.block.length;
  const { laps, leftover, spot } = cycleSpot(n, L);
  const v = f.terms(n);
  if (i < 2) return `Term ${n} is spot ${spot} of the block: ${v}`;
  const what = f.source === 'powers' ? `the ones digit of ${f.base}${sup(n)}` : `term ${n}`;
  return `${n} = ${laps} × ${L} + ${leftover}, so ${what} lands on spot ${spot}: ${v}${leftover === 0 ? ' (a leftover of 0 means the last spot)' : ''}`;
}

function repeatingHints(f) {
  const i = f.next;
  const n = f.targets[i];
  const L = f.block.length;
  const { laps, leftover } = cycleSpot(n, L);
  if (i < 2) return [`The block ${f.block.join('')} repeats every ${L}.`, `Term ${n - L} was ${f.terms(n - L)}, and every ${L} terms it comes round again.`];
  return [`The block repeats every ${L}. Count whole laps of ${L}.`, `${n} ÷ ${L} = ${laps} laps with ${leftover} left over.`];
}

// ---------- Squares: figure n is a square (n + d) by (n + d), plus some extra tiles ----------
function createSquares(mode, random) {
  const f = {
    kind: 'squares', mode, stage: 'make', next: 0, revealed: [], side: 1, extra: 0,
    targets: [6, 7, int(random, 10, 15), int(random, 20, 60)],
    sideOf(n) { return n + this.side - 1; },
    terms(n) { return this.sideOf(n) ** 2 + this.extra; },
    shown() { return [1, 2, 3, 4, 5].map(n => this.terms(n)); },
    ruleText() {
      const d = this.side - 1;
      return `term n = ${d === 0 ? 'n²' : `(n + ${d})²`}${this.extra ? ` + ${this.extra}` : ''}`;
    },
  };
  if (mode !== 'dials') {
    const r = random();
    f.side = r < 0.3 ? 1 : int(random, 2, 4);
    f.extra = r < 0.6 ? 0 : int(random, 1, 9);
  }
  return f;
}

function castSquaresRule(f, typed) {
  const want = n => f.terms(n);
  const ok = f.mode === 'fill'
    ? parseAnswer(typed.d) === f.side - 1 && parseAnswer(typed.c) === f.extra
    : sameRule(typed.text, want);
  if (!ok) return { correct: false, message: `Not yet. Test your rule: with n = 1 it should make ${f.terms(1)}, and with n = 2 it should make ${f.terms(2)}.` };
  f.stage = 'predict';
  return { correct: true, message: `That's the rule! ${f.ruleText()}` };
}

function squareSum(f, n) {
  const s = f.sideOf(n);
  return f.extra ? `${s}² + ${f.extra} = ${s * s} + ${f.extra} = ${f.terms(n)}` : `${s}² = ${f.terms(n)}`;
}

function explainSquares(f, i) {
  const n = f.targets[i];
  const s = f.sideOf(n);
  if (i < 3) return `Figure ${n} is ${s} by ${s}${f.extra ? `, plus ${f.extra} extra` : ''}: ${squareSum(f, n)}`;
  const d = f.side - 1;
  const inside = d === 0 ? `${n}²` : `(${n} + ${d})²`;
  return `Your rule: ${inside}${f.extra ? ` + ${f.extra}` : ''} = ${s}²${f.extra ? ` + ${f.extra}` : ''} = ${f.terms(n)}`;
}

function squaresHints(f) {
  const i = f.next;
  const n = f.targets[i];
  const s = f.sideOf(n);
  if (i < 3) {
    return [
      `Each figure is a square one tile wider than the last${f.extra ? `, plus the same ${f.extra} extra tiles` : ''}.`,
      `Figure ${n} is ${s} by ${s}${f.extra ? `, then add ${f.extra}` : ''}.`,
    ];
  }
  return [`Too far to draw! Use your rule: ${f.ruleText()}.`, `Put n = ${n} in: the square is ${s} by ${s}${f.extra ? `, then add ${f.extra}` : ''}.`];
}
