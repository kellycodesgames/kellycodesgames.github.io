// Choreo: jump math (no web page code). Turns are counted in halves so they stay whole numbers:
// a double toe loop is 4 halves (2 turns); a double axel is 5 halves (2½ turns).
// Every jump here turns the same way, so only the total matters: an even number of halves
// lands facing the same way as take-off, an odd number the opposite way.
import { DIRECTIONS } from './spins.js';

// Skating toward N: the toe loop, salchow, loop, flip and lutz take off going backwards (facing S);
// the waltz jump and axel take off going forwards (facing N). Every jump lands going backwards (facing S).
export const JUMPS = [
  { key: 'toe loop', name: 'Toe loop', forward: false },
  { key: 'salchow', name: 'Salchow', forward: false },
  { key: 'loop', name: 'Loop', forward: false },
  { key: 'flip', name: 'Flip', forward: false },
  { key: 'lutz', name: 'Lutz', forward: false },
  { key: 'waltz', name: 'Waltz jump', forward: true, halfOnly: true },
  { key: 'axel', name: 'Axel', forward: true, extraHalf: true },
];
// 'same' = lands facing the same way as take-off (whole turns); 'opposite' = the half-turn jumps.
export const jumpsLanding = way => JUMPS.filter(j => (j.forward ? 'opposite' : 'same') === way);
export const SIZES = [
  { key: 'single', name: 'Single', turns: 1 }, { key: 'double', name: 'Double', turns: 2 },
  { key: 'triple', name: 'Triple', turns: 3 }, { key: 'quad', name: 'Quad', turns: 4 },
];

const jumpOf = key => JUMPS.find(j => j.key === key);
const sizeOf = key => SIZES.find(s => s.key === key);

export const sizesFor = jump => (jumpOf(jump).halfOnly ? ['single'] : SIZES.map(z => z.key));
export const halvesOf = (jump, size) => (jumpOf(jump).halfOnly ? 1 : sizeOf(size).turns * 2 + (jumpOf(jump).extraHalf ? 1 : 0));
export const takeoffFacing = jump => (jumpOf(jump).forward ? 'N' : 'S');
export const comboHalves = combo => combo.reduce((sum, e) => sum + halvesOf(e.jump, e.size), 0);
export function formatTurns(halves) {
  const whole = Math.floor(halves / 2), half = halves % 2 ? '½' : '';
  return whole ? `${whole}${half}` : half || '0';
}
export const turnsLabel = halves => `${formatTurns(halves)} ${halves <= 2 ? 'turn' : 'turns'}`;
export const landsFacing = halves => (halves % 2 ? 'opposite' : 'same');
export const jumpName = ({ jump, size }) => (jumpOf(jump).halfOnly ? jumpOf(jump).name : `${sizeOf(size).name} ${jumpOf(jump).name.toLowerCase()}`);
export const landingDirection = (start, halves) => DIRECTIONS[(DIRECTIONS.indexOf(start) + halves * 4) % 8];
