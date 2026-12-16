// Checks for Full program: a short program of spins and jumps; where does the skater end up facing?
// Turns are counted in eighths. Run with: node --test games/choreo/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  eighthsOf, programEighths, facingAfter, formatEighths, moveLabel, moveWorking, generateProgram, PROGRAM_LEVELS,
} from './program.js';
import {
  createProgramRound, answerFacing, answerMissing, hintFor, showAnswer, HINT_COUNT, WINS_TO_PASS,
} from './program-round.js';

const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const example = [
  { kind: 'spin', turn: 3, times: 3 },
  { kind: 'jump', jump: 'axel', size: 'double' },
  { kind: 'spin', turn: 2, times: 2 },
];

describe('adding up turns', () => {
  it('spin ⅜ × 3 = 9 eighths; double axel = 20 eighths; spin ¼ × 2 = 4 eighths', () => {
    assert.deepEqual(example.map(eighthsOf), [9, 20, 4]);
    assert.equal(programEighths(example), 33);
  });
  it('33 eighths is 4⅛ turns: from N the skater ends facing NE', () => {
    assert.equal(formatEighths(33), '4⅛');
    assert.equal(facingAfter('N', example), 'NE');
  });
  it('fractions read simply', () => {
    assert.deepEqual([0, 2, 4, 6, 8, 12, 9, 15].map(formatEighths), ['0', '¼', '½', '¾', '1', '1½', '1⅛', '1⅞']);
  });
  it('labels and working', () => {
    assert.deepEqual(example.map(moveLabel), ['Spin ⅜ × 3', 'Double axel', 'Spin ¼ × 2']);
    assert.deepEqual(example.map(moveWorking), ['3 × ⅜ = 1⅛ turns', '2½ turns', '2 × ¼ = ½ turn']);
  });
});

describe('making programs', () => {
  it('three levels', () => assert.deepEqual(PROGRAM_LEVELS.map(l => l.level), [1, 2, 3]));
  it('level 1: quarter and half spins plus a jump; always ends N, E, S or W', () => {
    for (let s = 1; s < 60; s++) {
      const p = generateProgram(1, seeded(s));
      assert.equal(p.moves.length, 3);
      assert.ok(p.moves.some(m => m.kind === 'jump'));
      assert.ok(p.moves.filter(m => m.kind === 'spin').every(m => [2, 4].includes(m.turn)));
      assert.ok(['N', 'E', 'S', 'W'].includes(facingAfter(p.start, p.moves)));
    }
  });
  it('level 2: four moves with eighth spins, so all 8 directions can come up', () => {
    const ends = new Set();
    for (let s = 1; s < 200; s++) {
      const p = generateProgram(2, seeded(s));
      assert.equal(p.moves.length, 4);
      assert.ok(p.moves.some(m => m.kind === 'spin' && m.turn % 2 === 1), 'an eighth spin');
      ends.add(facingAfter(p.start, p.moves));
    }
    assert.equal(ends.size, 8);
  });
  it('level 3: one spin is missing; 4 choices, each ending a different way, exactly one right', () => {
    for (let s = 1; s < 60; s++) {
      const p = generateProgram(3, seeded(s));
      assert.equal(p.moves[p.missing].kind, 'spin');
      assert.equal(p.options.length, 4);
      const ends = p.options.map(o => facingAfter(p.start, p.moves.map((m, i) => (i === p.missing ? o : m))));
      assert.equal(new Set(ends).size, 4, 'different endings');
      assert.equal(ends.filter(e => e === p.target).length, 1);
      assert.equal(ends[p.answer], p.target);
    }
  });
});

describe('a round', () => {
  it('right direction solves it; wrong stays open', () => {
    const r = createProgramRound({ level: 2, random: seeded(5) });
    const right = facingAfter(r.program.start, r.program.moves);
    const wrong = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].find(d => d !== right);
    assert.equal(answerFacing(r, wrong).correct, false);
    assert.equal(r.done, false);
    const res = answerFacing(r, right);
    assert.equal(res.correct, true);
    assert.equal(r.done && r.solved, true);
  });
  it('level 3: pick the missing spin', () => {
    const r = createProgramRound({ level: 3, random: seeded(9) });
    const wrong = [0, 1, 2, 3].find(i => i !== r.program.answer);
    assert.equal(answerMissing(r, wrong).correct, false);
    assert.equal(answerMissing(r, r.program.answer).correct, true);
    assert.equal(r.solved, true);
  });
  it('hint 1 lists each move’s turns; hint 2 drops the whole turns', () => {
    const r = createProgramRound({ level: 2, random: seeded(3) });
    r.program = { start: 'N', moves: example };
    assert.equal(hintFor(r, 1), 'Add up the turns: 3 × ⅜ = 1⅛ turns, 2½ turns, 2 × ¼ = ½ turn.');
    assert.equal(hintFor(r, 2), 'That’s 4⅛ turns in all. The 4 whole turns change nothing, so it’s the same as ⅛ turn clockwise from N.');
  });
  it(`Show me only after ${HINT_COUNT} hints, and a shown program does not count as solved`, () => {
    const r = createProgramRound({ level: 1, random: seeded(4) });
    assert.equal(showAnswer(r), null);
    hintFor(r, 1); hintFor(r, 2);
    assert.ok(showAnswer(r));
    assert.equal(r.done, true);
    assert.equal(r.solved, false);
  });
  it(`a level passes after ${WINS_TO_PASS} programs solved`, () => assert.equal(WINS_TO_PASS, 3));
});
