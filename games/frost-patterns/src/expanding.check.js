// Checks for Expanding patterns (each step multiplies by 2 or 3), with no web page involved.
// Run with: node --test games/frost-patterns/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createForge, setDial, castDials, castRule, predict, hintFor, showAnswer, expectedAnswer } from './forge.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (mode, seed = 1, opts = {}) => createForge({ kind: 'expanding', mode, random: seeded(seed * 104729), ...opts });
const answerNow = f => String(expectedAnswer(f, f.next));

describe('expanding, make your own', () => {
  it('builds the rule from the starting tips and what each step multiplies by', () => {
    const f = make('dials');
    assert.equal(f.ruleText(), 'term n = 2^(n − 1)');
    assert.deepEqual(f.shown(), [1, 2, 4, 8, 16]);
    setDial(f, 'tips', 3); setDial(f, 'mult', 3);
    assert.equal(f.ruleText(), 'term n = 3 × 3^(n − 1)');
    assert.deepEqual(f.shown(), [3, 9, 27, 81, 243]);
  });
  it('keeps the settings in range: 1 to 5 tips, times 2 or 3', () => {
    const f = make('dials');
    setDial(f, 'tips', 9); setDial(f, 'mult', 7);
    assert.equal(f.tips, 5);
    assert.equal(f.mult, 3);
    setDial(f, 'tips', 0); setDial(f, 'mult', 1);
    assert.equal(f.tips, 1);
    assert.equal(f.mult, 2);
  });
  it('predicts term 6 and 7 as numbers, then the jump (term 10) and far jump (term 12 or 15) as a power', () => {
    const f = make('dials', 2);
    setDial(f, 'tips', 3);
    castDials(f);
    const [a, b, jump, far] = f.targets;
    assert.deepEqual([a, b, jump], [6, 7, 10]);
    assert.ok([12, 15].includes(far));
    assert.equal(predict(f, '96').correct, true);
    assert.equal(predict(f, '192').correct, true);
    assert.equal(expectedAnswer(f, 2), 9, 'term 10 = 3 × 2^9: the student gives just the 9');
    const wrong = predict(f, String(3 * 2 ** 9));
    assert.equal(wrong.correct, false);
    assert.match(wrong.message, /just the power/i);
    assert.equal(predict(f, '9').correct, true);
  });
  it('explains the far jump as steps after term 1', () => {
    const f = make('dials', 3);
    setDial(f, 'tips', 3);
    castDials(f);
    let last;
    while (f.stage === 'predict') last = predict(f, answerNow(f));
    const n = f.targets[3];
    assert.match(last.explain, new RegExp(`Term ${n} is ${n - 1} steps after term 1, so it's 3 × 2\\^${n - 1}`));
  });
  it('hints: multiply by the same number each step; then count the steps', () => {
    const f = make('dials', 3);
    setDial(f, 'mult', 3);
    castDials(f);
    assert.match(hintFor(f, 0), /3/);
    while (f.next < 3) predict(f, answerNow(f));
    assert.match(hintFor(f, 1), new RegExp(`${f.targets[3] - 1} times`));
  });
  it('Show me gives the power for a jump', () => {
    const f = make('dials', 4);
    castDials(f);
    showAnswer(f); showAnswer(f);
    const r = showAnswer(f);
    assert.equal(r.answer, 9);
    assert.match(r.explain, /2\^9/);
  });
});

describe('expanding, fill in the rule and write the rule', () => {
  it('fill: the starting tips and the multiplier; an empty first blank means 1', () => {
    const f = make('fill', 1, { gentle: true });
    assert.equal(f.ruleText(), 'term n = 2^(n − 1)');
    assert.equal(castRule(f, { a: '', r: '3' }).correct, false);
    assert.equal(castRule(f, { a: '', r: '2' }).correct, true);
  });
  it('fill: both blanks for a made pattern', () => {
    const f = make('fill', 5);
    assert.equal(castRule(f, { a: String(f.tips), r: String(f.mult) }).correct, true);
  });
  it('write: any equal form counts', () => {
    const f = () => { const g = make('write'); g.tips = 3; g.mult = 2; return g; };
    for (const text of ['3 × 2^(n − 1)', '3*2^(n-1)', '1.5 × 2^n']) assert.equal(castRule(f(), { text }).correct, true, text);
    assert.equal(castRule(f(), { text: '3 × 2^n' }).correct, false);
  });
  it('game-made patterns use 2 and 3, and 1 to 5 starting tips', () => {
    const mults = new Set(), tips = new Set();
    for (let s = 1; s < 60; s++) { const f = make('fill', s); mults.add(f.mult); tips.add(f.tips); }
    assert.deepEqual([...mults].sort(), [2, 3]);
    assert.ok([...tips].every(t => t >= 1 && t <= 5) && tips.size > 2);
  });
  it('the gentle first pattern is plain doubling', () => {
    const f = make('fill', 9, { gentle: true });
    assert.deepEqual([f.tips, f.mult], [1, 2]);
  });
});
