// Checks for Study Desk's practice-session rules (no web page involved).
// Run from the repository root: node --test games/study-desk/src/*.check.js
// Named *.check.js so the repository's Vitest run does not pick it up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BANK } from './bank.js';
import { createSession, seenBefore, answer, next, summary, COACH_AFTER_MS } from './session.js';
import { loadSeen, saveSeen, SEEN_KEY } from './seen-store.js';

const seeded = (seed = 1) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); };
const make = (opts = {}) => createSession({ bank: BANK, count: 3, timer: true, random: seeded(opts.seed ?? 5), ...opts });
const rightLetter = s => s.current.problem.answer;
const wrongLetter = s => ['A', 'B', 'C', 'D', 'E'].find(l => l !== s.current.problem.answer);

describe('the question bank', () => {
  it('has 120 problems, each with 5 choices and exactly one marked correct', () => {
    assert.equal(BANK.length, 120);
    for (const p of BANK) {
      assert.equal(p.choices.length, 5, p.id);
      assert.equal(p.choices.filter(c => c.correct).length, 1, p.id);
      assert.equal(p.choices.find(c => c.correct).letter, p.answer, p.id);
    }
  });
});

describe('starting a session', () => {
  it('accepts 3 or 5 problems only', () => {
    assert.equal(make({ count: 3 }).count, 3);
    assert.equal(make({ count: 5 }).count, 5);
    assert.throws(() => make({ count: 4 }));
  });
  it('shows a random first problem', () => {
    const firsts = new Set([1, 2, 3, 4, 5, 6, 7, 8].map(k => make({ seed: k * 123457 }).current.problem.id)); // seeds spread out: nearby seeds give nearly the same first random number
    assert.ok(firsts.size >= 5, `only ${firsts.size} different first problems`);
  });
  it('marks a shown problem as seen', () => {
    const s = make();
    assert.ok(s.seen.has(s.current.problem.id));
  });
});

describe('choosing the next problem', () => {
  it('after a right answer, the next problem is a different kind (topic)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = make({ seed, count: 5 });
      const topic = s.current.problem.topic;
      answer(s, rightLetter(s), 1000);
      next(s);
      assert.notEqual(s.current.problem.topic, topic, `seed ${seed}`);
    }
  });
  it('after a wrong answer, "similar" gives the same topic', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = make({ seed, count: 5 });
      const topic = s.current.problem.topic;
      answer(s, wrongLetter(s), 1000);
      next(s, 'similar');
      assert.equal(s.current.problem.topic, topic, `seed ${seed}`);
    }
  });
  it('after a wrong answer, "random" can give any topic', () => {
    const topics = new Set();
    for (let seed = 1; seed <= 30; seed++) {
      const s = make({ seed, count: 5 });
      answer(s, wrongLetter(s), 1000);
      next(s, 'random');
      topics.add(s.current.problem.topic);
    }
    assert.ok(topics.size >= 4, `random gave only ${topics.size} topics`);
  });
  it('after a wrong answer, the student must choose similar or random', () => {
    const s = make();
    answer(s, wrongLetter(s), 1000);
    assert.throws(() => next(s));
  });
  it('never repeats a problem within a session', () => {
    const s = make({ count: 5, seed: 9 });
    const ids = [s.current.problem.id];
    for (let i = 0; i < 4; i++) { answer(s, i % 2 ? wrongLetter(s) : rightLetter(s), 1000); next(s, 'similar'); ids.push(s.current.problem.id); }
    assert.equal(new Set(ids).size, 5);
  });
});

describe('"I’ve seen this problem before"', () => {
  it('swaps in a new problem that does not count toward the total', () => {
    const s = make();
    const first = s.current.problem.id;
    seenBefore(s);
    assert.notEqual(s.current.problem.id, first);
    assert.equal(s.answered.length, 0);
    assert.equal(s.number, 1);
  });
  it('keeps the same rule: a swap after "similar" stays on the same topic', () => {
    const s = make({ count: 5, seed: 3 });
    const topic = s.current.problem.topic;
    answer(s, wrongLetter(s), 1000);
    next(s, 'similar');
    seenBefore(s);
    assert.equal(s.current.problem.topic, topic);
  });
  it('remembers problems across sessions and avoids them while unseen ones remain', () => {
    const seen = new Set(BANK.slice(0, 119).map(p => p.id));
    const s = make({ seen });
    assert.equal(s.current.problem.id, BANK[119].id);
  });
  it('still finds a problem when every problem has been seen', () => {
    const seen = new Set(BANK.map(p => p.id));
    const s = make({ seen, count: 5 });
    assert.ok(s.current.problem);
  });
});

