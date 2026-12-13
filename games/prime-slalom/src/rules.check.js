// Checks for Prime Slalom's math rules. Run with: node --test games/prime-slalom/src/*.check.js
// Named *.check.js (not *.test.js) so the repository's Vitest run does not pick it up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isPrime, divisors, listWords, explainNumber, divisibleMessage,
  SECTIONS, LEVELS, RUN_ROWS, makeCourse, passedTrail,
  createProgress, isUnlocked, recordResult,
} from './rules.js';

import { seeded } from './check-helpers.js';
const sievePrimes = max => {
  const composite = new Set();
  for (let i = 2; i * i <= max; i++) for (let j = i * i; j <= max; j += i) composite.add(j);
  return new Set(Array.from({ length: max - 1 }, (_, i) => i + 2).filter(n => !composite.has(n)));
};

describe('prime and divisor rules', () => {
  it('agrees with a sieve for 0 to 200', () => {
    const primes = sievePrimes(200);
    for (let n = 0; n <= 200; n++) assert.equal(isPrime(n), primes.has(n), `isPrime(${n})`);
  });
  it('treats the tricky look-alikes correctly', () => {
    assert.deepEqual([1, 2, 51, 53, 57, 91, 119, 133, 149].map(isPrime), [false, true, false, true, false, false, false, false, true]);
  });
  it('lists every divisor except 1 and the number itself', () => {
    assert.deepEqual(divisors(51), [3, 17]);
    assert.deepEqual(divisors(30), [2, 3, 5, 6, 10, 15]);
    assert.deepEqual(divisors(49), [7]);
    assert.deepEqual(divisors(1), []);
    assert.deepEqual(divisors(53), []);
  });
  it('joins numbers in plain English', () => {
    assert.equal(listWords([7]), '7');
    assert.equal(listWords([3, 17]), '3 and 17');
    assert.equal(listWords([2, 3, 4, 6]), '2, 3, 4 and 6');
  });
  it('explains each number', () => {
    assert.equal(explainNumber(51), '51 = 3 × 17, so it is not prime.');
    assert.equal(explainNumber(53), '53 is prime: its only factors are 1 and 53.');
    assert.equal(explainNumber(1), '1 is not prime: it has only one factor.');
  });
  it('builds the "divisible by" pop-up message', () => {
    assert.deepEqual(divisibleMessage(51), { title: '51 is not prime', body: 'It is divisible by 3 and 17.' });
    assert.deepEqual(divisibleMessage(12), { title: '12 is not prime', body: 'It is divisible by 2, 3, 4 and 6.' });
    assert.deepEqual(divisibleMessage(1), { title: '1 is not prime', body: 'Its only factor is 1.' });
  });
});

describe('trail sections', () => {
  const byKey = Object.fromEntries(SECTIONS.map(s => [s.key, s]));
  it('has green, blue and black trails, each a little faster than the last', () => {
    assert.deepEqual(SECTIONS.map(s => s.key), ['green', 'blue', 'black']);
    assert.ok(byKey.green.secPerRow > byKey.blue.secPerRow && byKey.blue.secPerRow > byKey.black.secPerRow);
  });
  it('uses only primes as answers and only non-primes as wrong answers', () => {
    assert.equal(SECTIONS.length, 3);
    for (const s of SECTIONS) {
      assert.ok(s.primes.length >= 8 && s.decoys.length >= 8, `${s.key} has enough numbers`);
      assert.ok(s.primes.every(isPrime), `${s.key} primes`);
      assert.ok(s.decoys.every(n => !isPrime(n)), `${s.key} decoys`);
    }
  });
  it('makes blue and black wrong answers "feel" prime: odd and not ending in 5 (or 1)', () => {
    for (const key of ['blue', 'black']) assert.ok(byKey[key].decoys.every(n => n === 1 || (n % 2 === 1 && n % 5 !== 0)), key);
  });
});

describe('courses', () => {
  const random = seeded(42);
  for (const level of LEVELS) {
    it(`${level}: 300 courses, each with ${RUN_ROWS} rows of 3 different numbers and exactly one prime`, () => {
      for (let k = 0; k < 300; k++) {
        const course = makeCourse(level, random);
        assert.equal(course.length, RUN_ROWS);
        for (const row of course) {
          assert.equal(new Set(row.numbers).size, 3);
          assert.equal(row.numbers.filter(isPrime).length, 1, `row ${row.numbers}`);
          assert.ok(isPrime(row.numbers[row.primeLane]));
          assert.ok(row.section.decoys.includes(row.numbers.find(n => !isPrime(n))));
        }
      }
    });
  }
  it('keeps each single-trail run on one trail and inside its number range', () => {
    const max = { green: 30, blue: 60, black: 150 };
    for (const level of ['green', 'blue', 'black']) {
      for (let k = 0; k < 100; k++) {
        const course = makeCourse(level, random);
        assert.ok(course.every(r => r.section.key === level));
        assert.ok(course.every(r => Math.max(...r.numbers) <= max[level]));
      }
    }
  });
  it('runs Full mountain green → blue → black', () => {
    const keys = makeCourse('full', random).map(r => r.section.key);
    assert.deepEqual([...new Set(keys)], ['green', 'blue', 'black']);
    assert.deepEqual(keys, [...keys].sort((a, b) => ['green', 'blue', 'black'].indexOf(a) - ['green', 'blue', 'black'].indexOf(b)));
  });
  it('gives the same course for the same random seed (repeatable)', () => {
    assert.deepEqual(makeCourse('blue', seeded(7)).map(r => r.numbers), makeCourse('blue', seeded(7)).map(r => r.numbers));
  });
});

describe('passing trails and unlocking', () => {
  it('passes a trail race finished with 2 or fewer wrong flags', () => {
    assert.equal(passedTrail({ level: 'blue', mode: 'race', crashed: false, misses: 2 }), true);
    assert.equal(passedTrail({ level: 'blue', mode: 'race', crashed: false, misses: 3 }), false);
    assert.equal(passedTrail({ level: 'blue', mode: 'race', crashed: true, misses: 2 }), false);
  });
  it('never passes practice runs or Full mountain', () => {
    assert.equal(passedTrail({ level: 'blue', mode: 'practice', crashed: false, misses: 0 }), false);
    assert.equal(passedTrail({ level: 'full', mode: 'race', crashed: false, misses: 0 }), false);
  });
  it('starts with Green, Blue and Full mountain open and Black locked', () => {
    const p = createProgress();
    assert.deepEqual(['green', 'blue', 'black', 'full'].map(l => isUnlocked(p, l)), [true, true, false, true]);
  });
  it('unlocks Black diamond only by passing Blue square', () => {
    const p = createProgress();
    assert.equal(recordResult(p, { level: 'green', passed: true }), null);
    assert.equal(recordResult(p, { level: 'blue', passed: false }), null);
    assert.equal(isUnlocked(p, 'black'), false);
    assert.equal(recordResult(p, { level: 'blue', passed: true }), 'black');
    assert.equal(isUnlocked(p, 'black'), true);
    assert.equal(recordResult(p, { level: 'blue', passed: true }), null, 'already unlocked');
  });
  it('gives every visit fresh progress (nothing is saved)', () => {
    const p = createProgress(); recordResult(p, { level: 'blue', passed: true });
    assert.equal(isUnlocked(createProgress(), 'black'), false);
  });
});
