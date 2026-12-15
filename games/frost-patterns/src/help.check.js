// Checks for help when stuck ("Show me"), fresh patterns, and the gentle first pattern.
// Run with: node --test games/frost-patterns/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createForge, setDial, castDials, predict, showAnswer, earnedUnlock } from './forge.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const KINDS = ['adding', 'repeating', 'squares'];
const answerNow = f => String(f.terms(f.targets[f.next]));

describe('"Show me" when stuck', () => {
  it('gives the answer with the working, marks the step as shown, and moves on', () => {
    const f = createForge({ random: seeded(7) });
    setDial(f, 'start', 3); setDial(f, 'step', 4);
    castDials(f);
    const r = showAnswer(f);
    assert.equal(r.answer, 23);
    assert.match(r.explain, /19 \+ 4 = 23/);
    assert.deepEqual(f.shownSteps, [6]);
    assert.equal(f.next, 1);
  });
  it('a far jump that was shown does not unlock the next mode; one solved by the student does', () => {
    for (const shownLast of [true, false]) {
      const f = createForge({ random: seeded(7) });
      castDials(f);
      while (f.next < 3) predict(f, answerNow(f));
      if (shownLast) showAnswer(f); else predict(f, answerNow(f));
      assert.equal(f.stage, 'done');
      assert.equal(earnedUnlock(f), !shownLast);
    }
  });
  it('showing an earlier step still lets the student earn the unlock on the far jump', () => {
    const f = createForge({ random: seeded(7) });
    castDials(f);
    showAnswer(f);
    while (f.stage === 'predict') predict(f, answerNow(f));
    assert.equal(earnedUnlock(f), true);
  });
});

describe('fresh patterns ("Try a fresh pattern")', () => {
  it('the game picks the numbers, even in Dials, so the student can go straight to predicting', () => {
    for (const kind of KINDS) {
      const f = createForge({ kind, mode: 'dials', made: true, random: seeded(11) });
      assert.equal(castDials(f).ok, true, kind);
      assert.equal(f.stage, 'predict');
      if (kind === 'adding') assert.ok(Math.abs(f.step) >= 3);
      if (kind === 'repeating') assert.ok(f.block.length >= 2);
    }
  });
});

describe('gentle first pattern', () => {
  it('Adding: starts at 1-10 and grows by 2-5', () => {
    for (let s = 1; s < 40; s++) {
      const f = createForge({ kind: 'adding', mode: 'fill', gentle: true, random: seeded(s * 104729) });
      assert.ok(f.start >= 1 && f.start <= 10, `start ${f.start}`);
      assert.ok(f.step >= 2 && f.step <= 5, `step ${f.step}`);
    }
  });
  it('Repeating: a short block of 2 or 3', () => {
    for (let s = 1; s < 40; s++) {
      const f = createForge({ kind: 'repeating', mode: 'fill', gentle: true, random: seeded(s * 104729) });
      assert.ok(f.block.length <= 3, f.block.join(''));
    }
  });
  it('Squares: plain n², or n² plus up to 3 extra', () => {
    for (let s = 1; s < 40; s++) {
      const f = createForge({ kind: 'squares', mode: 'fill', gentle: true, random: seeded(s * 104729) });
      assert.equal(f.side, 1);
      assert.ok(f.extra <= 3);
    }
  });
  it('without gentle, the usual range comes back', () => {
    const steps = new Set();
    for (let s = 1; s < 40; s++) steps.add(createForge({ kind: 'adding', mode: 'fill', random: seeded(s * 104729) }).step);
    assert.ok([...steps].some(x => x > 5 || x < 0));
  });
});

describe('squares far jumps stay workable by hand', () => {
  it('the biggest dial settings give a far term no bigger than 35² + 12', () => {
    for (let s = 1; s < 30; s++) {
      const f = createForge({ kind: 'squares', random: seeded(s * 104729) });
      setDial(f, 'side', 6); setDial(f, 'extra', 12);
      castDials(f);
      assert.ok(f.terms(f.targets[3]) <= 35 ** 2 + 12);
    }
  });
});
