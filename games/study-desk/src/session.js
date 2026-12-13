// Study Desk practice-session rules. No page code here (see session.check.js); main.js draws it.
//
// A session is 3 or 5 problems. After a right answer the next problem is a different topic.
// After a wrong answer the student chooses a similar problem (same topic) or a random one.
// "I've seen this problem before" swaps in another problem chosen by the same rule, without counting.

export const COACH_AFTER_MS = 2 * 60 * 1000; // right answers slower than this get shortcut coaching

const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
const fits = (p, rule) => rule.kind === 'any' || (rule.kind === 'same' ? p.topic === rule.topic : p.topic !== rule.topic);

export function createSession({ bank, count, timer = true, random = Math.random, seen = new Set(), onSeen = () => {}, first = null }) {
  if (count !== 3 && count !== 5) throw new RangeError('A session has 3 or 5 problems.');
  const s = {
    bank, count, timer, random, seen, onSeen,
    used: new Set(), answered: [], current: null, lastResult: null, done: false,
    get number() { return Math.min(this.answered.length + (this.current?.answered ? 0 : 1), this.count); },
  };
  show(s, { kind: 'any' }, first);
  return s;
}

/** Picks a problem not used in this session that fits the rule, preferring ones never seen on this device. */
function choose(s, rule) {
  const fresh = s.bank.filter(p => !s.used.has(p.id));
  const tiers = [
    fresh.filter(p => fits(p, rule) && !s.seen.has(p.id)),
    fresh.filter(p => fits(p, rule)),
    fresh.filter(p => !s.seen.has(p.id)),
    fresh,
  ];
  return pick(tiers.find(t => t.length), s.random);
}

function show(s, rule, forcedId = null) {
  const problem = (forcedId && s.bank.find(p => p.id === forcedId)) || choose(s, rule);
  s.used.add(problem.id);
  s.seen.add(problem.id);
  s.onSeen(s.seen);
  s.current = { problem, rule, answered: false };
}

/** "I've seen this problem before": swap in a new problem by the same rule. It does not count. */
export function seenBefore(s) {
  if (s.done || s.current.answered) throw new Error('Only an unanswered problem can be swapped.');
  show(s, s.current.rule);
  return s.current.problem;
}

/** Reads a typed fill-in answer: "-0.5", "−.5", "⁻0.5" and " -0.50 " all mean −0.5. Returns null if it is not a number. */
export function readTyped(text) {
  const t = String(text ?? '').trim().replace(/[−⁻–]/g, '-').replace(/,/g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

/** Letters: a page may show other letters than the bank stores (the SHSAT uses E–H on even questions). */
export function displayLetter(page, number, letter) {
  if (!page.letters) return letter;
  return page.letters(number)['ABCD'.indexOf(letter)] ?? letter;
}
export function bankLetter(page, number, shown) {
  if (!page.letters) return shown;
  const i = page.letters(number).indexOf(shown);
  return i < 0 ? null : 'ABCD'[i];
}

/**
 * Records an answer and how long it took, and returns the feedback.
 * Multiple choice: the bank letter (A–E). Fill-in: the text the student typed.
 */
export function answer(s, given, ms) {
  if (s.done || s.current.answered) throw new Error('This problem has already been answered.');
  const p = s.current.problem;
  let correct, mistake;
  if (p.type === 'fill') {
    const value = readTyped(given);
    if (value === null) throw new RangeError('Type a number.');
    correct = Math.abs(value - Number(p.answer)) < 1e-9;
    mistake = correct ? null : p.mistakes.find(m => Math.abs(Number(m.value) - value) < 1e-9)?.why ?? null;
  } else {
    const choice = p.choices.find(c => c.letter === given);
    if (!choice) throw new RangeError(`No choice ${given}`);
    correct = choice.correct;
    mistake = correct ? null : choice.mistake;
  }
  const coach = correct && p.shortcut && ms > COACH_AFTER_MS ? (s.timer ? 'show' : 'offer') : null;
  const result = {
    id: p.id, topic: p.topic, number: s.answered.length + 1, correct, chosen: given, answer: p.answer,
    mistake, solution: p.solution, shortcut: p.shortcut, coach, ms, last: false,
  };
  s.current.answered = true;
  s.answered.push(result);
  s.lastResult = result;
  if (s.answered.length >= s.count) { result.last = true; s.done = true; }
  return result;
}

/** Moves to the next problem. After a wrong answer, choice is 'similar' or 'random'. */
export function next(s, choice) {
  if (s.done) throw new Error('The session is over.');
  if (!s.current.answered) throw new Error('Answer this problem first.');
  const last = s.lastResult;
  let rule;
  if (last.correct) rule = { kind: 'different', topic: last.topic };
  else if (choice === 'similar') rule = { kind: 'same', topic: last.topic };
  else if (choice === 'random') rule = { kind: 'any' };
  else throw new Error('After a wrong answer, choose "similar" or "random".');
  show(s, rule);
  return s.current.problem;
}

export function summary(s) {
  return {
    count: s.count,
    correct: s.answered.filter(r => r.correct).length,
    items: s.answered.map(r => ({ id: r.id, topic: r.topic, correct: r.correct, chosen: r.chosen, answer: r.answer, mistake: r.mistake, ms: r.ms })),
  };
}
