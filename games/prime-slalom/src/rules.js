// Prime Slalom math rules: primes, divisibility, slope levels, courses, passing and unlocking.
// No page code here, so the rules can be checked on their own (see rules.check.js).

const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

/** Every divisor of n except 1 and n itself, smallest first. */
export function divisors(n) {
  return range(2, n - 1).filter(d => n % d === 0);
}

export function listWords(numbers) {
  if (numbers.length <= 2) return numbers.join(' and ');
  return `${numbers.slice(0, -1).join(', ')} and ${numbers[numbers.length - 1]}`;
}

export function explainNumber(n) {
  if (n === 1) return '1 is not prime: it has only one factor.';
  if (isPrime(n)) return `${n} is prime: its only factors are 1 and ${n}.`;
  const d = divisors(n)[0];
  return `${n} = ${d} × ${n / d}, so it is not prime.`;
}

/** Text for the pop-up shown when a student picks a number that is not prime. */
export function divisibleMessage(n) {
  if (n === 1) return { title: '1 is not prime', body: 'Its only factor is 1.' };
  return { title: `${n} is not prime`, body: `It is divisible by ${listWords(divisors(n))}.` };
}

// ---------- Slope levels ----------
export const TIERS = ['green', 'blue', 'black', 'double'];
export const TIER_LABELS = { green: 'Easiest', blue: 'More difficult', black: 'Black diamond', double: 'Double black diamond' };
export const LEVEL_LABELS = { ...TIER_LABELS, full: 'Full mountain' };
const TIER_SIGN = { green: 'EASIEST', blue: 'MORE DIFFICULT', black: 'BLACK DIAMOND', double: 'DOUBLE BLACK' };
const TIER_SPEED = { green: 4.0, blue: 3.6, black: 3.2, double: 3.2 }; // seconds per row at normal speed
const NEXT_TIER = { green: 'blue', blue: 'black', black: 'double' };

// ---------- Primes ----------
// Difficulty comes from how "prime-looking" the wrong answers are and how close they sit
// to the prime (51 next to 53 is harder than 50 next to 53), plus a slightly faster slope.
const primeSection = (key, fullRows, answers, decoys) => ({ key, label: TIER_LABELS[key], short: TIER_SIGN[key], fullRows, secPerRow: TIER_SPEED[key], answers, decoys });
export const SECTIONS = [
  primeSection('green', 6, range(2, 29).filter(isPrime), range(4, 30).filter(n => !isPrime(n) && (n % 2 === 0 || n % 5 === 0))),
  primeSection('blue', 7, range(7, 59).filter(isPrime), [1, ...range(9, 60).filter(n => !isPrime(n) && n % 2 && n % 5)]),
  primeSection('black', 7, range(31, 149).filter(isPrime), range(21, 150).filter(n => !isPrime(n) && n % 2 && n % 5)),
];
export const PRIME_TRAILS = ['green', 'blue', 'black', 'full'];

// ---------- Divisibility ----------
// Each divisor sits on a fixed slope level, set by how hard its rule is to check.
export const TIER_DIVISORS = { green: [2, 5, 10], blue: [3, 9, 4], black: [6, 8], double: [7, 11] };
export const DIVISORS = Object.values(TIER_DIVISORS).flat();
export const DIVISOR_TIER = Object.fromEntries(Object.entries(TIER_DIVISORS).flatMap(([tier, ds]) => ds.map(d => [d, tier])));
export const DIVISOR_MAX = { green: 100, blue: 150, black: 200, double: 150 };

// Wrong answers that look right: e.g. for ÷4, even numbers that are not multiples of 4.
const LOOKS_RIGHT = {
  2: n => n % 2 === 1,
  5: () => true,
  10: n => n % 5 === 0 || n % 2 === 0,
  3: () => true,
  9: n => n % 3 === 0,
  4: n => n % 2 === 0,
  6: n => n % 2 === 0 || n % 3 === 0,
  8: n => n % 4 === 0,
  7: n => n % 2 === 1 && n % 5 !== 0,
  11: () => true,
};

const TIPS = {
  2: 'Even numbers (ending in 0, 2, 4, 6 or 8) are divisible by 2.',
  5: 'Numbers ending in 0 or 5 are divisible by 5.',
  10: 'Numbers ending in 0 are divisible by 10.',
  3: 'Add the digits. If the sum is divisible by 3, so is the number.',
  9: 'Add the digits. If the sum is divisible by 9, so is the number.',
  4: 'Check the last two digits. If they make a number divisible by 4, so is the whole number.',
  6: 'It must pass both tests: even (for 2) and digits adding to a multiple of 3 (for 3).',
  8: 'Halve it three times. If every half is a whole number, it is divisible by 8.',
  7: 'Double the last digit and subtract it from the rest. If the result is divisible by 7, so is the number.',
  11: 'Add and subtract the digits in turn (first − second + third). If you get 0 or a multiple of 11, it is divisible by 11.',
};

