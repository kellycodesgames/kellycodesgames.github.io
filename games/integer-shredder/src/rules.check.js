// Checks for Integer Shredder's math rules. Run with: node --test games/integer-shredder/src/*.check.js
// Named *.check.js (not *.test.js) so the repository's Vitest run does not pick it up.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PIPE_MAX, ROUNDS, formatInt, formatMove, moveValue, landing, isOverLip, moveStage, makeMoveRound, explainMove,
  GRID_X, GRID_Y, LIP_X, zone, gridStage, formatPoint, makeNameRound, makeChoices, plotMistake, pointTip,
  trickFor, cheerFor, CHEERS, RACE_SPOTS, makeRace, answerMode, readInt, SPEEDS, nextSpeed, rideSeconds,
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
  it('runs −10 to 10 across (lips at ±6, air past them) and −20 to 20 along the pipe', () => {
    assert.equal(GRID_X, 10);
    assert.equal(LIP_X, 6);
    assert.equal(GRID_Y, 20);
  });
  it('sorts points into floor, wall and air by how far across they are', () => {
    assert.deepEqual([0, 2, -2].map(x => zone({ x, y: 0 })), ['floor', 'floor', 'floor']);
    assert.deepEqual([3, -5, 6].map(x => zone({ x, y: 2 })), ['wall', 'wall', 'wall']);
    assert.deepEqual([7, -10].map(x => zone({ x, y: -5 })), ['air', 'air']);
  });
  it('starts with positive numbers, then wider, then the full grid', () => {
    assert.deepEqual([0, 1, 2].map(gridStage), [0, 0, 0]);
    assert.deepEqual([3, 4, 5, 6].map(gridStage), [1, 1, 1, 1]);
    assert.deepEqual([7, 8, 9].map(gridStage), [2, 2, 2]);
  });
});

const inStage = (p, stage) => stage === 0 ? p.x >= 1 && p.x <= 5 && p.y >= 1 && p.y <= 5
  : stage === 1 ? Math.abs(p.x) <= LIP_X && Math.abs(p.y) <= 10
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
  it('offers the swapped point whenever it fits on the grid', () => {
    for (const { round } of rounds) {
      const { x, y } = round.point;
      if (Math.abs(y) > GRID_X) continue;
      assert.ok(round.choices.some(c => c.x === y && c.y === x), JSON.stringify(round));
    }
  });
  it('offers sign slips once negatives are in play', () => {
    for (const { stage, round } of rounds) {
      if (stage === 0) continue;
      const { x, y } = round.point;
      assert.ok(round.choices.some(c => (c.x === -x && c.y === y) || (c.x === x && c.y === -y) || (c.x === -x && c.y === -y)));
    }
  });
  it('reaches every quadrant later on, and asks about the air only at the last stage', () => {
    const quads = new Set(rounds.filter(r => r.stage > 0).map(r => `${Math.sign(r.round.point.x)}${Math.sign(r.round.point.y)}`));
    assert.equal(quads.size, 4);
    assert.ok(rounds.some(r => r.stage === 2 && zone(r.round.point) === 'air'));
    assert.ok(rounds.every(r => r.stage === 2 || zone(r.round.point) !== 'air'));
  });
});

describe('choices for any point', () => {
  it('works for points on an axis or the drop-in at the top of the pipe', () => {
    const rng = seeded(3);
    for (const point of [{ x: -6, y: 20 }, { x: 0, y: -20 }, { x: 4, y: 0 }, { x: 9, y: 9 }, { x: -3, y: 3 }]) {
      const { choices, answer } = makeChoices(rng, point);
      assert.equal(choices.length, 4, JSON.stringify(point));
      assert.equal(new Set(choices.map(formatPoint)).size, 4);
      assert.deepEqual(choices[answer], point);
      assert.ok(choices.every(onGrid), JSON.stringify(choices));
    }
  });
});

