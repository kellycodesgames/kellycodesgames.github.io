// Checks for how a Prime Slalom run plays out, with no web page involved.
// Run with: node --test games/prime-slalom/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPrime, PENALTY_SECONDS, RUN_ROWS } from './rules.js';
import { LANES, SIDE_OFFSET, HOLD_ROWS, passSide, createRun, pickLane, steer, confirmSteer, setPaused, tick, runResult } from './game.js';
import { seeded } from './check-helpers.js';

const STEP = 1 / 60; // one animation frame
// Play a run. plan[i] is 'right' or 'wrong' for row i (missing = 'right'). Picks each row as soon as it is next.
function play(run, plan = [], maxSeconds = 400) {
  const events = [];
  let pickedFor = -1;
  for (let t = 0; t < maxSeconds && !run.over; t += STEP) {
    if (run.next < run.rows.length && pickedFor !== run.next) {
      pickedFor = run.next;
      const row = run.rows[run.next];
      const want = plan[run.next] ?? 'right';
      pickLane(run, row.numbers.findIndex(n => isPrime(n) === (want === 'right')));
    }
    events.push(...tick(run, STEP));
  }
  return events;
}
const newRun = (level, mode, seed = 3) => createRun({ level, mode, random: seeded(seed) });

describe('starting a run', () => {
  it('builds a 20-row course on the chosen trail', () => {
    const run = newRun('blue', 'race');
    assert.equal(run.rows.length, RUN_ROWS);
    assert.ok(run.rows.every(r => r.section.key === 'blue'));
    assert.deepEqual([run.next, run.time, run.penalties, run.over], [0, 0, 0, false]);
  });
  it('starts the skier beside the middle flag, on the first row’s passing side', () => {
    const run = newRun('green', 'race');
    assert.equal(run.target, 1);
    assert.ok(Math.abs(run.x - (LANES[1] + passSide(0) * SIDE_OFFSET)) < 1e-9);
  });
  it('alternates the passing side every row', () => {
    assert.deepEqual([0, 1, 2, 3].map(passSide), [-1, 1, -1, 1]);
  });
});

describe('controls', () => {
  it('picking a flag sets the skier’s target lane for the next row', () => {
    const run = newRun('green', 'race');
    assert.equal(pickLane(run, 2), true);
    assert.equal(run.target, 2);
    assert.equal(run.rows[0].pick, 2);
  });
  it('ignores impossible lanes and picks while paused or finished', () => {
    const run = newRun('green', 'race');
    assert.equal(pickLane(run, 3), false);
    assert.equal(pickLane(run, -1), false);
    setPaused(run, true);
    assert.equal(pickLane(run, 0), false);
    setPaused(run, false);
    run.over = true;
    assert.equal(pickLane(run, 0), false);
  });
  it('arrow steering moves one lane at a time and stops at the edges', () => {
    const run = newRun('green', 'race');
    const lanes = [-1, -1, 1, 1, 1].map(dir => steer(run, dir));
    assert.deepEqual(lanes, [0, 0, 1, 2, 2]);
  });
});

describe('the slope moving', () => {
  it('moves at the trail’s speed and runs the clock in a race', () => {
    const run = newRun('green', 'race');
    for (let i = 0; i < 60; i++) tick(run, STEP);
    assert.ok(Math.abs(run.d - 1 / run.rows[0].section.secPerRow) < 1e-6, `moved ${run.d} rows in 1 s`);
    assert.ok(Math.abs(run.time - 1) < 1e-6);
  });
  it('stops everything while paused', () => {
    const run = newRun('green', 'race');
    tick(run, 0.5); setPaused(run, true);
    const before = [run.d, run.time];
    for (let i = 0; i < 120; i++) tick(run, STEP);
    assert.deepEqual([run.d, run.time], before);
  });
  it('practice has no clock and waits before each row until a flag is picked', () => {
    const run = newRun('green', 'practice');
    for (let i = 0; i < 60 * 30; i++) tick(run, STEP);
    assert.equal(run.time, 0);
    assert.equal(run.next, 0);
    assert.ok(Math.abs(run.d - (run.rows[0].pos - HOLD_ROWS)) < 1e-9);
  });
  it('practice: steering alone does not release the wait, confirming does', () => {
    const run = newRun('green', 'practice');
    for (let i = 0; i < 60 * 10; i++) tick(run, STEP);
    steer(run, -1);
    for (let i = 0; i < 60 * 5; i++) tick(run, STEP);
    assert.equal(run.next, 0);
    confirmSteer(run);
    for (let i = 0; i < 60 * 5; i++) tick(run, STEP);
    assert.equal(run.next, 1);
    assert.equal(run.passLog[0].lane, 0);
  });
});

