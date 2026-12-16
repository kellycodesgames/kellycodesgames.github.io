// Choreo: Full program math (no web page code). A program mixes spins and jumps. Everything turns
// clockwise, so the skater's final facing only depends on the total turns. Turns are counted in
// eighths so they stay whole numbers: a ⅜ spin is 3, a double axel (2½ turns) is 20.
import { DIRECTIONS } from './spins.js';
import { JUMPS, halvesOf, jumpName, sizesFor } from './jumps.js';

export const PROGRAM_LEVELS = [
  { level: 1, name: 'Quarter and half spins' },
  { level: 2, name: 'Eighth spins' },
  { level: 3, name: 'Find the missing spin' },
];

const FRACTION = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
export function formatEighths(e) {
  const whole = Math.floor(e / 8), part = FRACTION[e % 8];
  return whole ? `${whole}${part}` : part || '0';
}
const word = e => (e <= 8 ? 'turn' : 'turns');

export const eighthsOf = m => (m.kind === 'spin' ? m.turn * m.times : halvesOf(m.jump, m.size) * 4);
export const programEighths = moves => moves.reduce((sum, m) => sum + eighthsOf(m), 0);
export const facingAfter = (start, moves) => DIRECTIONS[(DIRECTIONS.indexOf(start) + programEighths(moves)) % 8];

export const moveLabel = m => (m.kind === 'spin' ? `Spin ${FRACTION[m.turn]}${m.times > 1 ? ` × ${m.times}` : ''}` : jumpName(m));
export function moveWorking(m) {
  const e = eighthsOf(m);
  return m.kind === 'spin'
    ? `${m.times} × ${FRACTION[m.turn]} = ${formatEighths(e)} ${word(e)}`
    : `${formatEighths(e)} ${word(e)}`;
}

// ---------- making programs ----------
const pick = (list, random) => list[Math.floor(random() * list.length)];
const spin = (turns, random) => ({ kind: 'spin', turn: pick(turns, random), times: 1 + Math.floor(random() * 3) });
function jump(random) {
  const j = pick(JUMPS, random).key;
  return { kind: 'jump', jump: j, size: pick(sizesFor(j), random) };
}
const ODD = [1, 3, 5, 7], ANY = [1, 2, 3, 4, 5, 6, 7];

export function generateProgram(level, random = Math.random) {
  const start = 'N';
  if (level === 1) return { start, moves: [spin([2, 4], random), jump(random), spin([2, 4], random)] };
  const moves = [spin(ODD, random), jump(random), spin(ANY, random), jump(random)];
  if (level === 2) return { start, moves };
  // Level 3: one spin is hidden. Offer four spins that all end differently; one matches the target.
  const missing = random() < 0.5 ? 0 : 2;
  const real = moves[missing];
  const target = facingAfter(start, moves);
  const used = new Set([eighthsOf(real) % 8]);
  const options = [real];
  while (options.length < 4) {
    const o = spin(ANY, random);
    if (!used.has(eighthsOf(o) % 8)) { used.add(eighthsOf(o) % 8); options.push(o); }
  }
  for (let k = options.length - 1; k > 0; k--) { const j = Math.floor(random() * (k + 1)); [options[k], options[j]] = [options[j], options[k]]; }
  return { start, moves, missing, options, target, answer: options.indexOf(real) };
}
