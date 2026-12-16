// Choreo: the three Jumps stages (no web page code).
//   1 Watch:            pick a jump, watch it, then say which way it landed. Goes in the notebook.
//   2 Find the pattern: predict before watching. After a run of right predictions, say which
//                       jumps land the opposite way, and why.
//   3 Combine:          build a combination of 2–3 jumps and predict where it lands.
import { comboHalves, formatTurns, landsFacing, jumpName } from './jumps.js';

export const STAGE1_NEEDS = 4;   // different jumps, including an axel and a non-axel
export const STAGE2_STREAK = 4;  // right predictions in a row
export const STAGE3_NEEDS = 3;   // right predictions, one of them a combo with two axels
const MAX_COMBO = 3;

export function createJumpRound({ stage = 1 } = {}) {
  return {
    move: 'jumps', stage, jump: 'toe loop', size: 'single', combo: [], phase: 'choose', last: null,
    notebook: [], seen: [], streak: 0, rightCombos: 0, twoAxels: false, patternStep: 0, done: false, earned: false,
  };
}

export function chooseJump(r, jump) { r.jump = jump; if (r.phase === 'result') r.phase = 'choose'; }
export function chooseSize(r, size) { r.size = size; if (r.phase === 'result') r.phase = 'choose'; }
export function addToCombo(r) { if (r.stage === 3 && r.combo.length < MAX_COMBO) r.combo.push({ jump: r.jump, size: r.size }); r.phase = 'choose'; }
export function clearCombo(r) { r.combo = []; r.phase = 'choose'; }

// The jump (or jumps) about to be skated.
export const jumpNow = r => (r.stage === 3 ? [...r.combo] : [{ jump: r.jump, size: r.size }]);
const nameOf = elements => elements.map(jumpName).join(' + ');

// Stage 1 only: Jump! plays the jump, then the student says how it landed.
// In stages 2 and 3 the prediction comes first, so this does nothing.
export function watch(r) {
  if (r.stage !== 1 || r.done || r.phase === 'pattern') return false;
  r.last = jumpNow(r);
  r.phase = 'answer';
  return true;
}

function record(r, elements, predicted) {
  const halves = comboHalves(elements);
  const entry = { name: nameOf(elements), turns: formatTurns(halves), lands: landsFacing(halves), predicted };
  r.notebook.push(entry);
  return entry;
}

export function answer(r, said) {
  if (r.done || r.phase === 'pattern') return { correct: false, message: '' };
  if (r.stage === 1) {
    if (r.phase !== 'answer') return { correct: false, message: 'Press Jump! and watch first.' };
    const lands = landsFacing(comboHalves(r.last));
    if (said !== lands) return { correct: false, message: 'Look again: watch the gold arrow as the skater lands.' };
    const entry = record(r, r.last, false);
    if (!r.seen.includes(entry.name)) r.seen.push(entry.name);
    r.phase = 'choose';
    const axel = r.seen.some(n => n.endsWith('axel')), other = r.seen.some(n => !n.endsWith('axel'));
    if (r.seen.length >= STAGE1_NEEDS && axel && other) r.done = r.earned = true;
    return { correct: true, message: `Yes: ${entry.turns} turns, and it landed facing the ${entry.lands} way.` };
  }
  const elements = jumpNow(r);
  if (r.stage === 3 && elements.length < 2) return { correct: false, message: 'Add at least 2 jumps to the combination first.' };
  r.last = elements;
  const entry = record(r, elements, true);
  const correct = said === entry.lands;
  r.phase = 'result';
  if (r.stage === 2) {
    r.streak = correct ? r.streak + 1 : 0;
    if (r.streak >= STAGE2_STREAK) { r.phase = 'pattern'; r.patternStep = 0; }
  } else if (correct) {
    r.rightCombos += 1;
    if (elements.filter(e => e.jump === 'axel').length >= 2) r.twoAxels = true;
    if (r.rightCombos >= STAGE3_NEEDS && r.twoAxels) r.done = r.earned = true;
  }
  const message = correct
    ? `Yes! ${entry.turns} turns in all, so it lands facing the ${entry.lands} way.`
    : `Not this time: it's ${entry.turns} turns, so it lands facing the ${entry.lands} way.`;
  return { correct, message };
}

const PATTERN = [
  {
    key: 'which', text: 'Look at your notebook. Which jumps land facing the opposite way?', right: 'axels',
    options: [{ key: 'axels', label: 'Axels' }, { key: 'doubles', label: 'Doubles' }, { key: 'triples', label: 'Triples' }, { key: 'none', label: 'None of them' }],
  },
  {
    key: 'why', text: 'Why do axels land facing the opposite way?', right: 'half',
    options: [{ key: 'half', label: 'An axel has an extra half turn' }, { key: 'higher', label: 'Axels go higher' }, { key: 'harder', label: 'Axels are harder' }, { key: 'faster', label: 'Axels spin faster' }],
  },
];

export const patternQuestion = r => (r.phase === 'pattern' ? PATTERN[r.patternStep] : null);

export function answerPattern(r, key) {
  const q = patternQuestion(r);
  if (!q) return { correct: false, message: '' };
  if (key !== q.right) return { correct: false, message: 'Not quite. Look at the turns column in your notebook.' };
  if (r.patternStep === PATTERN.length - 1) {
    r.done = r.earned = true;
    return { correct: true, message: 'Yes! Whole turns bring the skater back round; the extra half turn flips them.' };
  }
  r.patternStep += 1;
  return { correct: true, message: 'Yes, axels.' };
}

export function hintFor(r) {
  if (r.stage === 1) return 'Look at the gold arrow when the skater lands. Is it pointing the same way as the take-off arrow?';
  if (r.stage === 2) return 'Look at your notebook. Which jumps landed the opposite way? How many turns did they have?';
  return 'Add up the turns. Whole turns don’t change the direction; each extra half turn flips it.';
}