describe('scoring a race', () => {
  it('a clean run finishes and passes the trail', () => {
    const run = newRun('green', 'race');
    const events = play(run);
    const finish = events.find(e => e.type === 'finish');
    assert.ok(finish, 'finish event');
    assert.equal(events.filter(e => e.type === 'resolve').length, RUN_ROWS);
    assert.deepEqual([finish.result.misses, finish.result.penalties, finish.result.passed], [0, 0, true]);
    assert.ok(Math.abs(finish.result.total - finish.result.time) < 1e-9);
  });
  it('the skier passes beside every flag, alternating sides (weaving around them)', () => {
    const run = newRun('green', 'race');
    play(run);
    const offsets = run.passLog.map(p => p.offset);
    assert.equal(offsets.length, RUN_ROWS);
    assert.ok(offsets.every(o => Math.abs(o) >= 0.04), JSON.stringify(offsets));
    assert.ok(offsets.every((o, i) => i === 0 || Math.sign(o) !== Math.sign(offsets[i - 1])));
  });
  it('each wrong flag costs 3 seconds and reports the number, its prime neighbor and a miss streak', () => {
    const run = newRun('blue', 'race');
    const events = play(run, ['wrong', 'right']);
    const first = events.find(e => e.type === 'resolve');
    assert.equal(first.correct, false);
    assert.equal(isPrime(first.number), false);
    assert.ok(isPrime(first.prime));
    assert.equal(first.streak, 1);
    assert.equal(run.penalties, PENALTY_SECONDS);
  });
  it('three wrong flags in a row is a wipeout: the run ends with no finish', () => {
    const run = newRun('blue', 'race');
    const events = play(run, ['wrong', 'wrong', 'wrong']);
    assert.ok(events.some(e => e.type === 'crash'));
    assert.ok(!events.some(e => e.type === 'finish'));
    assert.deepEqual([run.over, run.crashed, run.next, run.penalties], [true, true, 2, 9]);
    assert.equal(runResult(run).passed, false);
  });
  it('a right flag resets the streak: 2 wrong, 1 right, 2 wrong does not crash', () => {
    const run = newRun('blue', 'race');
    const events = play(run, ['wrong', 'wrong', 'right', 'wrong', 'wrong']);
    assert.ok(!events.some(e => e.type === 'crash'));
    const finish = events.find(e => e.type === 'finish');
    assert.equal(finish.result.misses, 4);
    assert.equal(finish.result.passed, false);
  });
  it('2 wrong flags still passes; 3 (not in a row) does not', () => {
    const two = newRun('blue', 'race'); play(two, ['wrong', 'right', 'wrong']);
    assert.equal(runResult(two).passed, true);
    assert.equal(runResult(two).penalties, 6);
    const three = newRun('blue', 'race'); play(three, ['wrong', 'right', 'wrong', 'right', 'wrong']);
    assert.equal(runResult(three).passed, false);
  });
  it('lists the missed numbers for review', () => {
    const run = newRun('green', 'race'); play(run, ['wrong']);
    assert.equal(run.misses.length, 1);
    assert.equal(isPrime(run.misses[0]), false);
  });
});

describe('practice and Full mountain', () => {
  it('practice: wrong flags cost no time and never crash or pass', () => {
    const run = newRun('blue', 'practice');
    const events = play(run, ['wrong', 'wrong', 'wrong', 'wrong']);
    assert.ok(!events.some(e => e.type === 'crash'));
    const finish = events.find(e => e.type === 'finish');
    assert.deepEqual([run.penalties, finish.result.misses, finish.result.passed], [0, 4, false]);
  });
  it('Full mountain announces each trail as it begins and never counts as passing a trail', () => {
    const run = newRun('full', 'race');
    const events = play(run);
    assert.deepEqual(events.filter(e => e.type === 'section').map(e => e.section.key), ['green', 'blue', 'black']);
    assert.equal(events.find(e => e.type === 'finish').result.passed, false);
  });
});
