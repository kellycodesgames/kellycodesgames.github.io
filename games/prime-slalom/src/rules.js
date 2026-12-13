// Prime Slalom math rules: primes, divisors, trail difficulty, courses, passing and unlocking.
// No page code here, so the rules can be checked on their own (see rules.check.js).

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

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

// Difficulty comes from how "prime-looking" the wrong answers are and how close they sit
// to the prime (51 next to 53 is harder than 50 next to 53), plus a slightly faster slope.
export const SECTIONS = [
  {
    key: 'green', label: 'Green circle', short: 'Green', fullRows: 6, secPerRow: 4.0,
    primes: range(2, 29).filter(isPrime),
    decoys: range(4, 30).filter(n => !isPrime(n) && (n % 2 === 0 || n % 5 === 0)), // even, or ends in 5/0
  },
  {
    key: 'blue', label: 'Blue square', short: 'Blue', fullRows: 7, secPerRow: 3.6,
    primes: range(7, 59).filter(isPrime),
    decoys: [1, ...range(9, 60).filter(n => !isPrime(n) && n % 2 && n % 5)], // odd look-alikes: 9, 21, 27, 39, 49, 51, 57
  },
  {
    key: 'black', label: 'Black diamond', short: 'Black', fullRows: 7, secPerRow: 3.2,
    primes: range(31, 149).filter(isPrime),
    decoys: range(21, 150).filter(n => !isPrime(n) && n % 2 && n % 5), // includes 91, 119, 133, 143
  },
];

export const LEVELS = ['green', 'blue', 'black', 'full'];
export const LEVEL_LABELS = { green: 'Green circle', blue: 'Blue square', black: 'Black diamond', full: 'Full mountain' };
export const NEXT_LEVEL = { green: 'blue', blue: 'black' };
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
  const fresh = section.primes.filter(p => !used.has(p));
  const prime = pickFrom(fresh.length ? fresh : section.primes, random);
  used.add(prime);
  // The two wrong answers come from the five look-alikes closest to the prime.
  const near = section.decoys.filter(d => d !== prime).sort((a, b) => Math.abs(a - prime) - Math.abs(b - prime) || a - b).slice(0, 5);
  const first = pickFrom(near, random);
  const second = pickFrom(near.filter(d => d !== first), random);
  const numbers = shuffle([prime, first, second], random);
  return { numbers, primeLane: numbers.indexOf(prime), section };
}

/** A 20-row course. 'green' | 'blue' | 'black' stay on one trail; 'full' runs green → blue → black. */
export function makeCourse(level = 'full', random = Math.random) {
  const used = new Set();
  if (level === 'full') return SECTIONS.flatMap(section => Array.from({ length: section.fullRows }, () => makeRow(section, used, random)));
  const section = SECTIONS.find(s => s.key === level);
  if (!section) throw new RangeError(`Unknown trail: ${level}`);
  return Array.from({ length: RUN_ROWS }, () => makeRow(section, used, random));
}

/** A trail is passed by finishing a race (no wipeout) with 2 or fewer wrong flags. */
export function passedTrail({ level, mode, crashed, misses }) {
  return mode === 'race' && level !== 'full' && !crashed && misses <= PASS_MAX_MISSES;
}

/** Which trails are open. Kept in memory only: every visit starts fresh and nothing is saved. */
export function createProgress() {
  return { unlocked: new Set(['green', 'blue', 'full']) };
}

export function isUnlocked(progress, level) {
  return progress.unlocked.has(level);
}

/** Records a finished run. Returns the trail it newly unlocked, or null. */
export function recordResult(progress, { level, passed }) {
  const next = NEXT_LEVEL[level];
  if (!passed || !next || progress.unlocked.has(next)) return null;
  progress.unlocked.add(next);
  return next;
}
