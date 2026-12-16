// Checks for Choreo's twizzle math. Run with: node --test games/choreo/src/*.check.js
// A twizzle program: the skater starts `start` metres past the start line and each twizzle
// travels `step` metres, so twizzle n is at step × n + start.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  positionAt, TWIZZLE_LEVELS, workingFor, ruleText, readAnswer, rinkNote, choicesFor, RINK_LENGTH,
} from './twizzles.js';

describe('where the skater is', () => {
  it('start 1 m, 3 m per twizzle: 4, 7, 10, 13, then 16 at twizzle 5', () => {
    const p = { start: 1, step: 3 };
    assert.deepEqual([1, 2, 3, 4, 5].map(n => positionAt(p, n)), [4, 7, 10, 13, 16]);
  });
  it('twizzle 0 is the start', () => assert.equal(positionAt({ start: 4, step: 5 }, 0), 4));
  it('twizzle 50 with start 1 m and 3 m per twizzle is 151 m', () => {
    assert.equal(positionAt({ start: 1, step: 3 }, 50), 151);
  });
});

describe('levels', () => {
  it('there are 3 levels', () => assert.deepEqual(TWIZZLE_LEVELS.map(l => l.level), [1, 2, 3]));
  it('level 1 starts at 0 m and travels 3 to 6 m', () => {
    assert.deepEqual(TWIZZLE_LEVELS[0].starts, [0]);
    assert.deepEqual(TWIZZLE_LEVELS[0].steps, [3, 4, 5, 6]);
  });
  it('level 2 starts at 1 to 5 m', () => assert.deepEqual(TWIZZLE_LEVELS[1].starts, [1, 2, 3, 4, 5]));
  it('levels 1 and 2 show the working; level 3 does not', () => {
    assert.deepEqual(TWIZZLE_LEVELS.map(l => l.showWorking), [true, true, false]);
  });
  it('only level 3 asks for the rule first and offers choices for the far twizzle', () => {
    assert.deepEqual(TWIZZLE_LEVELS.map(l => l.ruleFirst), [false, false, true]);
    assert.deepEqual(TWIZZLE_LEVELS.map(l => l.farChoices), [false, false, true]);
  });
});

describe('writing it down', () => {
  it('working for twizzle 5', () => {
    assert.equal(workingFor({ start: 0, step: 3 }, 5), '3 × 5');
    assert.equal(workingFor({ start: 1, step: 3 }, 5), '3 × 5 + 1');
  });
  it('the rule', () => {
    assert.equal(ruleText({ start: 0, step: 4 }), '4 × n');
    assert.equal(ruleText({ start: 2, step: 4 }), '4 × n + 2');
  });
});

describe('reading a typed answer', () => {
  it('reads a plain number, with or without "m"', () => {
    assert.equal(readAnswer('151'), 151);
    assert.equal(readAnswer(' 151 m '), 151);
  });
  it('works out typed working, with ×, x or *', () => {
    assert.equal(readAnswer('3 × 50 + 1'), 151);
    assert.equal(readAnswer('3x50+1'), 151);
    assert.equal(readAnswer('3*50 + 1'), 151);
    assert.equal(readAnswer('1 + 3 × 50'), 151, 'times before plus');
    assert.equal(readAnswer('(50 - 1) × 3 + 4'), 151);
  });
  it('gives null for anything it cannot read', () => {
    for (const bad of ['', 'abc', '3 +', '2 ** 3', 'alert(1)', '3 × (', '1/0']) assert.equal(readAnswer(bad), null, bad);
  });
});

describe('the note after a far answer', () => {
  it('the rink is 60 m long', () => assert.equal(RINK_LENGTH, 60));
  it('151 m is about 2½ rinks', () => assert.equal(rinkNote(151), '151 m, about 2½ rinks long'));
  it('60 m is exactly one rink', () => assert.equal(rinkNote(60), '60 m, exactly one rink long'));
  it('a distance that fits on the rink says so', () => assert.equal(rinkNote(46), '46 m, still on the rink'));
});

describe('choices for a hard far twizzle', () => {
  const p = { start: 4, step: 7 }, n = 100; // right answer 704
  const choices = choicesFor(p, n, () => 0.3);
  it('gives 4 different choices, one of them right', () => {
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices).size, 4);
    assert.ok(choices.includes(704));
  });
  it('the wrong ones come from common mistakes', () => {
    const mistakes = [7 * 100, 4 + 7 * 99, 4 + 7 * 101, (7 + 4) * 100];
    assert.equal(choices.filter(c => c !== 704).length, 3);
    for (const c of choices.filter(c => c !== 704)) assert.ok(mistakes.includes(c), `${c}`);
  });
});
