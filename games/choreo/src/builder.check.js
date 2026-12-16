// Checks for Programs: counting the programs that fit a set of rules.
// Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ELEMENTS, BUILD_LEVELS, makeRound, generateRound, allPrograms, addBuilt, answerCount, hintFor, workingFor,
  showAnswer, HINT_COUNT, WINS_TO_PASS,
} from './builder.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const J4 = ['toe loop', 'salchow', 'loop', 'axel'];

describe('the elements', () => {
  it('7 jumps, 3 spins, 2 step sequences, 2 glides', () => {
    const count = k => ELEMENTS.filter(e => e.kind === k).length;
    assert.deepEqual(['jump', 'spin', 'steps', 'glide'].map(count), [7, 3, 2, 2]);
  });
  it('four levels', () => {
    assert.deepEqual(BUILD_LEVELS.map(l => l.name), ['Pick one of each', 'Order matters', 'Choose a few', 'Rules that cut the count']);
  });
});

describe('level 1: pick one of each', () => {
  const r = makeRound({ level: 1, type: 'each', slots: [J4, ['upright', 'sit', 'camel'], ['straight', 'circular']] });
  it('4 jumps × 3 spins × 2 step sequences = 24 programs', () => {
    assert.equal(allPrograms(r).length, 24);
    assert.equal(new Set(allPrograms(r).map(p => p.join())).size, 24);
    assert.equal(workingFor(r), '4 × 3 × 2 = 24');
  });
});

describe('level 2: order matters', () => {
  it('4 different elements in any order: 4 × 3 × 2 × 1 = 24', () => {
    const r = makeRound({ level: 2, type: 'order', items: ['axel', 'sit', 'circular', 'spiral'] });
    assert.equal(allPrograms(r).length, 24);
    assert.equal(workingFor(r), '4 × 3 × 2 × 1 = 24');
  });
  it('rule "a jump comes first", with 2 jumps among 4: 2 × 3 × 2 × 1 = 12', () => {
    const r = makeRound({ level: 2, type: 'order', items: ['axel', 'loop', 'sit', 'spiral'], rule: 'jump-first' });
    assert.equal(allPrograms(r).length, 12);
    assert.equal(workingFor(r), '2 × 3 × 2 × 1 = 12');
  });
  it('rule "the spin can’t come first": 3 × 3 × 2 × 1 = 18', () => {
    const r = makeRound({ level: 2, type: 'order', items: ['axel', 'sit', 'circular', 'spiral'], rule: 'spin-not-first' });
    assert.equal(allPrograms(r).length, 18);
  });
});

describe('level 3: choose a few', () => {
  const r = makeRound({ level: 3, type: 'choose', options: ['toe loop', 'salchow', 'loop', 'flip', 'lutz', 'axel'], k: 3 });
  it('3 jumps out of 6, order doesn’t matter: 20', () => {
    assert.equal(allPrograms(r).length, 20);
    assert.equal(workingFor(r), '6 × 5 × 4 = 120 in order; each choice of 3 is counted 3 × 2 × 1 = 6 times; 120 ÷ 6 = 20');
  });
  it('axel, loop, flip is the same choice as flip, axel, loop', () => {
    assert.equal(addBuilt(r, ['axel', 'loop', 'flip']).ok, true);
    const again = addBuilt(r, ['flip', 'axel', 'loop']);
    assert.equal(again.ok, false);
    assert.match(again.message, /already/i);
  });
});

describe('level 4: rules that cut the count', () => {
  it('one of each, but no camel spin straight after an axel: 24 − 2 = 22', () => {
    const r = makeRound({ level: 4, type: 'each', slots: [J4, ['upright', 'sit', 'camel'], ['straight', 'circular']], rule: 'no-axel-camel' });
    assert.equal(allPrograms(r).length, 22);
    assert.equal(workingFor(r), '4 × 3 × 2 = 24, take away the 1 × 1 × 2 = 2 with an axel then a camel spin: 24 − 2 = 22');
  });
  it('3 jumps out of 6, at least one axel: 20 − 10 = 10', () => {
    const r = makeRound({ level: 4, type: 'choose', options: ['toe loop', 'salchow', 'loop', 'flip', 'lutz', 'axel'], k: 3, rule: 'at-least-one-axel' });
    assert.equal(allPrograms(r).length, 10);
    assert.equal(workingFor(r), '20 ways to choose 3 of 6, take away the 10 with no axel (3 of the other 5): 20 − 10 = 10');
  });
});

describe('building programs by hand', () => {
  const r = makeRound({ level: 4, type: 'each', slots: [J4, ['upright', 'sit', 'camel'], ['straight', 'circular']], rule: 'no-axel-camel' });
  it('an unfinished program is not added', () => {
    assert.equal(addBuilt(r, ['axel', null, null]).ok, false);
  });
  it('a program that breaks a rule says which rule', () => {
    const res = addBuilt(r, ['axel', 'camel', 'straight']);
    assert.equal(res.ok, false);
    assert.match(res.message, /camel spin straight after an axel/);
  });
  it('a good program is added once', () => {
    assert.equal(addBuilt(r, ['loop', 'camel', 'straight']).ok, true);
    assert.equal(addBuilt(r, ['loop', 'camel', 'straight']).ok, false);
    assert.equal(r.built.length, 1);
  });
});

describe('answering', () => {
  it('a number or working like 4 × 3 × 2', () => {
    const r = makeRound({ level: 1, type: 'each', slots: [J4, ['upright', 'sit', 'camel'], ['straight', 'circular']] });
    assert.equal(answerCount(r, '20').correct, false);
    assert.equal(r.done, false);
    assert.equal(answerCount(r, '4 × 3 × 2').correct, true);
    assert.equal(r.done && r.solved, true);
  });
  it(`hints then Show me after ${HINT_COUNT}; a shown round does not count`, () => {
    const r = makeRound({ level: 1, type: 'each', slots: [J4, ['upright', 'sit', 'camel'], ['straight', 'circular']] });
    assert.equal(showAnswer(r), null);
    assert.match(hintFor(r, 1), /choices/);
    assert.match(hintFor(r, 2), /4 × 3 × 2/);
    assert.ok(showAnswer(r));
    assert.equal(r.solved, false);
  });
  it(`${WINS_TO_PASS} rounds solved open the next level`, () => assert.equal(WINS_TO_PASS, 3));
});

describe('made-up rounds stay a sensible size', () => {
  for (const level of [1, 2, 3, 4]) {
    it(`level ${level}: between 4 and 60 programs, and the working matches the count`, () => {
      for (let s = 1; s < 80; s++) {
        const r = generateRound(level, seeded(s));
        const n = allPrograms(r).length;
        assert.ok(n >= 4 && n <= 60, `seed ${s}: ${n}`);
        assert.equal(r.answer, n);
        assert.ok(workingFor(r).endsWith(`= ${n}`), workingFor(r));
      }
    });
  }
});
