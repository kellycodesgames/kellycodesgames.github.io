// Choreo: one Full program round (no web page code).
// Levels 1–2: which way does the skater face at the end? Level 3: which spin fills the gap?
import { DIRECTIONS } from './spins.js';
import { generateProgram, facingAfter, programEighths, formatEighths, moveWorking, moveLabel, eighthsOf } from './program.js';

export const HINT_COUNT = 2;
export const WINS_TO_PASS = 3; // programs solved (without Show me) to open the next level

export function createProgramRound({ level = 1, random = Math.random } = {}) {
  return { move: 'program', level, program: generateProgram(level, random), hints: 0, done: false, solved: false, revealed: false };
}

const endFacing = r => facingAfter(r.program.start, r.program.moves);

function finish(r, solved) { r.done = true; r.solved = solved; }

export function answerFacing(r, dir) {
  if (r.done || r.level === 3) return { correct: false, message: '' };
  const end = endFacing(r);
  if (dir !== end) return { correct: false, message: 'Not quite. Try again, or ask for a hint.' };
  finish(r, true);
  return { correct: true, message: `Yes! ${formatEighths(programEighths(r.program.moves))} turns in all: the skater ends facing ${end}.` };
}

export function answerMissing(r, index) {
  if (r.done || r.level !== 3) return { correct: false, message: '' };
  if (index !== r.program.answer) return { correct: false, message: `Not quite: that would not end facing ${r.program.target}. Try again, or ask for a hint.` };
  finish(r, true);
  return { correct: true, message: `Yes! ${moveLabel(r.program.options[index])} makes the skater end facing ${r.program.target}.` };
}

// "⅛ turn clockwise from N" style wording for the leftover after whole turns.
function leftover(e, start) {
  const whole = Math.floor(e / 8), part = e % 8;
  if (!part) return `That’s ${formatEighths(e)} ${e === 8 ? 'turn' : 'turns'} in all: whole turns change nothing, so the skater ends facing ${start} again.`;
  if (!whole) return `That’s ${formatEighths(e)} turn in all, clockwise from ${start}.`;
  return `That’s ${formatEighths(e)} turns in all. The ${whole} whole ${whole === 1 ? 'turn changes' : 'turns change'} nothing, so it’s the same as ${formatEighths(part)} turn clockwise from ${start}.`;
}

export function hintFor(r, k) {
  if (r.done) return '';
  r.hints = Math.max(r.hints, k);
  const { start, moves } = r.program;
  if (r.level !== 3) {
    return k === 1 ? `Add up the turns: ${moves.map(moveWorking).join(', ')}.` : leftover(programEighths(moves), start);
  }
  const known = moves.filter((_, i) => i !== r.program.missing);
  const knownE = programEighths(known);
  const before = DIRECTIONS[(DIRECTIONS.indexOf(start) + knownE) % 8];
  if (k === 1) return `Add up the turns you know: ${known.map(moveWorking).join(', ')}. Without the missing spin, the skater would end facing ${before}.`;
  const need = (DIRECTIONS.indexOf(r.program.target) - DIRECTIONS.indexOf(before) + 8) % 8;
  return need
    ? `To get from ${before} to ${r.program.target}, the missing spin must add ${formatEighths(need)} turn, or ${formatEighths(need)} plus whole turns. Which choice does that?`
    : `The skater already ends facing ${r.program.target}, so the missing spin must be whole turns. Which choice does that?`;
}

export function showAnswer(r) {
  if (r.done || r.hints < HINT_COUNT) return null;
  r.revealed = true;
  finish(r, false);
  if (r.level === 3) {
    const o = r.program.options[r.program.answer];
    return { text: `The missing spin is ${moveLabel(o)} (${moveWorking(o)}).` };
  }
  return { text: `It ends facing ${endFacing(r)}: ${formatEighths(programEighths(r.program.moves))} turns in all.` };
}

export { eighthsOf };