export function divisorSection(d) {
  const tier = DIVISOR_TIER[d];
  if (!tier) throw new RangeError(`Unsupported divisor: ${d}`);
  const numbers = range(10, DIVISOR_MAX[tier]);
  return {
    key: tier, label: TIER_LABELS[tier], short: TIER_SIGN[tier], secPerRow: TIER_SPEED[tier],
    answers: numbers.filter(n => n % d === 0),
    decoys: numbers.filter(n => n % d !== 0 && LOOKS_RIGHT[d](n)),
  };
}

// ---------- Challenges: what the student is looking for ----------
const PRIME_CHALLENGE = {
  key: 'prime', kind: 'prime', name: 'Prime numbers', short: 'primes',
  isAnswer: isPrime, rightText: explainNumber, wrongText: explainNumber, popup: divisibleMessage,
  tip: 'A prime has exactly two factors: 1 and itself. Try dividing by 2, 3, 5 and 7.',
};

function divisibilityChallenge(d) {
  const split = n => [Math.floor(n / d), n % d];
  return {
    key: `div-${d}`, kind: 'divisible', divisor: d, name: `Divisible by ${d}`, short: `÷${d}`,
    isAnswer: n => Number.isInteger(n) && n % d === 0,
    rightText: n => `${n} ÷ ${d} = ${n / d}.`,
    wrongText: n => { const [q, r] = split(n); return `${n} ÷ ${d} = ${q} remainder ${r}, so it is not divisible by ${d}.`; },
    popup: n => { const [q, r] = split(n); return { title: `${n} is not divisible by ${d}`, body: `${n} ÷ ${d} = ${q} remainder ${r}.` }; },
    tip: TIPS[d],
  };
}

export function getChallenge(key = 'prime') {
  if (key === 'prime') return PRIME_CHALLENGE;
  const d = Number(String(key).replace('div-', ''));
  if (!DIVISOR_TIER[d]) throw new RangeError(`Unknown challenge: ${key}`);
  return divisibilityChallenge(d);
}

/** The slope level a run is on: chosen for primes, fixed by the divisor for divisibility. */
export function levelFor(challengeKey, level) {
  const challenge = getChallenge(challengeKey);
  return challenge.kind === 'divisible' ? DIVISOR_TIER[challenge.divisor] : level;
}

// ---------- Courses ----------
export const RUN_ROWS = 20;
export const PASS_MAX_MISSES = 2;
export const PENALTY_SECONDS = 3;
export const CRASH_AFTER = 3;

const pickFrom = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function makeRow(section, used, random) {
  const fresh = section.answers.filter(n => !used.has(n));
  const answer = pickFrom(fresh.length ? fresh : section.answers, random);
  used.add(answer);
  // The two wrong answers come from the five look-alikes closest to the right one.
  const near = section.decoys.filter(d => d !== answer).sort((a, b) => Math.abs(a - answer) - Math.abs(b - answer) || a - b).slice(0, 5);
  const first = pickFrom(near, random);
  const second = pickFrom(near.filter(d => d !== first), random);
  const numbers = shuffle([answer, first, second], random);
  return { numbers, answerLane: numbers.indexOf(answer), section };
}

/**
 * A 20-row course. For primes, level 'green' | 'blue' | 'black' stays on one trail and 'full'
 * runs green → blue → black. For divisibility ('div-4' etc.) the divisor sets the level.
 */
export function makeCourse(level = 'full', random = Math.random, challengeKey = 'prime') {
  const challenge = getChallenge(challengeKey);
  const used = new Set();
  if (challenge.kind === 'divisible') {
    const section = divisorSection(challenge.divisor);
    return Array.from({ length: RUN_ROWS }, () => makeRow(section, used, random));
  }
  if (level === 'full') return SECTIONS.flatMap(section => Array.from({ length: section.fullRows }, () => makeRow(section, used, random)));
  const section = SECTIONS.find(s => s.key === level);
  if (!section) throw new RangeError(`Unknown trail: ${level}`);
  return Array.from({ length: RUN_ROWS }, () => makeRow(section, used, random));
}

// ---------- Passing and unlocking ----------
/** A level is passed by finishing a race (no wipeout) with 2 or fewer wrong flags. */
export function passedTrail({ level, mode, crashed, misses }) {
  return mode === 'race' && level !== 'full' && !crashed && misses <= PASS_MAX_MISSES;
}

/** Which levels are open. One ladder for the whole game, kept in memory only: every visit starts fresh. */
export function createProgress() {
  return { unlocked: new Set(['green', 'blue']) };
}

export function isUnlocked(progress, level) {
  return level === 'full' || progress.unlocked.has(level);
}

/** Records a finished run. Returns the level it newly unlocked, or null. */
export function recordResult(progress, { level, passed }) {
  const next = NEXT_TIER[level];
  if (!passed || !next || progress.unlocked.has(next)) return null;
  progress.unlocked.add(next);
  return next;
}

/** The next level up for the same kind of run, or null at the top. */
export function nextRun({ challenge, level }) {
  const next = NEXT_TIER[level];
  if (!next) return null;
  if (getChallenge(challenge).kind === 'prime') return PRIME_TRAILS.includes(next) && next !== 'full' ? { challenge: 'prime', level: next } : null;
  return { challenge: `div-${TIER_DIVISORS[next][0]}`, level: next };
}
