// Choreo: Practice jumps (no web page code). Any jump can be previewed; then the student builds
// a combination of 2–3 jumps, predicts whether it lands facing the same way as take-off or the
// opposite way, and watches. Every try goes in the notebook.
import { comboHalves, formatTurns, landsFacing, jumpName, sizesFor, turnsLabel } from './jumps.js';

export const MAX_COMBO = 3;

export function createPracticeRound() {
  return { move: 'jumps', jump: 'toe loop', size: 'single', combo: [], last: null, notebook: [], right: 0, tried: 0 };
}

export function chooseJump(r, jump) {
  r.jump = jump;
  if (!sizesFor(jump).includes(r.size)) r.size = sizesFor(jump)[0];
}
export function chooseSize(r, size) { if (sizesFor(r.jump).includes(size)) r.size = size; }
export function addToCombo(r) { if (r.combo.length < MAX_COMBO) r.combo.push({ jump: r.jump, size: r.size }); }
export function clearCombo(r) { r.combo = []; }

// The single jump picked, for previewing.
export const previewNow = r => [{ jump: r.jump, size: r.size }];

export function answer(r, said) {
  if (r.combo.length < 2) return { correct: false, message: 'Add at least 2 jumps to the combination first.' };
  const elements = [...r.combo], halves = comboHalves(elements), lands = landsFacing(halves);
  const correct = said === lands;
  r.last = elements;
  r.tried += 1;
  if (correct) r.right += 1;
  r.notebook.push({ name: elements.map(jumpName).join(' + '), turns: formatTurns(halves), lands, correct });
  return {
    correct,
    message: correct
      ? `Yes! ${turnsLabel(halves)} in all, so it lands facing the ${lands} way.`
      : `Not this time: it's ${turnsLabel(halves)}, so it lands facing the ${lands} way.`,
  };
}

export const hintFor = () =>
  'Each jump from the “opposite way” list flips the skater round. Count how many flips are in your combination: two flips cancel out.';
