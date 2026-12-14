// Checks for Prime Slalom's math rules. Run with: node --test games/prime-slalom/src/*.check.js
// Named *.check.js (not *.test.js) so the repository's Vitest run does not pick it up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isPrime, divisors, listWords, explainNumber, divisibleMessage,
  SECTIONS, TIER_LABELS, LEVEL_LABELS, PRIME_TRAILS, RUN_ROWS, makeCourse, passedTrail,
  DIVISORS, DIVISOR_TIER, DIVISOR_MAX, divisorMax, divisorBands, DIFFICULTY_RAMP, divisorSection, getChallenge, nextRun,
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
  it('builds the "divisible by" pop-up message for primes', () => {
    assert.deepEqual(divisibleMessage(51), { title: '51 is not prime', body: 'It is divisible by 3 and 17.' });
    assert.deepEqual(divisibleMessage(12), { title: '12 is not prime', body: 'It is divisible by 2, 3, 4 and 6.' });
    assert.deepEqual(divisibleMessage(1), { title: '1 is not prime', body: 'Its only factor is 1.' });
  });
});

describe('level names', () => {
  it('uses ski-sign names: Easiest, More difficult, Black diamond, Double black diamond', () => {
    assert.deepEqual(TIER_LABELS, { green: 'Easiest', blue: 'More difficult', black: 'Black diamond', double: 'Double black diamond' });
    assert.equal(LEVEL_LABELS.full, 'Full mountain');
    assert.deepEqual(SECTIONS.map(s => s.label), ['Easiest', 'More difficult', 'Black diamond']);
  });
  it('offers primes on Easiest, More difficult, Black diamond and Full mountain', () => {
    assert.deepEqual(PRIME_TRAILS, ['green', 'blue', 'black', 'full']);
  });
});

describe('prime trails', () => {
  const byKey = Object.fromEntries(SECTIONS.map(s => [s.key, s]));
  it('has three trails, each a little faster than the last', () => {
    assert.deepEqual(SECTIONS.map(s => s.key), ['green', 'blue', 'black']);
    assert.ok(byKey.green.secPerRow > byKey.blue.secPerRow && byKey.blue.secPerRow > byKey.black.secPerRow);
  });
  it('uses only primes as answers and only non-primes as wrong answers', () => {
    assert.equal(SECTIONS.length, 3);
    for (const s of SECTIONS) {
      assert.ok(s.answers.length >= 8 && s.decoys.length >= 8, `${s.key} has enough numbers`);
      assert.ok(s.answers.every(isPrime), `${s.key} answers`);
      assert.ok(s.decoys.every(n => !isPrime(n)), `${s.key} decoys`);
    }
  });
  it('makes harder wrong answers "feel" prime: odd and not ending in 5 (or 1)', () => {
    for (const key of ['blue', 'black']) assert.ok(byKey[key].decoys.every(n => n === 1 || (n % 2 === 1 && n % 5 !== 0)), key);
  });
});

