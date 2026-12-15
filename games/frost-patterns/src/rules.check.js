// Checks for Frost Patterns' math rules. Run with: node --test games/frost-patterns/src/*.check.js
// Named *.check.js (not *.test.js) so the repository's Vitest run does not pick it up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  termAt, cycleSpot, cycleItems, nthFormula, formatFormula, parseAnswer, parseFormula,
} from './rules.js';

describe('terms of each pattern kind (Hunter bank examples)', () => {
  it('repeating digits: the 41st digit of 3/7 = 0.428571… is 7 (HM085)', () => {
    assert.equal(termAt({ kind: 'cycle', items: ['4', '2', '8', '5', '7', '1'] }, 41), '7');
  });
  it('adding a fixed step: the 50th term of 3, 7, 11, 15 is 199 (HM078)', () => {
    assert.equal(termAt({ kind: 'arith', first: 3, step: 4 }, 50), 199);
  });
  it('toothpick squares: 25 squares need 76 toothpicks (HM059)', () => {
    assert.equal(termAt({ kind: 'arith', first: 4, step: 3 }, 25), 76);
  });
  it('triangle numbers: the 10th is 55 (HM117)', () => {
    assert.equal(termAt({ kind: 'triangle' }, 10), 55);
  });
  it('square numbers: 20th minus 19th is 39 (HM019)', () => {
    const sq = { kind: 'square' };
    assert.equal(termAt(sq, 20) - termAt(sq, 19), 39);
  });
  it('shaded-border squares: the 10-by-10 figure has 64 white squares (HM105)', () => {
    assert.equal(termAt({ kind: 'border-inside' }, 10), 64);
  });
  it('ones digit of powers: 9 to the 11th ends in 9 (HM008)', () => {
    assert.equal(termAt({ kind: 'power-ones', base: 9 }, 11), 9);
    assert.equal(termAt({ kind: 'power-ones', base: 7 }, 4), 1);
  });
});

describe('the frost wheel (finding a spot in a repeating cycle)', () => {
  it('counts whole laps and the leftover', () => {
    assert.deepEqual(cycleSpot(41, 6), { laps: 6, leftover: 5, spot: 5 });
  });
  it('a leftover of 0 lands on the last spot, not the first', () => {
    assert.deepEqual(cycleSpot(42, 6), { laps: 7, leftover: 0, spot: 6 });
  });
});

describe('the block that repeats (drawn on the wheel)', () => {
  it('is the digits or letters for a repeating pattern', () => {
    assert.deepEqual(cycleItems({ kind: 'cycle', items: ['4', '5'] }), ['4', '5']);
  });
  it('is the repeating ones digits for powers', () => {
    assert.deepEqual(cycleItems({ kind: 'power-ones', base: 3 }), [3, 9, 7, 1]);
    assert.deepEqual(cycleItems({ kind: 'power-ones', base: 4 }), [4, 6]);
  });
});

describe('nth-term formulas', () => {
  it('3, 7, 11, … is 4n − 1', () => {
    assert.deepEqual(nthFormula({ kind: 'arith', first: 3, step: 4 }), { a: 4, b: -1 });
    assert.equal(formatFormula({ a: 4, b: -1 }), '4n − 1');
  });
  it('writes the formula cleanly for other cases', () => {
    assert.equal(formatFormula({ a: 3, b: 1 }), '3n + 1');
    assert.equal(formatFormula({ a: 5, b: 0 }), '5n');
    assert.equal(formatFormula({ a: -3, b: 40 }), '40 − 3n');
  });
});

describe('reading what a student types', () => {
  it('accepts numbers with spaces, commas or a typed minus sign', () => {
    assert.equal(parseAnswer(' 1,024 '), 1024);
    assert.equal(parseAnswer('-7'), -7);
    assert.equal(parseAnswer('−7'), -7);
    assert.equal(parseAnswer('seven'), null);
  });
  it('reads a formula written in different equal ways', () => {
    for (const typed of ['4n-1', '4n − 1', '4 × n − 1', '4*n-1', '-1+4n', 'n*4 - 1']) {
      assert.deepEqual(parseFormula(typed), { a: 4, b: -1 }, typed);
    }
    for (const typed of ['', '4', 'n n', 'four n']) assert.equal(parseFormula(typed), null, typed);
  });
});