describe('the race', () => {
  const races = many(rng => makeRace(rng), 200);
  it(`has ${12} spots: drop in at the top, then down the pipe to the finish at the bottom`, () => {
    assert.equal(RACE_SPOTS, 12);
    for (const { spots } of races) {
      assert.equal(spots.length, RACE_SPOTS);
      assert.equal(spots[0].kind, 'dropin');
      assert.equal(spots[0].y, GRID_Y);
      assert.equal(Math.abs(spots[0].x), LIP_X);
      assert.equal(spots.at(-1).kind, 'finish');
      assert.equal(spots.at(-1).y, -GRID_Y);
      assert.ok(spots.every(onGrid));
    }
  });
  it('only ever goes downhill: y goes down at every spot', () => {
    for (const { spots } of races) for (let i = 1; i < spots.length; i++) assert.ok(spots[i].y < spots[i - 1].y, JSON.stringify(spots));
  });
  it('carves on the snow and does tricks only in the air', () => {
    for (const { spots } of races) {
      for (const s of spots.slice(1, -1)) {
        if (s.kind === 'trick') assert.equal(zone(s), 'air', JSON.stringify(s));
        else { assert.equal(s.kind, 'carve'); assert.notEqual(zone(s), 'air', JSON.stringify(s)); }
      }
      assert.ok(spots.filter(s => s.kind === 'trick').length >= 3);
    }
  });
  it('rides wall to wall: the first trick is off the far wall, and tricks switch sides', () => {
    for (const { spots } of races) {
      const tricks = spots.filter(s => s.kind === 'trick');
      assert.equal(Math.sign(tricks[0].x), -Math.sign(spots[0].x), JSON.stringify(spots));
      for (let i = 1; i < tricks.length; i++) assert.equal(Math.sign(tricks[i].x), -Math.sign(tricks[i - 1].x));
    }
  });
  it('drops in from either side over many races', () => {
    assert.equal(new Set(races.map(r => Math.sign(r.spots[0].x))).size, 2);
  });
  it('uses choices for the first half and typing for the second half', () => {
    assert.deepEqual(Array.from({ length: RACE_SPOTS }, (_, i) => answerMode(i)),
      [...Array(6).fill('choice'), ...Array(6).fill('type')]);
  });
});

describe('typed answers', () => {
  it('reads whole numbers typed with a plus, a minus or a real minus sign', () => {
    assert.equal(readInt('7'), 7);
    assert.equal(readInt(' -3 '), -3);
    assert.equal(readInt('−12'), -12);
    assert.equal(readInt('+4'), 4);
    assert.equal(readInt('0'), 0);
  });
  it('refuses anything that is not a whole number', () => {
    for (const bad of ['', ' ', '-', '3.5', 'x', '1 2', '--2']) assert.equal(readInt(bad), null, bad);
  });
});

describe('speed', () => {
  it('has five speeds from cruising to shredding', () => {
    assert.equal(SPEEDS.length, 5);
    assert.equal(SPEEDS[0], 'Cruising');
    assert.equal(SPEEDS[4], 'Shredding');
  });
  it('speeds up for quick right answers, holds for steady ones, slows for slow or wrong ones', () => {
    assert.equal(nextSpeed(2, 3, true), 3);
    assert.equal(nextSpeed(2, 8, true), 2);
    assert.equal(nextSpeed(2, 15, true), 1);
    assert.equal(nextSpeed(4, 2, false), 2);
  });
  it('stays between the slowest and fastest speeds', () => {
    assert.equal(nextSpeed(5, 1, true), 5);
    assert.equal(nextSpeed(1, 30, true), 1);
    assert.equal(nextSpeed(1, 1, false), 1);
  });
  it('rides between spots faster at higher speeds', () => {
    for (let s = 2; s <= 5; s++) assert.ok(rideSeconds(s) < rideSeconds(s - 1));
    assert.ok(rideSeconds(5) > 0.5);
  });
});

describe('tips for a wrong point', () => {
  it('names the slip', () => {
    const t = { x: 4, y: -2 };
    assert.equal(plotMistake(t, { x: 4, y: -2 }), null);
    assert.equal(plotMistake(t, { x: -2, y: 4 }), 'swap');
    assert.equal(plotMistake(t, { x: -4, y: -2 }), 'x-sign');
    assert.equal(plotMistake(t, { x: 4, y: 2 }), 'y-sign');
    assert.equal(plotMistake(t, { x: -4, y: 2 }), 'both-signs');
    assert.equal(plotMistake(t, { x: 3, y: 5 }), 'other');
  });
  it('explains in words, with up the screen as plus y', () => {
    assert.match(pointTip({ x: 4, y: 2 }, { x: 4, y: -2 }), /y/);
    assert.match(pointTip({ x: 4, y: 2 }, { x: 4, y: -2 }), /up/i);
    assert.match(pointTip({ x: 4, y: 2 }, { x: 2, y: 4 }), /swapped/);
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

describe('cheers', () => {
  it('cheers a right answer and groans at a wrong one', () => {
    const rng = seeded(5);
    for (let i = 0; i < 50; i++) {
      assert.ok(CHEERS.right.includes(cheerFor(rng, true)));
      assert.ok(CHEERS.wrong.includes(cheerFor(rng, false)));
    }
    assert.ok(CHEERS.right.includes('Gnarly!') && CHEERS.right.includes('Stoked!'));
    assert.ok(CHEERS.wrong.includes('Biffed!'));
  });
  it('never says the same thing twice in a row', () => {
    const rng = seeded(9);
    let last = null;
    for (let i = 0; i < 200; i++) {
      const right = i % 3 !== 0, said = cheerFor(rng, right, last);
      assert.notEqual(said, last);
      last = said;
    }
  });
  it('uses every phrase over time', () => {
    const rng = seeded(2), heard = new Set();
    let last = null;
    for (let i = 0; i < 300; i++) heard.add(last = cheerFor(rng, i % 2 === 0, last));
    assert.equal(heard.size, CHEERS.right.length + CHEERS.wrong.length);
  });
});
