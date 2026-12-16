// Choreo: Programs (no web page code). Students build skating programs from a menu of elements
// under some rules, then count how many different programs fit the rules.
//   Level 1 'each':   one element per slot (multiply the choices)
//   Level 2 'order':  given elements in any order (arrangements), sometimes with a rule
//   Level 3 'choose': pick k jumps for a tray; order doesn't matter
//   Level 4:          'each' or 'choose' with a rule that cuts the count
// Every count is found by listing the programs (allPrograms), so the working can be checked.
import { readAnswer } from './twizzles.js';

export const ELEMENTS = [
  { key: 'toe loop', kind: 'jump', name: 'Toe loop' }, { key: 'salchow', kind: 'jump', name: 'Salchow' },
  { key: 'loop', kind: 'jump', name: 'Loop' }, { key: 'flip', kind: 'jump', name: 'Flip' },
  { key: 'lutz', kind: 'jump', name: 'Lutz' }, { key: 'axel', kind: 'jump', name: 'Axel' },
  { key: 'waltz', kind: 'jump', name: 'Waltz jump' },
  { key: 'upright', kind: 'spin', name: 'Upright spin' }, { key: 'sit', kind: 'spin', name: 'Sit spin' },
  { key: 'camel', kind: 'spin', name: 'Camel spin' },
  { key: 'straight', kind: 'steps', name: 'Straight-line steps' }, { key: 'circular', kind: 'steps', name: 'Circular steps' },
  { key: 'spiral', kind: 'glide', name: 'Spiral' }, { key: 'spread', kind: 'glide', name: 'Spread eagle' },
];
export const element = key => ELEMENTS.find(e => e.key === key);
const kindOf = key => element(key).kind;
const keysOf = kind => ELEMENTS.filter(e => e.kind === kind).map(e => e.key);

export const BUILD_LEVELS = [
  { level: 1, name: 'Pick one of each' },
  { level: 2, name: 'Order matters' },
  { level: 3, name: 'Choose a few' },
  { level: 4, name: 'Rules that cut the count' },
];
export const HINT_COUNT = 2;
export const WINS_TO_PASS = 3;

export const RULES = {
  'jump-first': { text: 'A jump must come first', test: p => kindOf(p[0]) === 'jump' },
  'spin-not-first': { text: 'The spin can’t come first', test: p => kindOf(p[0]) !== 'spin' },
  'no-axel-camel': { text: 'No camel spin straight after an axel', test: p => !p.some((x, i) => x === 'axel' && p[i + 1] === 'camel') },
  'at-least-one-axel': { text: 'At least one of the jumps must be an axel', test: p => p.includes('axel') },
};

// ---------- listing every program ----------
const product = lists => lists.reduce((acc, list) => acc.flatMap(a => list.map(x => [...a, x])), [[]]);
function permutations(items) {
  if (items.length <= 1) return [items.slice()];
  return items.flatMap((x, i) => permutations(items.filter((_, j) => j !== i)).map(p => [x, ...p]));
}
function choose(items, k, from = 0) {
  if (k === 0) return [[]];
  const out = [];
  for (let i = from; i <= items.length - k; i++) for (const rest of choose(items, k - 1, i + 1)) out.push([items[i], ...rest]);
  return out;
}
export function allPrograms(r) {
  const raw = r.type === 'each' ? product(r.slots) : r.type === 'order' ? permutations(r.items) : choose(r.options, r.k);
  return r.rule ? raw.filter(RULES[r.rule].test) : raw;
}

export function makeRound(spec) {
  const r = { built: [], hints: 0, done: false, solved: false, ...spec };
  r.answer = allPrograms(r).length;
  return r;
}

// ---------- the working, written out ----------
const fall = (n, terms) => Array.from({ length: terms }, (_, i) => n - i);
const mult = list => list.reduce((a, b) => a * b, 1);
const fact = n => mult(fall(n, n));
const C = (n, k) => mult(fall(n, k)) / fact(k);

export function workingFor(r) {
  const n = r.answer;
  if (r.type === 'each') {
    const sizes = r.slots.map(s => s.length), total = mult(sizes);
    if (!r.rule) return `${sizes.join(' × ')} = ${total}`;
    const rest = sizes.slice(2), bad = total - n;
    return `${sizes.join(' × ')} = ${total}, take away the ${['1', '1', ...rest].join(' × ')} = ${bad} with an axel then a camel spin: ${total} − ${bad} = ${n}`;
  }
  if (r.type === 'order') {
    const len = r.items.length;
    const first = r.rule === 'jump-first' ? r.items.filter(x => kindOf(x) === 'jump').length
      : r.rule === 'spin-not-first' ? r.items.filter(x => kindOf(x) !== 'spin').length : len;
    return `${[first, ...fall(len - 1, len - 1)].join(' × ')} = ${n}`;
  }
  const m = r.options.length, k = r.k;
  if (!r.rule) {
    const ordered = mult(fall(m, k));
    return `${fall(m, k).join(' × ')} = ${ordered} in order; each choice of ${k} is counted ${fall(k, k).join(' × ')} = ${fact(k)} times; ${ordered} ÷ ${fact(k)} = ${n}`;
  }
  const all = C(m, k), none = C(m - 1, k);
  return `${all} ways to choose ${k} of ${m}, take away the ${none} with no axel (${k} of the other ${m - 1}): ${all} − ${none} = ${n}`;
}

