// Checks for Repeating patterns in the forge, with no web page involved.
// Run with: node --test games/frost-patterns/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createForge, setBlock, castDials, castRule, predict, hintFor } from './forge.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const make = (mode, seed = 1) => createForge({ kind: 'repeating', mode, random: seeded(seed) });
const answerNow = f => String(f.terms(f.targets[f.next]));

describe('repeating, dials: the student builds the block', () => {
  it('shows the rule as the block and how often it repeats', () => {
    const f = make('dials');
    setBlock(f, '142857');
    assert.equal(f.ruleText(), 'block 142857 · repeats every 6');
  });
  it('shows the block twice (and a bit), then asks for the next two, a jump and a far jump', () => {
    for (let s = 1; s < 20; s++) {
      const f = make('dials', s);
      setBlock(f, '142857');
      assert.equal(castDials(f).ok, true);
      assert.equal(f.shown().length, 8);
      assert.deepEqual(f.shown(), ['1', '4', '2', '8', '5', '7', '1', '4']);
      const [a, b, jump, far] = f.targets;
      assert.deepEqual([a, b], [9, 10]);
      assert.ok(jump >= 15 && jump <= 25, `jump ${jump}`);
      assert.ok(far >= 50 && far <= 200, `far ${far}`);
    }
  });
  it('needs at least 2 crystals, and shortens a block that repeats inside itself', () => {
    const f = make('dials');
    setBlock(f, '7');
    assert.equal(castDials(f).ok, false);
    assert.equal(f.stage, 'make');
    setBlock(f, '3535');
    const r = castDials(f);
    assert.equal(r.ok, true);
    assert.match(r.message, /35/);
    assert.equal(f.ruleText(), 'block 35 · repeats every 2');
  });
  it('keeps only digits, at most 8', () => {
    const f = make('dials');
    setBlock(f, '1a2 3456789');
    assert.equal(f.block.join(''), '12345678');
  });
});

describe('repeating: predicting the far terms', () => {
  it('explains the far jump with laps and leftover', () => {
    const f = make('dials', 3);
    setBlock(f, '142857');
    castDials(f);
    let last;
    while (f.stage === 'predict') last = predict(f, answerNow(f));
    const far = f.targets[3];
    const laps = Math.floor(far / 6), left = far % 6, spot = left === 0 ? 6 : left;
    assert.match(last.explain, new RegExp(`${far} = ${laps} × 6 \\+ ${left}`));
    assert.match(last.explain, new RegExp(`spot ${spot}`));
  });
  it('the far-jump hint says to divide by the block length', () => {
    const f = make('dials', 3);
    setBlock(f, '142857');
    castDials(f);
    while (f.next < 3) predict(f, answerNow(f));
    assert.match(hintFor(f, 0), /every 6/);
    assert.match(hintFor(f, 1), new RegExp(`${f.targets[3]} ÷ 6`));
  });
  it('a wrong guess stays put; letters are accepted in either case', () => {
    const f = make('write', 9);
    castRule(f, { text: f.block.join('') });
    const right = answerNow(f);
    const wrong = right === '0' ? '1' : '0';
    assert.equal(predict(f, wrong).correct, false);
    assert.equal(predict(f, right.toLowerCase()).correct, true);
  });
});

describe('repeating, fill and write: the game makes the pattern', () => {
  it('makes patterns from fraction decimals, ones digits of powers, and words', () => {
    const labels = new Set();
    // Spread the seeds out: with small seeds this generator's first number is always tiny.
    for (let s = 1; s < 60; s++) {
      const f = make('fill', s * 104729);
      assert.equal(f.stage, 'make');
      assert.ok(f.block.length >= 2);
      assert.ok(f.shown().length >= f.block.length + 2);
      labels.add(f.source);
    }
    assert.deepEqual([...labels].sort(), ['decimal', 'powers', 'word']);
  });
  it('fill: the student says how often it repeats', () => {
    const f = make('fill', 4);
    const L = f.block.length;
    assert.equal(castRule(f, { every: String(L + 1) }).correct, false);
    assert.equal(castRule(f, { every: String(L) }).correct, true);
    assert.equal(f.stage, 'predict');
  });
  it('write: the student types the block (spaces and commas are fine, a shifted block is not)', () => {
    const f = make('write', 4);
    const block = f.block.join('');
    const shifted = block.slice(1) + block[0];
    assert.equal(castRule(f, { text: shifted }).correct, false);
    assert.equal(castRule(f, { text: f.block.join(', ').toLowerCase() }).correct, true);
  });
});
