// Checks for Integer Shredder's math rules. Run with: node --test games/integer-shredder/src/*.check.js
// Named *.check.js (not *.test.js) so the repository's Vitest run does not pick it up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PIPE_MAX, ROUNDS, formatInt, formatMove, moveValue, landing, isOverLip, moveStage, makeMoveRound, explainMove,
  GRID_X, GRID_Y, LIP_X, zone, gridStage, formatPoint, makeNameRound, makeRunRound, plotMistake, runMistake,
  trickFor,
} from './rules.js';
import { seeded } from './check-helpers.js';

const many = (fn, n = 400) => { const rng = seeded(7); return Array.from({ length: n }, (_, i) => fn(rng, i)); };

describe('number formatting', () => {
  it('uses a real minus sign and a plus sign on positives', () => {
    assert.equal(formatInt(-6), '−6');
    assert.equal(formatInt(4), '+4');
    assert.equal(formatInt(0), '0');
    assert.equal(formatPoint({ x: -3, y: 5 }), '(−3, 5)');
    assert.equal(formatPoint({ x: 4, y: -1 }), '(4, −1)');
  });
  it('writes moves plainly or in the tricky double-sign form', () => {
    assert.equal(formatMove(10), '+10');
    assert.equal(formatMove(-4), '−4');
    assert.equal(formatMove(6, true), '−(−6)');
    assert.equal(formatMove(-3, true), '+(−3)');
  });
  it('reads every move label back to its value', () => {
    for (const v of [-13, -6, -1, 1, 4, 10, 17]) {
      assert.equal(moveValue(formatMove(v)), v);
      assert.equal(moveValue(formatMove(v, true)), v);
    }
  });
});

describe('the pipe as a number line', () => {
  it('runs from −10 on the left lip to +10 on the right lip', () => {
    assert.equal(PIPE_MAX, 10);
    assert.equal(landing(-6, 10), 4);
    assert.equal(landing(3, -7), -4);
    assert.equal(isOverLip(10), false);
    assert.equal(isOverLip(-11), true);
    assert.equal(isOverLip(12), true);
  });
  it('explains a move as a number sentence', () => {
    assert.equal(explainMove(-6, 10), '−6 + 10 = 4');
    assert.equal(explainMove(2, -5), '2 − 5 = −3');
    assert.equal(explainMove(-2, 6, true), '−2 − (−6) = −2 + 6 = 4');
    assert.equal(explainMove(5, -3, true), '5 + (−3) = 5 − 3 = 2');
  });
  it('gets harder through the run: small numbers, then the full pipe, then double signs', () => {
    assert.equal(ROUNDS, 10);
    assert.deepEqual([0, 1, 2].map(moveStage), [0, 0, 0]);
    assert.deepEqual([3, 4, 5, 6].map(moveStage), [1, 1, 1, 1]);
    assert.deepEqual([7, 8, 9].map(moveStage), [2, 2, 2]);
  });
});