describe('prime courses', () => {
  const random = seeded(42);
  for (const level of PRIME_TRAILS) {
    it(`${level}: 300 courses, each with ${RUN_ROWS} rows of 3 different numbers and exactly one prime`, () => {
      for (let k = 0; k < 300; k++) {
        const course = makeCourse(level, random);
        assert.equal(course.length, RUN_ROWS);
        for (const row of course) {
          assert.equal(new Set(row.numbers).size, 3);
          assert.equal(row.numbers.filter(isPrime).length, 1, `row ${row.numbers}`);
          assert.ok(isPrime(row.numbers[row.answerLane]));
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
  it('runs Full mountain Easiest → More difficult → Black diamond', () => {
    const keys = makeCourse('full', random).map(r => r.section.key);
    assert.deepEqual([...new Set(keys)], ['green', 'blue', 'black']);
  });
  it('gives the same course for the same random seed (repeatable)', () => {
    assert.deepEqual(makeCourse('blue', seeded(7)).map(r => r.numbers), makeCourse('blue', seeded(7)).map(r => r.numbers));
  });
});

describe('divisibility', () => {
  it('offers 2, 3, 4, 5, 6, 7, 8, 9, 10 and 11, each fixed to a slope level by how hard its rule is', () => {
    assert.deepEqual([...DIVISORS].sort((a, b) => a - b), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    assert.deepEqual(DIVISOR_TIER, { 2: 'green', 5: 'green', 10: 'green', 3: 'blue', 9: 'blue', 4: 'blue', 6: 'black', 8: 'black', 7: 'double', 11: 'double' });
    assert.deepEqual(DIVISOR_MAX, { green: 100, blue: 150, black: 200, double: 150 });
  });
  it('each divisor reaches at least 35 times itself, so later gates have room for harder numbers', () => {
    assert.deepEqual(Object.fromEntries(DIVISORS.map(d => [d, divisorMax(d)])), { 2: 100, 5: 175, 10: 350, 3: 150, 9: 315, 4: 150, 6: 210, 8: 280, 7: 245, 11: 385 });
  });
  for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    it(`÷${d}: 200 courses with exactly one multiple of ${d} per row, all within the level's range`, () => {
      const random = seeded(d);
      const max = divisorMax(d);
      for (let k = 0; k < 200; k++) {
        const course = makeCourse(null, random, `div-${d}`);
        assert.equal(course.length, RUN_ROWS);
        for (const row of course) {
          assert.equal(new Set(row.numbers).size, 3);
          assert.equal(row.numbers.filter(n => n % d === 0).length, 1, `÷${d} row ${row.numbers}`);
          assert.equal(row.numbers[row.answerLane] % d, 0);
          assert.ok(row.numbers.every(n => n >= 10 && n <= max), `÷${d} range ${row.numbers}`);
          assert.equal(row.section.key, DIVISOR_TIER[d]);
        }
      }
    });
  }
  it('sorts the multiples of 3 into easy, medium and hard', () => {
    const { easy, medium, hard } = divisorBands(3);
    for (const n of [12, 21, 30, 33, 60, 66, 90, 99, 120, 150]) assert.ok(easy.includes(n), `${n} is easy`);
    for (const n of [39, 45, 51, 54, 57]) assert.ok(medium.includes(n), `${n} is medium`);
    for (const n of [87, 111, 132, 147]) assert.ok(hard.includes(n), `${n} is hard`);
    assert.ok(!medium.includes(60) && !hard.includes(90) && !hard.includes(120), 'round multiples stay easy');
  });
  for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    it(`÷${d}: every multiple from 10 to ${'the top'} is in exactly one band, and each band has enough numbers`, () => {
      const { easy, medium, hard } = divisorBands(d);
      const all = [...easy, ...medium, ...hard].sort((a, b) => a - b);
      const multiples = Array.from({ length: divisorMax(d) }, (_, i) => i + 1).filter(n => n >= 10 && n % d === 0);
      assert.deepEqual(all, multiples);
      assert.ok(easy.every(n => n <= 10 * d || n % (10 * d) === 0 || (n < 100 && n % 11 === 0)), `÷${d} easy: times table, round, or double-digit`);
      assert.ok(medium.every(n => n > 10 * d && n <= 25 * d), `÷${d} medium: up to 25 × ${d}`);
      assert.ok(hard.every(n => n > 25 * d), `÷${d} hard: above 25 × ${d}`);
      for (const band of [easy, medium, hard]) assert.ok(band.length >= 5, `÷${d} band sizes ${easy.length}/${medium.length}/${hard.length}`);
    });
  }
  it('ramps up through the run: 1–5 easy; 6–10 40/60/0; 11–15 20/50/30; 16–20 15/40/45', () => {
    assert.deepEqual(DIFFICULTY_RAMP, [
      { rows: [1, 5], easy: 1, medium: 0, hard: 0 },
      { rows: [6, 10], easy: 0.4, medium: 0.6, hard: 0 },
      { rows: [11, 15], easy: 0.2, medium: 0.5, hard: 0.3 },
      { rows: [16, 20], easy: 0.15, medium: 0.4, hard: 0.45 },
    ]);
  });
  for (const d of [3, 7, 9, 2, 11]) {
    it(`÷${d}: over 800 courses, each stretch of gates follows the ramp`, () => {
      const bands = divisorBands(d), random = seeded(100 + d);
      const bandOf = n => bands.easy.includes(n) ? 'easy' : bands.medium.includes(n) ? 'medium' : 'hard';
      const counts = DIFFICULTY_RAMP.map(() => ({ easy: 0, medium: 0, hard: 0, total: 0 }));
      for (let k = 0; k < 800; k++) {
        makeCourse(null, random, `div-${d}`).forEach((row, i) => {
          const stage = DIFFICULTY_RAMP.findIndex(s => i + 1 >= s.rows[0] && i + 1 <= s.rows[1]);
          counts[stage][bandOf(row.numbers[row.answerLane])]++;
          counts[stage].total++;
        });
      }
      DIFFICULTY_RAMP.forEach((stage, s) => {
        for (const band of ['easy', 'medium', 'hard']) {
          const share = counts[s][band] / counts[s].total;
          assert.ok(Math.abs(share - stage[band]) <= 0.04, `÷${d} gates ${stage.rows.join('–')}: ${band} ${(share * 100).toFixed(1)}% (want ${stage[band] * 100}%)`);
        }
      });
    });
  }
  for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    it(`÷${d}: never repeats a correct number within one run (500 runs)`, () => {
      const random = seeded(300 + d);
      for (let k = 0; k < 500; k++) {
        const answers = makeCourse(null, random, `div-${d}`).map(row => row.numbers[row.answerLane]);
        assert.equal(new Set(answers).size, answers.length, `÷${d} repeated: ${answers}`);
      }
    });
  }
  it('picks wrong answers that look right', () => {
    const decoys = d => divisorSection(d).decoys;
    for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) assert.ok(decoys(d).length >= 8, `÷${d} has enough wrong answers`);
    assert.ok(decoys(4).every(n => n % 2 === 0), '÷4: even numbers that are not multiples of 4');
    assert.ok(decoys(8).every(n => n % 4 === 0), '÷8: multiples of 4 that are not multiples of 8');
    assert.ok(decoys(9).every(n => n % 3 === 0), '÷9: multiples of 3 that are not multiples of 9');
    assert.ok(decoys(6).every(n => n % 2 === 0 || n % 3 === 0), '÷6: divisible by 2 or 3, not both');
    assert.ok(decoys(10).every(n => n % 5 === 0 || n % 2 === 0), '÷10: ending in 5, or even');
    for (const d of DIVISORS) assert.ok(decoys(d).every(n => n % d !== 0), `÷${d} decoys are never multiples`);
  });
  it('explains right and wrong answers with division', () => {
    const four = getChallenge('div-4');
    assert.equal(four.name, 'Divisible by 4');
    assert.equal(four.short, '÷4');
    assert.equal(four.isAnswer(36), true);
    assert.equal(four.isAnswer(34), false);
    assert.equal(four.rightText(36), '36 ÷ 4 = 9.');
    assert.equal(four.wrongText(34), '34 ÷ 4 = 8 remainder 2, so it is not divisible by 4.');
    assert.deepEqual(four.popup(34), { title: '34 is not divisible by 4', body: '34 ÷ 4 = 8 remainder 2.' });
  });
  it('has a divisibility tip for every divisor', () => {
    for (const d of DIVISORS) assert.ok(getChallenge(`div-${d}`).tip.length > 20, `tip for ${d}`);
    assert.match(getChallenge('div-3').tip, /digits/);
    assert.match(getChallenge('div-4').tip, /last two digits/);
  });
  it('keeps the prime challenge’s own messages', () => {
    const primes = getChallenge('prime');
    assert.equal(primes.name, 'Prime numbers');
    assert.equal(primes.wrongText(51), '51 = 3 × 17, so it is not prime.');
    assert.deepEqual(primes.popup(51), divisibleMessage(51));
  });
});

describe('passing levels and unlocking (one ladder for the whole game)', () => {
  it('passes a race finished with 2 or fewer wrong flags', () => {
    assert.equal(passedTrail({ level: 'blue', mode: 'race', crashed: false, misses: 2 }), true);
    assert.equal(passedTrail({ level: 'blue', mode: 'race', crashed: false, misses: 3 }), false);
    assert.equal(passedTrail({ level: 'blue', mode: 'race', crashed: true, misses: 2 }), false);
  });
  it('never passes practice runs or Full mountain', () => {
    assert.equal(passedTrail({ level: 'blue', mode: 'practice', crashed: false, misses: 0 }), false);
    assert.equal(passedTrail({ level: 'full', mode: 'race', crashed: false, misses: 0 }), false);
  });
  it('starts with Easiest, More difficult and Full mountain open', () => {
    const p = createProgress();
    assert.deepEqual(['green', 'blue', 'black', 'double', 'full'].map(l => isUnlocked(p, l)), [true, true, false, false, true]);
  });
  it('unlocks Black diamond by passing any More difficult race, and Double black by passing any Black diamond race', () => {
    const p = createProgress();
    assert.equal(recordResult(p, { level: 'green', passed: true }), null);
    assert.equal(recordResult(p, { level: 'blue', passed: false }), null);
    assert.equal(recordResult(p, { level: 'blue', passed: true }), 'black');
    assert.equal(isUnlocked(p, 'double'), false);
    assert.equal(recordResult(p, { level: 'black', passed: true }), 'double');
    assert.equal(isUnlocked(p, 'double'), true);
    assert.equal(recordResult(p, { level: 'double', passed: true }), null);
  });
  it('gives every visit fresh progress (nothing is saved)', () => {
    const p = createProgress(); recordResult(p, { level: 'blue', passed: true });
    assert.equal(isUnlocked(createProgress(), 'black'), false);
  });
  it('suggests the next level up for the same kind of run', () => {
    assert.deepEqual(nextRun({ challenge: 'prime', level: 'green' }), { challenge: 'prime', level: 'blue' });
    assert.deepEqual(nextRun({ challenge: 'prime', level: 'blue' }), { challenge: 'prime', level: 'black' });
    assert.equal(nextRun({ challenge: 'prime', level: 'black' }), null);
    assert.deepEqual(nextRun({ challenge: 'div-5', level: 'green' }), { challenge: 'div-3', level: 'blue' });
    assert.deepEqual(nextRun({ challenge: 'div-4', level: 'blue' }), { challenge: 'div-6', level: 'black' });
    assert.deepEqual(nextRun({ challenge: 'div-8', level: 'black' }), { challenge: 'div-7', level: 'double' });
    assert.equal(nextRun({ challenge: 'div-11', level: 'double' }), null);
  });
});
