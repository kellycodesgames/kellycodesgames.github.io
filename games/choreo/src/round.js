// Choreo: one Spins round (no web page code). The student sets the spin, skates it
// (spins 1–4 are shown), then predicts spins 5, 6, 10 and one far spin.
import { SPIN_LEVELS, directionsFor, facingAt, formatTurn, repeatsEvery, spinHint } from './spins.js';

export const HINT_COUNT = 2;
export const FAR_SPINS = [20, 50, 100];
const SHOWN = [1, 2, 3, 4];

export function createRound({ level = 1, random = Math.random } = {}) {
  const { turns } = SPIN_LEVELS[level - 1];
  return {
    level, stage: 'make', start: 'N', turn: turns[0],
    shownSpins: [], targets: [5, 6, 10, FAR_SPINS[Math.floor(random() * FAR_SPINS.length)]],
    next: 0, hints: 0, solved: [], shown: [], done: false, earned: false,
  };
}

const step = (list, value, by) => list[(list.indexOf(value) + by + list.length) % list.length];

export function setTurn(r, by) {
  if (r.stage === 'make') r.turn = step(SPIN_LEVELS[r.level - 1].turns, r.turn, by);
}
export function setStart(r, by) {
  if (r.stage === 'make') r.start = step(directionsFor(r.level), r.start, by);
}

export function skate(r) {
  if (r.stage !== 'make') return;
  r.stage = 'predict';
  r.shownSpins = [...SHOWN];
}

export const current = r => (r.stage === 'predict' && !r.done ? r.targets[r.next] : null);

function advance(r, how) {
  r[how].push(r.targets[r.next]);
  r.next += 1;
  r.hints = 0;
  if (r.next === r.targets.length) {
    r.done = true;
    r.earned = !r.shown.includes(r.targets[r.targets.length - 1]);
  }
}

export function answer(r, dir) {
  const n = current(r);
  if (n == null) return { correct: false, message: '' };
  const want = facingAt(r, n);
  if (dir !== want) return { correct: false, message: 'Not quite. Try again, or ask for a hint.' };
  advance(r, 'solved');
  return { correct: true, message: `Yes! After spin ${n} the skater faces ${want}.` };
}

// The latest spin the student already knows (shown or answered), below n.
const lastKnown = (r, n) => Math.max(...[...r.shownSpins, ...r.solved, ...r.shown].filter(k => k < n));

export function hintFor(r, k) {
  const n = current(r);
  if (n == null) return '';
  r.hints = Math.max(r.hints, k);
  const turn = formatTurn(r.turn);
  if (n <= 6) {
    const prev = lastKnown(r, n);
    const from = facingAt(r, prev);
    return k === 1
      ? `After spin ${prev} the skater faced ${from}. Each spin turns ${turn} clockwise.`
      : `Start at ${from} and turn ${turn} clockwise${n - prev > 1 ? `, ${n - prev} times` : ''}.`;
  }
  const h = spinHint(r, n);
  if (h.every === 1) {
    return k === 1
      ? `Each spin turns ${turn} clockwise. Look where the skater ends up after each spin.`
      : `Each spin is a whole turn, so after every spin the skater faces ${r.start} again.`;
  }
  if (k === 1) return `Look at the program: the skater faces ${r.start} again every ${h.every} spins.`;
  if (h.sameAs === h.every) return `Spin ${n} is exactly ${h.laps + 1} full cycles of ${h.every} spins, so the skater is back to facing ${r.start}.`;
  return `Spin ${n} is ${h.laps} full cycles of ${h.every} spins, then ${h.sameAs} more, so it faces the same way as spin ${h.sameAs}.`;
}

export function showAnswer(r) {
  const n = current(r);
  if (n == null || r.hints < HINT_COUNT) return null;
  const facing = facingAt(r, n);
  const working = hintFor(r, 2);
  advance(r, 'shown');
  return { spin: n, facing, working };
}

export { repeatsEvery };