// ---------- building by hand ----------
const keyFor = (r, p) => (r.type === 'choose' ? [...p].sort().join('|') : p.join('|'));
export function addBuilt(r, p) {
  const size = r.type === 'each' ? r.slots.length : r.type === 'order' ? r.items.length : r.k;
  if (p.length !== size || p.some(x => !x)) return { ok: false, message: 'Fill every slot first.' };
  if (r.type === 'order' && [...p].sort().join() !== [...r.items].sort().join()) return { ok: false, message: 'Use each element once.' };
  if (r.type === 'choose' && new Set(p).size !== p.length) return { ok: false, message: 'Pick different jumps.' };
  if (r.rule && !RULES[r.rule].test(p)) return { ok: false, message: `That breaks the rule: ${RULES[r.rule].text.toLowerCase()}.` };
  const key = keyFor(r, p);
  if (r.built.some(b => keyFor(r, b) === key)) {
    return { ok: false, message: r.type === 'choose' ? 'You already have that choice: order doesn’t matter in the tray.' : 'You already built that one.' };
  }
  r.built.push([...p]);
  return { ok: true, message: `Program ${r.built.length} added.` };
}

// ---------- answering ----------
export function answerCount(r, text) {
  if (r.done) return { correct: false, message: '' };
  const v = readAnswer(text);
  if (v === null) return { correct: false, message: 'Type a number, or working like 4 × 3 × 2.' };
  if (v !== r.answer) return { correct: false, message: 'Not quite. Try again, or ask for a hint.' };
  r.done = true; r.solved = true;
  return { correct: true, message: `Yes! ${workingFor(r)}.` };
}

export function hintFor(r, k) {
  if (r.done) return '';
  r.hints = Math.max(r.hints, k);
  if (r.type === 'each') {
    const sizes = r.slots.map(s => s.length);
    if (k === 1) return 'How many choices are there for each slot? Every choice for the first slot can go with every choice for the next.';
    return r.rule
      ? `First count them all: ${sizes.join(' × ')}. Then take away the ones with an axel followed by a camel spin.`
      : `Multiply the choices: ${sizes.join(' × ')}.`;
  }
  if (r.type === 'order') {
    if (k === 1) return `How many elements could go first${r.rule ? ` (remember: ${RULES[r.rule].text.toLowerCase()})` : ''}? Then how many are left for second, third and so on?`;
    return `Multiply: ${workingFor(r).split(' = ')[0]}.`;
  }
  const m = r.options.length;
  if (r.rule) {
    return k === 1
      ? 'Count all the ways to choose first, then take away the choices with no axel.'
      : `Choices with no axel pick all ${r.k} from the other ${m - 1} jumps.`;
  }
  return k === 1
    ? `Count picks in order first: ${fall(m, r.k).join(' × ')}. But the same jumps in a different order are the same choice.`
    : `Each choice of ${r.k} jumps can be put in order ${fall(r.k, r.k).join(' × ')} = ${fact(r.k)} ways, so divide.`;
}

export function showAnswer(r) {
  if (r.done || r.hints < HINT_COUNT) return null;
  r.done = true; r.solved = false;
  return { text: `${workingFor(r)}.` };
}

// ---------- making rounds ----------
const pickSome = (list, n, random) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  const chosen = new Set(copy.slice(0, n));
  return list.filter(x => chosen.has(x));            // keep menu order
};
const between = (a, b, random) => a + Math.floor(random() * (b - a + 1));
const withAll = (list, must) => [...new Set([...must, ...list])].sort((x, y) => ELEMENTS.findIndex(e => e.key === x) - ELEMENTS.findIndex(e => e.key === y));

function draft(level, random) {
  if (level === 1) {
    const slots = [pickSome(keysOf('jump'), between(2, 5, random), random), pickSome(keysOf('spin'), between(2, 3, random), random), keysOf('steps')];
    if (random() < 0.4) slots.push(keysOf('glide'));
    return { level, type: 'each', slots };
  }
  if (level === 2) {
    const n = between(3, 4, random);
    const jumps = pickSome(keysOf('jump'), between(1, 2, random), random);
    const oneOf = kind => keysOf(kind)[Math.floor(random() * keysOf(kind).length)];
    const others = pickSome([oneOf('spin'), oneOf('steps'), oneOf('glide')], n - jumps.length, random);
    const rule = [undefined, 'jump-first', 'spin-not-first'][between(0, 2, random)];
    const items = [...jumps, ...others];
    if (rule === 'spin-not-first' && !items.some(x => kindOf(x) === 'spin')) return null;
    return { level, type: 'order', items, rule };
  }
  if (level === 3) {
    return { level, type: 'choose', options: pickSome(keysOf('jump'), between(4, 7, random), random), k: between(2, 3, random) };
  }
  if (random() < 0.5) {
    const slots = [withAll(pickSome(keysOf('jump'), between(2, 4, random), random), ['axel']), withAll(pickSome(keysOf('spin'), between(1, 2, random), random), ['camel']), keysOf('steps')];
    return { level, type: 'each', slots, rule: 'no-axel-camel' };
  }
  return { level, type: 'choose', options: withAll(pickSome(keysOf('jump'), between(4, 6, random), random), ['axel']), k: between(2, 3, random), rule: 'at-least-one-axel' };
}

export function generateRound(level, random = Math.random) {
  for (;;) {
    const spec = draft(level, random);
    if (!spec) continue;
    const r = makeRound(spec);
    if (r.answer >= 4 && r.answer <= 60) return r;
  }
}
