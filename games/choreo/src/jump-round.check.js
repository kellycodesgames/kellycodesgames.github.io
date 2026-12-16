// Checks for Practice jumps: preview any jump, then build combinations and predict how they land.
// Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createPracticeRound, chooseJump, chooseSize, addToCombo, clearCombo, previewNow, answer, hintFor, MAX_COMBO,
} from './jump-round.js';

const build = (r, list) => { clearCombo(r); for (const [j, s] of list) { chooseJump(r, j); chooseSize(r, s); addToCombo(r); } };

describe('picking a jump', () => {
  it('starts on a single toe loop', () => {
    const r = createPracticeRound();
    assert.deepEqual(previewNow(r), [{ jump: 'toe loop', size: 'single' }]);
  });
  it('the waltz jump is single only', () => {
    const r = createPracticeRound();
    chooseSize(r, 'triple'); chooseJump(r, 'waltz');
    assert.equal(r.size, 'single');
    chooseSize(r, 'double');
    assert.equal(r.size, 'single');
  });
});

describe('combinations', () => {
  it(`up to ${MAX_COMBO} jumps`, () => {
    const r = createPracticeRound();
    for (let i = 0; i < 5; i++) addToCombo(r);
    assert.equal(r.combo.length, MAX_COMBO);
    clearCombo(r);
    assert.equal(r.combo.length, 0);
  });
  it('needs at least 2 jumps to predict', () => {
    const r = createPracticeRound();
    addToCombo(r);
    const res = answer(r, 'same');
    assert.equal(res.correct, false);
    assert.match(res.message, /at least 2/);
    assert.equal(r.notebook.length, 0);
  });
  it('triple axel + double toe loop: 5½ turns, lands the opposite way', () => {
    const r = createPracticeRound();
    build(r, [['axel', 'triple'], ['toe loop', 'double']]);
    const res = answer(r, 'opposite');
    assert.equal(res.correct, true);
    assert.match(res.message, /5½ turns/);
    assert.deepEqual(r.notebook[0], { name: 'Triple axel + Double toe loop', turns: '5½', lands: 'opposite', correct: true });
    assert.equal(r.right, 1);
  });
  it('two half-turn jumps land facing the same way again', () => {
    const r = createPracticeRound();
    build(r, [['axel', 'double'], ['waltz', 'single'], ['loop', 'triple']]);
    assert.equal(answer(r, 'same').correct, true);
  });
  it('a wrong prediction is recorded, with the right answer', () => {
    const r = createPracticeRound();
    build(r, [['lutz', 'triple'], ['salchow', 'double']]);
    const res = answer(r, 'opposite');
    assert.equal(res.correct, false);
    assert.match(res.message, /same way/);
    assert.equal(r.notebook[0].correct, false);
    assert.equal(r.right, 0);
    assert.equal(r.tried, 1);
  });
});

describe('hint', () => {
  it('points at the two lists', () => assert.match(hintFor(createPracticeRound()), /opposite/i));
});
