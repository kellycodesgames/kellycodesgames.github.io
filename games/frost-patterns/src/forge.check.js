// Checks for the Crystal Forge (making a pattern, then predicting terms), with no web page involved.
// Run with: node --test games/frost-patterns/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MODES, MODE_LABELS, DIAL_LIMITS, createForge, setDial, castDials, castRule, predict, hintFor,
  createProgress, unlockedModes, recordFinish,
} from './forge.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const answerNow = f => String(f.terms(f.targets[f.next]));

describe('dials: the student builds a pattern with number controls', () => {
  it('shows the rule for the dials as they change', () => {
    const f = createForge({ mode: 'dials', random: seeded(1) });
    setDial(f, 'start', 4);
    setDial(f, 'step', 7);
    assert.equal(f.ruleText(), 'term n = 7n − 3');
    setDial(f, 'step', -3);
    assert.equal(f.ruleText(), 'term n = 7 − 3n');
  });
  it('keeps dials inside their limits and never allows adding 0', () => {
    const f = createForge({ mode: 'dials', random: seeded(1) });
    setDial(f, 'start', 999);
    assert.equal(f.start, DIAL_LIMITS.start.max);
    setDial(f, 'step', 0);
    assert.notEqual(f.step, 0);
  });
  it('casting grows the first five icicles and asks for term 6', () => {
    const f = createForge({ mode: 'dials', random: seeded(1) });
    setDial(f, 'start', 4); setDial(f, 'step', 7);
    castDials(f);
    assert.equal(f.stage, 'predict');
    assert.deepEqual(f.shown(), [4, 11, 18, 25, 32]);
    assert.equal(f.targets[0], 6);
  });
});

describe('predicting: next, next, a jump, then a far jump', () => {
  it('asks for terms 6 and 7, then a jump to term 10, then a far jump to term 20, 50 or 100', () => {
    const fars = new Set();
    for (let s = 1; s < 40; s++) {
      const f = createForge({ mode: 'dials', random: seeded(s * 104729) });
      castDials(f);
      const [a, b, jump, far] = f.targets;
      assert.deepEqual([a, b, jump], [6, 7, 10]);
      fars.add(far);
    }
    assert.deepEqual([...fars].sort((x, y) => x - y), [20, 50, 100]);
  });
  it('a wrong guess stays on the same term; a right one moves on and reveals it', () => {
    const f = createForge({ mode: 'dials', random: seeded(2) });
    setDial(f, 'start', 4); setDial(f, 'step', 7);
    castDials(f);
    assert.equal(predict(f, '40').correct, false);
    assert.equal(f.next, 0);
    assert.equal(predict(f, '').correct, false);
    assert.equal(predict(f, '39').correct, true);
    assert.equal(f.next, 1);
    assert.deepEqual(f.revealed, [6]);
  });
  it('finishes after the far jump, and the last message shows the rule at work', () => {
    const f = createForge({ mode: 'dials', random: seeded(3) });
    setDial(f, 'start', 4); setDial(f, 'step', 7);
    castDials(f);
    let last;
    while (f.stage === 'predict') last = predict(f, answerNow(f));
    assert.equal(f.stage, 'done');
    const far = f.targets[3];
    assert.match(last.explain, new RegExp(`^Your rule: 7 × ${far} − 3 = ${7 * far - 3}`));
  });
  it('hints get more direct, and the far-jump hint uses the rule', () => {
    const f = createForge({ mode: 'dials', random: seeded(3) });
    setDial(f, 'start', 4); setDial(f, 'step', 7);
    castDials(f);
    assert.match(hintFor(f, 0), /7/);
    while (f.next < 3) predict(f, answerNow(f));
    assert.match(hintFor(f, 1), /7 × \d+ − 3/);
    assert.match(hintFor(f, 0), /^Too far to count! Use your rule/);
  });
});

describe('fill in the rule, and write the rule', () => {
  it('shows a made pattern (adding at least 3) and checks the two blanks', () => {
    for (let s = 1; s < 30; s++) {
      const f = createForge({ mode: 'fill', random: seeded(s) });
      assert.equal(f.stage, 'make');
      assert.ok(Math.abs(f.step) >= 3);
      assert.equal(f.shown().length, 5);
    }
    const f = createForge({ mode: 'fill', random: seeded(4) });
    const b = f.start - f.step;
    assert.equal(castRule(f, { a: String(f.step + 1), b: String(b) }).correct, false);
    assert.equal(f.stage, 'make');
    assert.equal(castRule(f, { a: String(f.step), b: String(b) }).correct, true);
    assert.equal(f.stage, 'predict');
  });
  it('write mode takes the whole formula in any equal form', () => {
    const f = createForge({ mode: 'write', random: seeded(5) });
    const { step: a } = f;
    const b = f.start - f.step;
    assert.equal(castRule(f, { text: 'n' }).correct, false);
    const r = castRule(f, { text: `${b} + ${a} × n` });
    assert.equal(r.correct, true);
  });
  it('labels the modes in plain words', () => {
    assert.deepEqual(Object.values(MODE_LABELS), ['Make your own', 'Fill in the rule', 'Write the rule']);
  });
  it('a wrong rule gets a nudge to test it on term 1 and term 2', () => {
    const f = createForge({ mode: 'write', random: seeded(5) });
    assert.match(castRule(f, { text: '100n' }).message, /n = 1/);
  });
});

describe('rules with nothing added (term n = 4n)', () => {
  it('the dials can make one, and the rule reads term n = 4n', () => {
    const f = createForge({ mode: 'dials', random: seeded(1) });
    setDial(f, 'start', 4); setDial(f, 'step', 4);
    assert.equal(f.ruleText(), 'term n = 4n');
  });
  it('game-made patterns sometimes have nothing added', () => {
    let some = false;
    for (let s = 1; s < 60; s++) some ||= createForge({ mode: 'fill', random: seeded(s * 104729) }).formula().b === 0;
    assert.ok(some);
  });
  it('fill: an empty second blank counts as nothing added', () => {
    const f = createForge({ mode: 'fill', random: seeded(1) });
    f.start = 4; f.step = 4;
    assert.equal(castRule(f, { a: '4', b: '' }).correct, true);
  });
});

describe('unlocking the harder ways', () => {
  it('starts with dials; finishing a pattern unlocks the next way', () => {
    const p = createProgress();
    assert.deepEqual(unlockedModes(p), ['dials']);
    recordFinish(p, 'dials');
    assert.deepEqual(unlockedModes(p), ['dials', 'fill']);
    recordFinish(p, 'fill');
    assert.deepEqual(unlockedModes(p), MODES);
  });
  it('can open everything at once (for testing)', () => {
    assert.deepEqual(unlockedModes(createProgress({ all: true })), MODES);
  });
});
