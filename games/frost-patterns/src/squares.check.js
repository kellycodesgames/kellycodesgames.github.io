// Checks for the rule reader (typed rules with n) and Squares patterns in the forge.
// Run with: node --test games/frost-patterns/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRule, sameRule } from './expr.js';
import { createForge, setDial, castDials, castRule, predict, hintFor } from './forge.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (mode, seed = 1) => createForge({ kind: 'squares', mode, random: seeded(seed * 104729) });
const answerNow = f => String(f.terms(f.targets[f.next]));

describe('reading a typed rule', () => {
  it('works out a rule for a value of n', () => {
    assert.equal(evaluateRule('(n+2)^2+3', 4), 39);
    assert.equal(evaluateRule('(n + 2)² + 3', 4), 39);
    assert.equal(evaluateRule('n² + 4n + 7', 4), 39);
    assert.equal(evaluateRule('2n − 1', 5), 9);
    assert.equal(evaluateRule('n(n+1)/2', 10), 55);
    assert.equal(evaluateRule('3 × 2^(n−1)', 4), 24);
    assert.equal(evaluateRule('(n+1)(n+1)', 2), 9);
  });
  it('gives null for things that are not rules', () => {
    for (const bad of ['', 'n +', '(n+2', 'hello', '2 ** n', 'n^^2']) assert.equal(evaluateRule(bad, 3), null, bad);
  });
  it('matches rules that are written differently but give the same terms', () => {
    const want = n => (n + 2) ** 2 + 3;
    assert.equal(sameRule('n^2 + 4n + 7', want), true);
    assert.equal(sameRule('(n+2)(n+2)+3', want), true);
    assert.equal(sameRule('(n+2)^2', want), false);
    assert.equal(sameRule('39', want), false, 'a rule must use n');
  });
});

describe('squares, dials', () => {
  it('builds the rule from the size of figure 1 and the extra tiles', () => {
    const f = make('dials');
    setDial(f, 'side', 1); setDial(f, 'extra', 0);
    assert.equal(f.ruleText(), 'term n = n²');
    setDial(f, 'side', 3); setDial(f, 'extra', 5);
    assert.equal(f.ruleText(), 'term n = (n + 2)² + 5');
    assert.deepEqual(f.shown(), [14, 21, 30, 41, 54]);
  });
  it('keeps the dials in range', () => {
    const f = make('dials');
    setDial(f, 'side', 99); setDial(f, 'extra', -4);
    assert.equal(f.side, 6);
    assert.equal(f.extra, 0);
  });
  it('predicts next, next, a jump of 10-15 and a far jump of 20-60, explained with the rule', () => {
    const f = make('dials', 2);
    setDial(f, 'side', 3); setDial(f, 'extra', 5);
    castDials(f);
    const [a, b, jump, far] = f.targets;
    assert.deepEqual([a, b], [6, 7]);
    assert.ok(jump >= 10 && jump <= 15);
    assert.ok(far >= 20 && far <= 60);
    assert.equal(predict(f, '1').correct, false);
    let last;
    while (f.stage === 'predict') last = predict(f, answerNow(f));
    assert.equal(f.stage, 'done');
    assert.match(last.explain, new RegExp(`\\(${far} \\+ 2\\)² \\+ 5 = ${far + 2}² \\+ 5 = ${(far + 2) ** 2 + 5}`));
  });
  it('hints point to the side length, then to the rule', () => {
    const f = make('dials', 2);
    setDial(f, 'side', 3); setDial(f, 'extra', 5);
    castDials(f);
    assert.match(hintFor(f, 1), /8 by 8/);
    while (f.next < 3) predict(f, answerNow(f));
    assert.match(hintFor(f, 0), /rule/);
  });
});

describe('squares, fill and write', () => {
  it('fill: the student fills in how much is added to n inside the square, and the extra', () => {
    const f = make('fill', 3);
    assert.equal(f.stage, 'make');
    assert.equal(castRule(f, { d: String(f.side), c: String(f.extra) }).correct, false);
    assert.equal(castRule(f, { d: String(f.side - 1), c: String(f.extra) }).correct, true);
    assert.equal(f.stage, 'predict');
  });
  it('write: any equal form of the rule is accepted', () => {
    const f = make('write', 5);
    const d = f.side - 1, c = f.extra;
    assert.equal(castRule(f, { text: 'n^2' + (d || c ? ' + 1000' : ' + 1') }).correct, false);
    const expanded = `n^2 + ${2 * d}n + ${d * d + c}`;
    assert.equal(castRule(f, { text: expanded }).correct, true);
  });
  it('makes a mix of plain squares, shifted squares and squares with extras', () => {
    const kinds = new Set();
    for (let s = 1; s < 60; s++) {
      const f = make('fill', s);
      kinds.add(f.side === 1 && f.extra === 0 ? 'plain' : f.extra === 0 ? 'shifted' : 'extra');
    }
    assert.deepEqual([...kinds].sort(), ['extra', 'plain', 'shifted']);
  });
});
