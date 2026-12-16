// Checks for one Twizzles round. Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createTwizzleRound, setStart, setStep, skate, currentTask, answerPosition, answerRule,
  hintFor, showAnswer, choicesNow, FAR_TWIZZLES,
} from './twizzle-round.js';
import { positionAt } from './twizzles.js';

const fixed = v => () => v;
const round = (level, rnd = 0) => createTwizzleRound({ level, random: fixed(rnd) });
// Answer whatever is asked, correctly.
function solveNext(r) {
  const t = currentTask(r);
  return t.kind === 'rule' ? answerRule(r, String(r.step), String(r.start)) : answerPosition(r, String(positionAt(r, t.n)));
}

describe('making the program', () => {
  it('level 1 starts at 0 m with 3 m per twizzle; start cannot change', () => {
    const r = round(1);
    assert.deepEqual([r.stage, r.start, r.step], ['make', 0, 3]);
    setStart(r, +1);
    assert.equal(r.start, 0);
    setStep(r, +1);
    assert.equal(r.step, 4);
  });
  it('level 2 start dial goes 1 to 5 and wraps', () => {
    const r = round(2);
    const seen = [r.start];
    for (let i = 0; i < 5; i++) { setStart(r, +1); seen.push(r.start); }
    assert.deepEqual(seen, [1, 2, 3, 4, 5, 1]);
  });
  it('skating shows twizzles 1 to 4 and locks the dials', () => {
    const r = round(2);
    skate(r);
    assert.deepEqual(r.shownTwizzles, [1, 2, 3, 4]);
    setStep(r, +1);
    assert.equal(r.step, 3);
  });
});

describe('what gets asked', () => {
  it('levels 1 and 2: twizzles 5, 6, 10, then the rule, then a far twizzle', () => {
    const r = round(1);
    skate(r);
    const asked = [];
    while (!r.done) { const t = currentTask(r); asked.push(t.kind === 'rule' ? 'rule' : t.n); solveNext(r); }
    assert.deepEqual(asked.slice(0, 4), [5, 6, 10, 'rule']);
    assert.ok(FAR_TWIZZLES.includes(asked[4]));
  });
  it('level 3: the rule first, then twizzles 5, 10 and a far one', () => {
    const r = round(3);
    skate(r);
    const asked = [];
    while (!r.done) { const t = currentTask(r); asked.push(t.kind === 'rule' ? 'rule' : t.n); solveNext(r); }
    assert.deepEqual(asked.slice(0, 3), ['rule', 5, 10]);
    assert.equal(asked.length, 4);
  });
});

describe('answers', () => {
  it('accepts the number or the working', () => {
    const r = round(2); // start 1, step 3
    skate(r);
    assert.equal(answerPosition(r, '3 × 5 + 1').correct, true);
    assert.equal(answerPosition(r, '19').correct, true);
  });
  it('a wrong answer stays on the same twizzle', () => {
    const r = round(2);
    skate(r);
    assert.equal(answerPosition(r, '15').correct, false);
    assert.equal(currentTask(r).n, 5);
  });
  it('something unreadable gets a helpful message, not "wrong"', () => {
    const r = round(2);
    skate(r);
    const res = answerPosition(r, 'sixteen');
    assert.equal(res.correct, false);
    assert.match(res.message, /number/i);
  });
  it('the rule: level 1 has one blank, level 2 has two', () => {
    const r1 = round(1);
    skate(r1);
    for (let i = 0; i < 3; i++) solveNext(r1);
    assert.equal(answerRule(r1, '3').correct, true);
    const r2 = round(2);
    skate(r2);
    for (let i = 0; i < 3; i++) solveNext(r2);
    assert.equal(answerRule(r2, '3', '2').correct, false);
    assert.equal(answerRule(r2, '3', '1').correct, true);
  });
  it('a far answer comes with a note about the rink', () => {
    const r = round(2, 0.4); // far twizzle 50: 3 × 50 + 1 = 151
    skate(r);
    for (let i = 0; i < 4; i++) solveNext(r);
    assert.equal(currentTask(r).n, 50);
    assert.match(answerPosition(r, '151').message, /about 2½ rinks long/);
  });
  it('finishing without Show me on the far twizzle earns the next level', () => {
    const r = round(1);
    skate(r);
    while (!r.done) solveNext(r);
    assert.equal(r.earned, true);
  });
});

describe('choices', () => {
  it('only level 3 offers choices, and only for the far twizzle', () => {
    const r2 = round(2);
    skate(r2);
    while (!r2.done) { assert.equal(choicesNow(r2), null); solveNext(r2); }
    const r3 = round(3);
    skate(r3);
    for (let i = 0; i < 3; i++) { assert.equal(choicesNow(r3), null); solveNext(r3); }
    const c = choicesNow(r3);
    assert.equal(c.length, 4);
    assert.ok(c.includes(positionAt(r3, currentTask(r3).n)));
  });
});

describe('hints and Show me', () => {
  it('near twizzle: hint 1 says where the last one was, hint 2 says what to add', () => {
    const r = round(2); // start 1, step 3
    skate(r);
    assert.equal(hintFor(r, 1), 'After twizzle 4 the skater was at 13 m. Each twizzle travels 3 m.');
    assert.equal(hintFor(r, 2), 'Add 3 m to 13 m.');
  });
  it('twizzle 10 hints use the rule', () => {
    const r = round(2);
    skate(r);
    solveNext(r); solveNext(r);
    assert.equal(currentTask(r).n, 10);
    assert.match(hintFor(r, 1), /3 × n \+ 1/);
    assert.equal(hintFor(r, 2), 'Twizzle 10 is at 3 × 10 + 1 metres.');
  });
  it('rule hints: what each twizzle adds, then where the skater starts', () => {
    const r = round(3, 0); // start 1, step 3
    skate(r);
    assert.match(hintFor(r, 1), /adds 3 m/);
    assert.match(hintFor(r, 2), /starts at 1 m/);
  });
  it('Show me works only after both hints, and a shown far twizzle does not earn the level', () => {
    const r = round(1);
    skate(r);
    for (let i = 0; i < 4; i++) solveNext(r);
    assert.equal(showAnswer(r), null);
    hintFor(r, 1); hintFor(r, 2);
    assert.ok(showAnswer(r));
    assert.equal(r.done, true);
    assert.equal(r.earned, false);
  });
});
