// Choreo: one Twizzles round (no web page code). The student sets where the skater starts and
// how far each twizzle travels, skates it (twizzles 1–4 are shown), then answers:
//   levels 1–2: twizzles 5, 6, 10, then the rule, then a far twizzle
//   level 3:    the rule first, then twizzles 5, 10 and a far twizzle
import { TWIZZLE_LEVELS, positionAt, workingFor, ruleText, readAnswer, rinkNote, choicesFor } from './twizzles.js';

export const FAR_TWIZZLES = [20, 50, 100];
export const HINT_COUNT = 2;

export function createTwizzleRound({ level = 1, random = Math.random } = {}) {
  const L = TWIZZLE_LEVELS[level - 1];
  const far = FAR_TWIZZLES[Math.floor(random() * FAR_TWIZZLES.length)];
  const tasks = L.ruleFirst
    ? [{ kind: 'rule' }, { kind: 'pos', n: 5 }, { kind: 'pos', n: 10 }, { kind: 'pos', n: far }]
    : [{ kind: 'pos', n: 5 }, { kind: 'pos', n: 6 }, { kind: 'pos', n: 10 }, { kind: 'rule' }, { kind: 'pos', n: far }];
  return {
    move: 'twizzles', level, stage: 'make', start: L.starts[0], step: L.steps[0], far, random,
    shownTwizzles: [], tasks, next: 0, hints: 0, solved: [], revealed: [], done: false, earned: false,
  };
}

const cycle = (list, value, by) => list[(list.indexOf(value) + by + list.length) % list.length];
export function setStart(r, by) { if (r.stage === 'make') r.start = cycle(TWIZZLE_LEVELS[r.level - 1].starts, r.start, by); }
export function setStep(r, by) { if (r.stage === 'make') r.step = cycle(TWIZZLE_LEVELS[r.level - 1].steps, r.step, by); }

export function skate(r) {
  if (r.stage !== 'make') return;
  r.stage = 'predict';
  r.shownTwizzles = [1, 2, 3, 4];
}

export const currentTask = r => (r.stage === 'predict' && !r.done ? r.tasks[r.next] : null);
export const knownTwizzles = r => [...r.shownTwizzles, ...r.solved, ...r.revealed].filter(n => typeof n === 'number').sort((a, b) => a - b);
export const ruleKnown = r => r.solved.includes('rule') || r.revealed.includes('rule');

function advance(r, how) {
  const t = r.tasks[r.next];
  r[how].push(t.kind === 'rule' ? 'rule' : t.n);
  r.next += 1;
  r.hints = 0;
  if (r.next === r.tasks.length) {
    r.done = true;
    r.earned = !r.revealed.includes(r.far);
  }
}

export function answerPosition(r, text) {
  const t = currentTask(r);
  if (!t || t.kind !== 'pos') return { correct: false, message: '' };
  const value = readAnswer(text);
  if (value === null) return { correct: false, message: 'Type a number, or working like 3 × 5 + 1.' };
  const want = positionAt(r, t.n);
  if (value !== want) return { correct: false, message: 'Not quite. Try again, or ask for a hint.' };
  advance(r, 'solved');
  return { correct: true, message: t.n === r.far ? `Yes! Twizzle ${t.n} is at ${rinkNote(want)}.` : `Yes! Twizzle ${t.n} is at ${want} m.` };
}

// Level 1 has one blank (__ × n); levels 2–3 have two (__ × n + __).
export function answerRule(r, stepText, startText = '0') {
  const t = currentTask(r);
  if (!t || t.kind !== 'rule') return { correct: false, message: '' };
  const a = readAnswer(stepText), b = r.level === 1 ? 0 : readAnswer(startText);
  if (a === null || b === null) return { correct: false, message: 'Fill in each box with a number.' };
  if (a === r.step && b === r.start) {
    advance(r, 'solved');
    return { correct: true, message: `Yes! Twizzle n is at ${ruleText(r)} metres.` };
  }
  if (a === r.step) return { correct: false, message: 'The first number is right. Now check where the skater starts.' };
  return { correct: false, message: 'Not quite. How far does each twizzle travel?' };
}

export function hintFor(r, k) {
  const t = currentTask(r);
  if (!t) return '';
  r.hints = Math.max(r.hints, k);
  if (t.kind === 'rule') {
    if (k === 1) return `Each twizzle adds ${r.step} m. That number goes in front of “× n”.`;
    return r.level === 1
      ? `Check it: twizzle 1 is at ${r.step} × 1 = ${r.step} m.`
      : `Before any twizzles, the skater starts at ${r.start} m. That number is added on at the end.`;
  }
  const n = t.n;
  if (n <= 6) {
    const prev = Math.max(...knownTwizzles(r).filter(x => x < n));
    const at = positionAt(r, prev);
    if (k === 1) return `After twizzle ${prev} the skater was at ${at} m. Each twizzle travels ${r.step} m.`;
    return n - prev === 1 ? `Add ${r.step} m to ${at} m.` : `Add ${r.step} m to ${at} m, ${n - prev} times.`;
  }
  if (k === 1) {
    return r.start
      ? `Each twizzle adds ${r.step} m to the start of ${r.start} m, so twizzle n is at ${ruleText(r)} metres.`
      : `Each twizzle adds ${r.step} m, so twizzle n is at ${ruleText(r)} metres.`;
  }
  return `Twizzle ${n} is at ${workingFor(r, n)} metres.`;
}

export function showAnswer(r) {
  const t = currentTask(r);
  if (!t || r.hints < HINT_COUNT) return null;
  const shown = t.kind === 'rule'
    ? { kind: 'rule', text: `Twizzle n is at ${ruleText(r)} metres.` }
    : { kind: 'pos', n: t.n, value: positionAt(r, t.n), text: `Twizzle ${t.n} is at ${workingFor(r, t.n)} = ${rinkNote(positionAt(r, t.n))}.` };
  advance(r, 'revealed');
  return shown;
}

// Level 3 offers four choices for the far twizzle (the maths gets hard to do in your head).
export function choicesNow(r) {
  const t = currentTask(r);
  if (!t || t.kind !== 'pos' || t.n !== r.far || !TWIZZLE_LEVELS[r.level - 1].farChoices) return null;
  if (!r.choices) r.choices = choicesFor(r, t.n, r.random);
  return r.choices;
}
