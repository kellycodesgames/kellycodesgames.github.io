// Checks for Triangles patterns in the forge, with no web page involved.
// Run with: node --test games/frost-patterns/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createForge, setDial, castDials, castRule, predict, hintFor, showAnswer } from './forge.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (mode, seed = 1, opts = {}) => createForge({ kind: 'triangles', mode, random: seeded(seed * 104729), ...opts });
const answerNow = f => String(f.terms(f.targets[f.next]));
const T = s => (s * (s + 1)) / 2;

describe('triangles, make your own', () => {
  it('builds the rule from the rows in figure 1 and the extra crystals', () => {
    const f = make('dials');
    assert.equal(f.ruleText(), 'term n = n(n + 1) ÷ 2');
    assert.deepEqual(f.shown(), [1, 3, 6, 10, 15]);
    setDial(f, 'side', 3); setDial(f, 'extra', 2);
    assert.equal(f.ruleText(), 'term n = (n + 2)(n + 3) ÷ 2 + 2');
    assert.deepEqual(f.shown(), [8, 12, 17, 23, 30]);
  });
  it('predicts next, next, term 10, then term 20 or 30 (Hunter: the 10th triangle is 55)', () => {
    const f = make('dials', 2);
    castDials(f);
    const [a, b, jump, far] = f.targets;
    assert.deepEqual([a, b, jump], [6, 7, 10]);
    assert.ok([20, 30].includes(far));
    predict(f, '21'); predict(f, '28');
    assert.equal(predict(f, '55').correct, true);
  });
  it('explains with rows and, for the far jump, the rule', () => {
    const f = make('dials', 3);
    setDial(f, 'side', 3); setDial(f, 'extra', 2);
    castDials(f);
    assert.match(predict(f, answerNow(f)).explain, /Figure 6 has 8 rows: 28 \+ 8 = 36, plus 2 extra = 38/);
    let last;
    while (f.stage === 'predict') last = predict(f, answerNow(f));
    const s = f.targets[3] + 2;
    assert.match(last.explain, new RegExp(`${s} × ${s + 1} ÷ 2 \\+ 2 = ${T(s)} \\+ 2 = ${T(s) + 2}`));
  });
  it('the far-jump hint pictures two copies making a rectangle', () => {
    const f = make('dials', 3);
    castDials(f);
    while (f.next < 3) predict(f, answerNow(f));
    const s = f.targets[3];
    assert.match(hintFor(f, 0), /rule/);
    assert.match(hintFor(f, 1), new RegExp(`two copies make a ${s} × ${s + 1} rectangle`, 'i'));
  });
  it('the biggest settings keep the far jump workable by hand (at most 35 rows)', () => {
    for (let s = 1; s < 30; s++) {
      const f = make('dials', s);
      setDial(f, 'side', 6); setDial(f, 'extra', 12);
      castDials(f);
      assert.ok(f.sideOf(f.targets[3]) <= 35);
    }
  });
  it('Show me works for triangles too', () => {
    const f = make('dials', 4);
    castDials(f);
    assert.equal(showAnswer(f).answer, 21);
  });
});

describe('triangles, fill in the rule and write the rule', () => {
  it('fill: three blanks, (n + _)(n + _) ÷ 2 + _, the second one more than the first', () => {
    const f = make('fill', 5);
    const d = f.side - 1, c = f.extra;
    assert.equal(castRule(f, { d: String(d), e: String(d + 2), c: String(c) }).correct, false);
    assert.equal(castRule(f, { d: String(d), e: String(d + 1), c: String(c) }).correct, true);
  });
  it('fill: empty blanks count as 0, so the plain rule is n(n + 1) ÷ 2', () => {
    const f = make('fill', 1, { gentle: true });
    assert.equal(f.ruleText(), 'term n = n(n + 1) ÷ 2');
    assert.equal(castRule(f, { d: '', e: '1', c: '' }).correct, true);
  });
  it('write: any equal form counts', () => {
    for (const text of ['n(n+1)/2', '(n^2 + n) ÷ 2', '0.5n^2 + 0.5n', 'n × (n + 1) ÷ 2']) {
      const f = make('write', 1, { gentle: true });
      assert.equal(castRule(f, { text }).correct, true, text);
    }
    const f = make('write', 1, { gentle: true });
    assert.equal(castRule(f, { text: 'n(n+1)' }).correct, false);
  });
  it('game-made triangles mix plain, shifted and with extras', () => {
    const seen = new Set();
    for (let s = 1; s < 60; s++) {
      const f = make('fill', s);
      seen.add(f.side === 1 && f.extra === 0 ? 'plain' : f.extra === 0 ? 'shifted' : 'extra');
    }
    assert.deepEqual([...seen].sort(), ['extra', 'plain', 'shifted']);
  });
});