describe('number-line tricks', () => {
  const rounds = many((rng, i) => ({ stage: i % 3, round: makeMoveRound(rng, i % 3) }));
  it('always has three different choices and exactly one lands on the target', () => {
    for (const { round } of rounds) {
      assert.equal(round.choices.length, 3);
      assert.equal(new Set(round.choices.map(c => c.value)).size, 3);
      assert.equal(new Set(round.choices.map(c => c.label)).size, 3);
      const hits = round.choices.filter(c => landing(round.start, c.value) === round.target);
      assert.equal(hits.length, 1);
      assert.equal(round.choices[round.answer], hits[0]);
      assert.notEqual(round.start, round.target);
      assert.ok(round.choices.every(c => c.value !== 0));
      assert.equal(moveValue(round.choices[round.answer].label), round.target - round.start);
    }
  });
  it('keeps start and target inside the pipe, within ±5 at first', () => {
    for (const { stage, round } of rounds) {
      const lim = stage === 0 ? 5 : PIPE_MAX;
      assert.ok(Math.abs(round.start) <= lim && Math.abs(round.target) <= lim, JSON.stringify(round));
    }
  });
  it('uses double-sign labels only at the last stage, and always there', () => {
    for (const { stage, round } of rounds) {
      const tricky = round.choices.every(c => /\(/.test(c.label));
      const plain = round.choices.every(c => !/\(/.test(c.label));
      assert.ok(stage === 2 ? tricky : plain, JSON.stringify(round));
    }
  });
  it('builds a wrong choice from going the wrong way', () => {
    for (const { round } of rounds) {
      const right = round.choices[round.answer].value;
      assert.ok(round.choices.some(c => c.value === -right), JSON.stringify(round));
    }
  });
  it('puts the right answer in every position over many rounds', () => {
    assert.deepEqual(new Set(rounds.map(r => r.round.answer)), new Set([0, 1, 2]));
  });
  it('sometimes starts on a wall (beyond ±4) once the full pipe opens', () => {
    assert.ok(rounds.some(r => r.stage > 0 && Math.abs(r.round.start) > 4));
  });
});

describe('the pipe as a coordinate grid', () => {
  it('runs −12 to 12 across (past the lips is air) and −8 to 8 along the pipe', () => {
    assert.equal(GRID_X, 12);
    assert.equal(GRID_Y, 8);
    assert.equal(LIP_X, 8);
  });
  it('sorts points into floor, wall and air by how far across they are', () => {
    assert.deepEqual([0, 3, -3].map(x => zone({ x, y: 0 })), ['floor', 'floor', 'floor']);
    assert.deepEqual([4, -6, 8].map(x => zone({ x, y: 2 })), ['wall', 'wall', 'wall']);
    assert.deepEqual([9, -12].map(x => zone({ x, y: -5 })), ['air', 'air']);
  });
  it('starts with positive numbers, then ±5, then the full grid', () => {
    assert.deepEqual([0, 1, 2].map(gridStage), [0, 0, 0]);
    assert.deepEqual([3, 4, 5, 6].map(gridStage), [1, 1, 1, 1]);
    assert.deepEqual([7, 8, 9].map(gridStage), [2, 2, 2]);
  });
});

const inStage = (p, stage) => stage === 0 ? p.x >= 1 && p.x <= 5 && p.y >= 1 && p.y <= 5
  : stage === 1 ? Math.abs(p.x) <= 5 && Math.abs(p.y) <= 5
  : Math.abs(p.x) <= GRID_X && Math.abs(p.y) <= GRID_Y;
const onGrid = p => Number.isInteger(p.x) && Number.isInteger(p.y) && Math.abs(p.x) <= GRID_X && Math.abs(p.y) <= GRID_Y;

describe('name the point', () => {
  const rounds = many((rng, i) => ({ stage: i % 3, round: makeNameRound(rng, i % 3) }));
  it('has four different choices, one of them right', () => {
    for (const { round } of rounds) {
      assert.equal(round.choices.length, 4);
      assert.equal(new Set(round.choices.map(formatPoint)).size, 4);
      assert.deepEqual(round.choices[round.answer], round.point);
    }
  });
  it('keeps points in range for the stage and off the axes', () => {
    for (const { stage, round } of rounds) {
      assert.ok(inStage(round.point, stage), JSON.stringify(round));
      assert.ok(round.point.x !== 0 && round.point.y !== 0 && Math.abs(round.point.x) !== Math.abs(round.point.y));
    }
  });
  it('keeps every choice on the grid', () => {
    for (const { round } of rounds) assert.ok(round.choices.every(onGrid), JSON.stringify(round));
  });
  it('offers the swapped point as a wrong choice whenever it fits on the grid', () => {
    for (const { round } of rounds) {
      const { x, y } = round.point;
      if (Math.abs(x) > GRID_Y) continue;
      assert.ok(round.choices.some(c => c.x === y && c.y === x));
    }
  });
  it('asks about points in the air at the last stage', () => {
    assert.ok(rounds.some(r => r.stage === 2 && zone(r.round.point) === 'air'));
    assert.ok(rounds.every(r => r.stage === 2 || zone(r.round.point) !== 'air'));
  });
  it('offers sign slips once negatives are in play', () => {
    for (const { stage, round } of rounds) {
      if (stage === 0) continue;
      const { x, y } = round.point;
      assert.ok(round.choices.some(c => (c.x === -x && c.y === y) || (c.x === x && c.y === -y) || (c.x === -x && c.y === -y)));
    }
  });
  it('reaches every quadrant at the later stages', () => {
    const quads = new Set(rounds.filter(r => r.stage > 0).map(r => `${Math.sign(r.round.point.x)}${Math.sign(r.round.point.y)}`));
    assert.equal(quads.size, 4);
  });
});

describe('plot your run', () => {
  const rounds = many((rng, i) => ({ stage: i % 3, round: makeRunRound(rng, i % 3) }));
  const kinds = r => r.points.map(p => p.kind).join(' ');
  it('builds carve → take off → trick → land, and two tricks at the last stage', () => {
    for (const { stage, round } of rounds) {
      assert.equal(kinds(round), stage < 2 ? 'carve takeoff trick land' : 'takeoff trick land carve takeoff trick land');
    }
  });
  it('keeps moving downhill: every point is lower down the pipe than the one before', () => {
    for (const { round } of rounds) {
      for (let i = 1; i < round.points.length; i++) assert.ok(round.points[i].y < round.points[i - 1].y, JSON.stringify(round));
      assert.ok(round.points.every(onGrid));
    }
  });
  it('carves on the floor, takes off and lands up on a wall, and does tricks in the air', () => {
    for (const { round } of rounds) {
      for (const p of round.points) {
        const want = { carve: 'floor', takeoff: 'wall', land: 'wall', trick: 'air' }[p.kind];
        assert.equal(zone(p), want, JSON.stringify(p));
        if (p.kind === 'takeoff' || p.kind === 'land') assert.ok(Math.abs(p.x) >= 5, JSON.stringify(p));
      }
    }
  });
  it('takes off, flies and lands on the same side of the pipe', () => {
    for (const { round } of rounds) {
      const pts = round.points;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i].kind !== 'trick') continue;
        assert.equal(Math.sign(pts[i - 1].x), Math.sign(pts[i].x));
        assert.equal(Math.sign(pts[i + 1].x), Math.sign(pts[i].x));
      }
    }
  });
  it('stays on the positive side at first, uses both sides later, and crosses over for the second trick', () => {
    for (const { stage, round } of rounds) {
      if (stage === 0) assert.ok(round.points.every(p => p.x > 0 && p.y > 0), JSON.stringify(round));
      if (stage === 2) {
        const tricks = round.points.filter(p => p.kind === 'trick');
        assert.notEqual(Math.sign(tricks[0].x), Math.sign(tricks[1].x));
      }
    }
    assert.equal(new Set(rounds.filter(r => r.stage === 1).map(r => Math.sign(r.round.points[2].x))).size, 2);
    assert.ok(rounds.some(r => r.stage === 1 && r.round.points.some(p => p.y < 0)));
  });
  it('names the slip when a point goes in the wrong place', () => {
    const t = { x: 4, y: -2 };
    assert.equal(plotMistake(t, { x: 4, y: -2 }), null);
    assert.equal(plotMistake(t, { x: -2, y: 4 }), 'swap');
    assert.equal(plotMistake(t, { x: -4, y: -2 }), 'x-sign');
    assert.equal(plotMistake(t, { x: 4, y: 2 }), 'y-sign');
    assert.equal(plotMistake(t, { x: -4, y: 2 }), 'both-signs');
    assert.equal(plotMistake(t, { x: 3, y: 5 }), 'other');
  });
  it('says so when a trick is put on the wall, or a carve or landing in the air', () => {
    assert.equal(runMistake({ x: 10, y: 3, kind: 'trick' }, { x: 7, y: 3 }), 'not-air');
    assert.equal(runMistake({ x: 6, y: 1, kind: 'land' }, { x: 11, y: 1 }), 'in-air');
    assert.equal(runMistake({ x: 10, y: 3, kind: 'trick' }, { x: -10, y: 3 }), 'x-sign');
    assert.equal(runMistake({ x: 10, y: 3, kind: 'trick' }, { x: 10, y: 3 }), null);
    assert.equal(runMistake({ x: 10, y: 3, kind: 'trick' }, { x: 11, y: 3 }), 'other');
  });
});

describe('tricks as rewards', () => {
  it('starts with a straight air, then a grab, then spins that grow with the streak', () => {
    assert.equal(trickFor(1).name, 'Straight air');
    assert.equal(trickFor(1).spin, 0);
    assert.equal(trickFor(2).grab, true);
    assert.equal(trickFor(3).spin, 180);
    assert.equal(trickFor(4).spin, 360);
  });
  it('never gets smaller as the streak grows, and tops out', () => {
    for (let n = 2; n <= 20; n++) assert.ok(trickFor(n).spin >= trickFor(n - 1).spin);
    assert.deepEqual(trickFor(20), trickFor(50));
    assert.ok(trickFor(20).spin >= 720);
  });
  it('gives every trick a name, and a streak of 0 gets no trick', () => {
    for (let n = 1; n <= 10; n++) assert.ok(trickFor(n).name.length > 3);
    assert.equal(trickFor(0), null);
  });
});