describe('answers and feedback', () => {
  it('reports a right answer', () => {
    const s = make();
    const r = answer(s, rightLetter(s), 1000);
    assert.equal(r.correct, true);
    assert.equal(r.answer, s.answered[0].answer);
  });
  it('reports a wrong answer with the mistake behind that choice', () => {
    const s = make({ seed: 11 });
    const p = s.current.problem;
    const letter = p.choices.find(c => !c.correct && c.mistake).letter;
    const r = answer(s, letter, 1000);
    assert.equal(r.correct, false);
    assert.equal(r.mistake, p.choices.find(c => c.letter === letter).mistake);
    assert.equal(r.answer, p.answer);
  });
  it('ignores a second answer to the same problem', () => {
    const s = make();
    answer(s, rightLetter(s), 1000);
    assert.throws(() => answer(s, rightLetter(s), 1000));
  });
});

describe('coaching on slow right answers', () => {
  const withShortcut = BANK.find(p => p.shortcut).id;
  const noShortcut = BANK.find(p => !p.shortcut).id;
  const at = (id, timer) => { const s = make({ timer, first: id }); return s; };
  it(`shows the shortcut automatically when the timer is on and the answer took over ${COACH_AFTER_MS / 1000} seconds`, () => {
    const s = at(withShortcut, true);
    assert.equal(answer(s, rightLetter(s), COACH_AFTER_MS + 1000).coach, 'show');
  });
  it('offers the shortcut as a choice when the timer was off (timed quietly)', () => {
    const s = at(withShortcut, false);
    assert.equal(answer(s, rightLetter(s), COACH_AFTER_MS + 1000).coach, 'offer');
  });
  it('does not coach a quick right answer', () => {
    const s = at(withShortcut, true);
    assert.equal(answer(s, rightLetter(s), COACH_AFTER_MS - 1000).coach, null);
  });
  it('does not coach a wrong answer, or a problem with no shortcut', () => {
    const a = at(withShortcut, true);
    assert.equal(answer(a, wrongLetter(a), COACH_AFTER_MS + 1000).coach, null);
    const b = at(noShortcut, true);
    assert.equal(answer(b, rightLetter(b), COACH_AFTER_MS + 1000).coach, null);
  });
});

describe('ending a session', () => {
  it('ends after the chosen number of answers and summarizes it', () => {
    const s = make({ count: 3 });
    const r1 = answer(s, rightLetter(s), 30000); next(s);
    answer(s, wrongLetter(s), 90000); next(s, 'random');
    const r3 = answer(s, rightLetter(s), 150000);
    assert.equal(r1.last, false);
    assert.equal(r3.last, true);
    assert.equal(s.done, true);
    assert.throws(() => next(s));
    const sum = summary(s);
    assert.equal(sum.count, 3);
    assert.equal(sum.correct, 2);
    assert.deepEqual(sum.items.map(i => i.ms), [30000, 90000, 150000]);
    assert.equal(sum.items.filter(i => !i.correct).length, 1);
  });
});

describe('remembering seen problems on this device', () => {
  it('saves and loads problem IDs only', () => {
    const store = new Map(); const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    saveSeen(storage, new Set(['HM001', 'HM002']));
    assert.deepEqual(JSON.parse(store.get(SEEN_KEY)), ['HM001', 'HM002']);
    assert.deepEqual([...loadSeen(storage)], ['HM001', 'HM002']);
  });
  it('keeps working if the browser blocks storage', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    assert.deepEqual([...loadSeen(broken)], []);
    assert.doesNotThrow(() => saveSeen(broken, new Set(['HM001'])));
    assert.deepEqual([...loadSeen(null)], []);
  });
  it('ignores stored data that is not a list of problem IDs', () => {
    const storage = { getItem: () => '{"not":"a list"}', setItem() {} };
    assert.deepEqual([...loadSeen(storage)], []);
  });
});
