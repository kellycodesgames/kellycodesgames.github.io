// Choreo: spin math (no web page code), so it can be checked on its own.
// A turn is counted in eighths of a full circle: 2 = 1/4 turn, 3 = 3/8 turn, 10 = 1 1/4 turns.
// Spins always turn clockwise (N → E → S → W).

export const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const FOUR = ['N', 'E', 'S', 'W'];

// Levels start easy and build up; each is unlocked by finishing the one before.
export const SPIN_LEVELS = [
  { level: 1, name: 'Quarter, half and whole turns', turns: [2, 4, 8] },
  { level: 2, name: 'Three-quarter turns', turns: [6] },
  { level: 3, name: 'Eighths', turns: [1, 3, 5, 7] },
  { level: 4, name: 'More than a full turn', turns: [10, 11, 12, 13, 14, 16] },
];

// The compass buttons a level uses (quarter-turn levels hide the diagonals).
export const directionsFor = level => (level <= 2 ? [...FOUR] : [...DIRECTIONS]);

// Which way the skater faces after spin n (spin 0 = the start).
export function facingAt({ start, turn }, n) {
  const from = DIRECTIONS.indexOf(start);
  if (from < 0) throw new Error(`Unknown direction: ${start}`);
  return DIRECTIONS[(from + turn * n) % 8];
}

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

// How many spins until the skater faces the start again.
export const repeatsEvery = turn => 8 / gcd(turn % 8 || 8, 8);

// 2 → "1/4", 3 → "3/8", 10 → "1 1/4".
export function formatTurn(turn) {
  const whole = Math.floor(turn / 8);
  const part = turn % 8;
  if (!part) return String(whole);
  const g = gcd(part, 8);
  const frac = `${part / g}/${8 / g}`;
  return whole ? `${whole} ${frac}` : frac;
}

// Working for a far spin: "repeats every 8, so spin 50 is 6 laps then acts like spin 2".
// A spin landing exactly on a lap acts like the last spin of the cycle (spin 8 of 4 → spin 4).
export function spinHint(p, n) {
  const every = repeatsEvery(p.turn);
  const leftover = n % every;
  const sameAs = leftover === 0 ? every : leftover;
  return { every, laps: Math.floor((n - sameAs) / every), sameAs, facing: facingAt(p, n) };
}

// Progress: which levels are finished.
export const newProgress = () => ({ finished: new Set() });
export const isLevelOpen = (p, level) => level === 1 || p.finished.has(level - 1);
export const finishLevel = (p, level) => { p.finished.add(level); };
