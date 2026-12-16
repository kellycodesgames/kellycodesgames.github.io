// Checks for one Spins round: make the spin, skate it, then predict near and far spins.
// Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRound, setTurn, setStart, skate, current, answer, hintFor, HINT_COUNT, showAnswer, FAR_SPINS,
} from './round.js';
import { facingAt } from './spins.js';

const fixed = value => () => value; // a "random" that always gives the same number
const level1 = () => createRound({ level: 1, random: fixed(0) });
const answerAll = r => { while (!r.done) answer(r, facingAt(r, current(r))); };

describe('making the spin', () => {
  it('starts in the make stage, facing N, with the level\'s first turn', () => {
    const r = level1();
    assert.equal(r.stage, 'make');
    assert.equal(r.start, 'N');
    assert.equal(r.turn, 2);
  });
  it('the turn dial only offers the level\'s turns, and wraps around', () => {
    const r = createRound({ level: 3, random: fixed(0) });
    const seen = [r.turn];
    for (let i = 0; i < 4; i++) { setTurn(r, +1); seen.push(r.turn); }
    assert.deepEqual(seen, [1, 3, 5, 7, 1]);
    setTurn(r, -1);
    assert.equal(r.turn, 7);
  });
  it('level 1 start dial only offers N, E, S, W', () => {
    const r = level1();
    const seen = [];
    for (let i = 0; i < 4; i++) { setStart(r, +1); seen.push(r.start); }
    assert.deepEqual(seen, ['E', 'S', 'W', 'N']);
  });
  it('dials are locked once the program is skated', () => {
    const r = level1();
    skate(r);
    setTurn(r, +1); setStart(r, +1);
    assert.equal(r.start, 'N');
  });
});

describe('skating and predicting', () => {
  it('skating shows spins 1 to 4, then asks for 5, 6, 10 and a far spin', () => {
    const r = level1();
    skate(r);
    assert.equal(r.stage, 'predict');
    assert.deepEqual(r.shownSpins, [1, 2, 3, 4]);
    assert.deepEqual(r.targets.slice(0, 3), [5, 6, 10]);
    assert.ok(FAR_SPINS.includes(r.targets[3]));
    assert.equal(current(r), 5);
  });
  it('a right answer moves on; a wrong one stays put', () => {
    const r = level1();
    skate(r);
    assert.equal(answer(r, 'W').correct, false);
    assert.equal(current(r), 5);
    const res = answer(r, 'E');
    assert.equal(res.correct, true);
    assert.equal(current(r), 6);
  });
  it('answering all four yourself finishes the round and earns the next level', () => {
    const r = level1();
    skate(r);
    answerAll(r);
    assert.equal(r.done, true);
    assert.equal(r.earned, true);
  });
});

describe('hints and Show me', () => {
  it('there are two hints before Show me', () => assert.equal(HINT_COUNT, 2));
  it('the first hint for a far spin says how often it repeats', () => {
    const r = createRound({ level: 3, random: fixed(0.4) });
    setTurn(r, +1); // 3/8
    skate(r);
    for (let i = 0; i < 3; i++) answer(r, facingAt(r, current(r)));
    assert.match(hintFor(r, 1), /every 8 spins/);
  });
  it('the second hint for a far spin points to the matching early spin', () => {
    const r = createRound({ level: 3, random: fixed(0.4) });
    setTurn(r, +1);
    skate(r);
    for (let i = 0; i < 3; i++) answer(r, facingAt(r, current(r)));
    assert.equal(current(r), 50);
    assert.match(hintFor(r, 2), /6 full cycles/);
    assert.match(hintFor(r, 2), /spin 2\b/);
  });
  it('a far spin that lands exactly on a cycle says so plainly', () => {
    const r = level1(); // quarter turns, far spin 20
    skate(r);
    for (let i = 0; i < 3; i++) answer(r, facingAt(r, current(r)));
    assert.equal(current(r), 20);
    assert.equal(hintFor(r, 2), 'Spin 20 is exactly 5 full cycles of 4 spins, so the skater is back to facing N.');
  });
  it('a whole-turn hint says the skater always ends facing the start', () => {
    const r = level1();
    setTurn(r, +1); setTurn(r, +1); // 1/4 → 1/2 → 1
    assert.equal(r.turn, 8);
    skate(r);
    for (let i = 0; i < 3; i++) answer(r, facingAt(r, current(r)));
    assert.equal(hintFor(r, 2), 'Each spin is a whole turn, so after every spin the skater faces N again.');
  });
  it('Show me does nothing until both hints are used', () => {
    const r = level1();
    skate(r);
    assert.equal(showAnswer(r), null);
    hintFor(r, 1); hintFor(r, 2);
    assert.equal(showAnswer(r).facing, 'E');
    assert.equal(current(r), 6);
  });
  it('a far spin that was shown finishes the round but does not earn the next level', () => {
    const r = level1();
    skate(r);
    for (let i = 0; i < 3; i++) answer(r, facingAt(r, current(r)));
    hintFor(r, 1); hintFor(r, 2);
    showAnswer(r);
    assert.equal(r.done, true);
    assert.equal(r.earned, false);
  });
});
