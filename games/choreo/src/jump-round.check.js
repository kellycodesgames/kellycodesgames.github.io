// Checks for the three Jumps stages. Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createJumpRound, chooseJump, chooseSize, addToCombo, clearCombo, jumpNow, watch, answer,
  patternQuestion, answerPattern, hintFor, STAGE1_NEEDS, STAGE2_STREAK, STAGE3_NEEDS,
} from './jump-round.js';

// Stage 1 helper: pick, watch, answer correctly.
function watchAndAnswer(r, jump, size) {
  chooseJump(r, jump); chooseSize(r, size);
  watch(r);
  return answer(r, ['axel', 'waltz'].includes(jump) ? 'opposite' : 'same');
}

describe('stage 1: watch, then say which way it landed', () => {
  it('you have to watch before answering', () => {
    const r = createJumpRound({ stage: 1 });
    assert.equal(answer(r, 'same').correct, false);
    assert.equal(r.notebook.length, 0);
  });
  it('a right answer goes into the notebook', () => {
    const r = createJumpRound({ stage: 1 });
    const res = watchAndAnswer(r, 'axel', 'double');
    assert.equal(res.correct, true);
    assert.deepEqual(r.notebook[0], { name: 'Double axel', turns: '2½', lands: 'opposite', predicted: false });
  });
  it('a wrong answer asks you to look again and adds nothing', () => {
    const r = createJumpRound({ stage: 1 });
    chooseJump(r, 'axel'); watch(r);
    const res = answer(r, 'same');
    assert.equal(res.correct, false);
    assert.match(res.message, /look again|watch/i);
    assert.equal(r.notebook.length, 0);
  });
  it(`finishes after ${STAGE1_NEEDS} different jumps, with at least one axel and one other jump`, () => {
    const r = createJumpRound({ stage: 1 });
    for (const s of ['single', 'double', 'triple', 'quad']) watchAndAnswer(r, 'flip', s);
    assert.equal(r.done, false, 'no half-turn jump yet');
    watchAndAnswer(r, 'axel', 'single');
    assert.equal(r.done, true);
  });
  it('the same jump twice only counts once', () => {
    const r = createJumpRound({ stage: 1 });
    for (let i = 0; i < 5; i++) watchAndAnswer(r, 'axel', 'single');
    assert.equal(r.done, false);
  });
});

describe('stage 2: predict first, then find the pattern', () => {
  it('you predict before watching; Jump! alone does nothing', () => {
    const r = createJumpRound({ stage: 2 });
    assert.equal(watch(r), false);
    const res = answer(r, 'same'); // single flip by default
    assert.equal(res.correct, true);
    assert.equal(r.phase, 'result');
  });
  it(`${STAGE2_STREAK} right predictions in a row bring the pattern questions`, () => {
    const r = createJumpRound({ stage: 2 });
    const jumps = [['lutz', 'double'], ['axel', 'double'], ['flip', 'triple'], ['waltz', 'single']];
    for (const [j, s] of jumps.slice(0, STAGE2_STREAK)) { chooseJump(r, j); chooseSize(r, s); answer(r, ['axel', 'waltz'].includes(j) ? 'opposite' : 'same'); }
    assert.equal(r.phase, 'pattern');
    assert.equal(patternQuestion(r).key, 'which');
  });
  it('a wrong prediction resets the streak', () => {
    const r = createJumpRound({ stage: 2 });
    answer(r, 'same'); answer(r, 'same');
    chooseJump(r, 'axel'); answer(r, 'same');
    assert.equal(r.streak, 0);
  });
  it('pattern: "which jumps land the opposite way?" (axel and waltz jump) then "why?"', () => {
    const r = createJumpRound({ stage: 2 });
    r.phase = 'pattern'; r.patternStep = 0;
    assert.equal(answerPattern(r, 'doubles').correct, false);
    assert.equal(answerPattern(r, 'flip-lutz').correct, false);
    assert.equal(answerPattern(r, 'axel-waltz').correct, true);
    assert.equal(patternQuestion(r).key, 'why');
    assert.equal(answerPattern(r, 'half').correct, true);
    assert.equal(r.done, true);
  });
});

describe('stage 3: build a combination and predict', () => {
  it('builds a combination of up to 3 jumps', () => {
    const r = createJumpRound({ stage: 3 });
    chooseJump(r, 'axel'); chooseSize(r, 'triple'); addToCombo(r);
    chooseJump(r, 'lutz'); chooseSize(r, 'double'); addToCombo(r);
    addToCombo(r); addToCombo(r);
    assert.equal(r.combo.length, 3);
    clearCombo(r);
    assert.equal(r.combo.length, 0);
  });
  it('triple axel + double lutz: predicting "opposite" is right', () => {
    const r = createJumpRound({ stage: 3 });
    chooseJump(r, 'axel'); chooseSize(r, 'triple'); addToCombo(r);
    chooseJump(r, 'lutz'); chooseSize(r, 'double'); addToCombo(r);
    assert.deepEqual(jumpNow(r).map(e => e.jump), ['axel', 'lutz']);
    const res = answer(r, 'opposite');
    assert.equal(res.correct, true);
    assert.match(res.message, /5½ turns/);
    assert.deepEqual(r.notebook[0], { name: 'Triple axel + Double lutz', turns: '5½', lands: 'opposite', predicted: true });
  });
  it('needs at least 2 jumps to predict', () => {
    const r = createJumpRound({ stage: 3 });
    chooseJump(r, 'axel'); addToCombo(r);
    assert.equal(answer(r, 'opposite').correct, false);
    assert.equal(r.notebook.length, 0);
  });
  it(`finishes after ${STAGE3_NEEDS} right predictions, one of them with two half-turn jumps`, () => {
    const r = createJumpRound({ stage: 3 });
    const play = (combo, ans) => { clearCombo(r); for (const [j, s] of combo) { chooseJump(r, j); chooseSize(r, s); addToCombo(r); } answer(r, ans); };
    play([['axel', 'triple'], ['lutz', 'double']], 'opposite');
    play([['lutz', 'triple'], ['flip', 'double']], 'same');
    play([['flip', 'double'], ['lutz', 'double']], 'same');
    assert.equal(r.done, false, 'no combo with two half-turn jumps yet');
    play([['axel', 'double'], ['waltz', 'single']], 'same');
    assert.equal(r.done, true);
  });
});

describe('picking the waltz jump', () => {
  it('sets the size to single', () => {
    const r = createJumpRound({ stage: 1 });
    chooseSize(r, 'triple'); chooseJump(r, 'waltz');
    assert.equal(r.size, 'single');
    chooseSize(r, 'double');
    assert.equal(r.size, 'single');
  });
});

describe('hints', () => {
  it('each stage has a hint', () => {
    assert.match(hintFor(createJumpRound({ stage: 1 })), /arrow/i);
    assert.match(hintFor(createJumpRound({ stage: 2 })), /notebook/i);
    assert.match(hintFor(createJumpRound({ stage: 3 })), /half turn/i);
  });
});
