// Checks for how a Prime Slalom run plays out, with no web page involved.
// Run with: node --test games/prime-slalom/src/*.check.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPrime, PENALTY_SECONDS, RUN_ROWS } from './rules.js';
import {
  LANES, SIDE_OFFSET, HOLD_ROWS, SPEED_STEP, SPEED_MAX, passSide,
  createRun, pickLane, steer, confirmSteer, setPaused, tick, runResult,
} from './game.js';
import { seeded } from './check-helpers.js';

const STEP = 1 / 60; // one animation frame
const answerLane = run => run.rows[run.next].answerLane;
const wrongLane = run => [0, 1, 2].find(l => l !== answerLane(run));
// Play a run. plan[i] is 'right' or 'wrong' for row i (missing = 'right'). Picks each row as soon as it is next.
function play(run, plan = [], { maxSeconds = 400, onFrame } = {}) {
  const events = [];
  let pickedFor = -1;
  for (let t = 0; t < maxSeconds && !run.over; t += STEP) {
    if (run.next < run.rows.length && pickedFor !== run.next) {
      pickedFor = run.next;
      pickLane(run, (plan[run.next] ?? 'right') === 'right' ? answerLane(run) : wrongLane(run));
    }
    events.push(...tick(run, STEP));
    onFrame?.(run);
  }
  return events;
}
const newRun = (level, mode, seed = 3, challenge = 'prime') => createRun({ level, mode, challenge, random: seeded(seed) });

describe('starting a run', () => {
  it('builds a 20-row course on the chosen trail', () => {
    const run = newRun('blue', 'race');
    assert.equal(run.rows.length, RUN_ROWS);
    assert.ok(run.rows.every(r => r.section.key === 'blue'));
    assert.deepEqual([run.next, run.time, run.penalties, run.over, run.speed], [0, 0, 0, false, 1]);
  });
  it('starts the skier beside the middle flag, on the first row’s passing side', () => {
    const run = newRun('green', 'race');
    assert.equal(run.target, 1);
    assert.ok(Math.abs(run.x - (LANES[1] + passSide(0) * SIDE_OFFSET)) < 1e-9);
  });
  it('alternates the passing side every row', () => {
    assert.deepEqual([0, 1, 2, 3].map(passSide), [-1, 1, -1, 1]);
  });
  it('a divisibility run takes its level from the divisor', () => {
    const run = createRun({ challenge: 'div-7', mode: 'race', random: seeded(1) });
    assert.equal(run.level, 'double');
    assert.equal(run.challenge.key, 'div-7');
    assert.ok(run.rows.every(r => r.numbers.filter(n => n % 7 === 0).length === 1));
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
    assert.deepEqual([-1, -1, 1, 1, 1].map(dir => steer(run, dir)), [0, 0, 1, 2, 2]);
  });
});

describe('natural skier motion', () => {
  it('with time to spare, the skier eases sideways instead of darting (top sideways speed ≤ 0.5 slope widths per second, even crossing the whole slope; the old motion reached about 4.5)', () => {
    const run = newRun('green', 'race');
    let maxSpeed = 0, last = run.x;
    play(run, [], { onFrame: r => { maxSpeed = Math.max(maxSpeed, Math.abs(r.x - last) / STEP); last = r.x; } });
    assert.ok(maxSpeed <= 0.5, `top sideways speed ${maxSpeed.toFixed(2)}`);
  });
  it('never jerks: sideways speed changes smoothly from frame to frame', () => {
    const run = newRun('blue', 'race', 5);
    let lastX = run.x, lastV = 0, maxJerk = 0;
    play(run, ['right', 'wrong', 'right', 'right', 'wrong'], { onFrame: r => { const v = (r.x - lastX) / STEP; maxJerk = Math.max(maxJerk, Math.abs(v - lastV)); lastX = r.x; lastV = v; } });
    assert.ok(maxJerk <= 0.05, `largest change in sideways speed between frames: ${maxJerk.toFixed(3)}`);
  });
  it('a pick made with 0.7 s to go still reaches the new flag', () => {
    const run = newRun('green', 'race');
    const row = run.rows[0];
    const lane = row.numbers.findIndex((_, i) => i !== 1); // a flag other than the starting middle one
    while ((row.pos - run.d) * row.section.secPerRow > 0.7) tick(run, STEP);
    pickLane(run, lane);
    while (run.next === 0) tick(run, STEP);
    assert.equal(run.passLog[0].lane, lane);
  });
  it('a pick made 0.1 s before the flag is too late: the skier cannot teleport', () => {
    const run = newRun('green', 'race');
    const row = run.rows[0];
    while ((row.pos - run.d) * row.section.secPerRow > 0.1) tick(run, STEP);
    pickLane(run, 0);
    while (run.next === 0) tick(run, STEP);
    assert.equal(run.passLog[0].lane, 1);
  });
  it('the skier passes beside every flag, alternating sides (weaving around them)', () => {
    const run = newRun('green', 'race');
    play(run);
    const offsets = run.passLog.map(p => p.offset);
    assert.equal(offsets.length, RUN_ROWS);
    assert.ok(offsets.every(o => Math.abs(o) >= 0.04), JSON.stringify(offsets));
    assert.ok(offsets.every((o, i) => i === 0 || Math.sign(o) !== Math.sign(offsets[i - 1])));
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
    const before = [run.d, run.time, run.x];
    for (let i = 0; i < 120; i++) tick(run, STEP);
    assert.deepEqual([run.d, run.time, run.x], before);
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

describe('streak speed (races)', () => {
  it(`every 3 right in a row speeds the slope up by ${SPEED_STEP * 100}%`, () => {
    const run = newRun('green', 'race');
    const speeds = [];
    play(run, [], { onFrame: r => { if (speeds[r.next] === undefined) speeds[r.next] = r.speed; } });
    assert.ok(Math.abs(speeds[3] - 1.1) < 1e-9, `after 3: ${speeds[3]}`);
    assert.ok(Math.abs(speeds[6] - 1.2) < 1e-9, `after 6: ${speeds[6]}`);
    assert.ok(Math.abs(speeds[2] - 1) < 1e-9, `after 2: ${speeds[2]}`);
  });
  it(`never goes above +${Math.round((SPEED_MAX - 1) * 100)}%`, () => {
    const run = newRun('green', 'race');
    play(run);
    assert.ok(Math.abs(run.speed - SPEED_MAX) < 1e-9, `final speed ${run.speed}`);
  });
  it('each miss slows the slope by 10%, but never below the trail’s normal speed', () => {
    const run = newRun('blue', 'race', 9);
    const speeds = [];
    play(run, ['right', 'right', 'right', 'right', 'right', 'right', 'wrong', 'right', 'wrong', 'wrong'], { onFrame: r => { if (speeds[r.next] === undefined) speeds[r.next] = r.speed; } });
    assert.ok(Math.abs(speeds[6] - 1.2) < 1e-9, `after 6 right: ${speeds[6]}`);
    assert.ok(Math.abs(speeds[7] - 1.1) < 1e-9, `after a miss: ${speeds[7]}`);
    assert.ok(Math.abs(speeds[10] - 1) < 1e-9, `after more misses: ${speeds[10]}`);
  });
  it('a miss restarts the count of 3', () => {
    const run = newRun('blue', 'race', 4);
    const speeds = [];
    play(run, ['right', 'right', 'wrong', 'right', 'right'], { onFrame: r => { if (speeds[r.next] === undefined) speeds[r.next] = r.speed; } });
    assert.ok(Math.abs(speeds[5] - 1) < 1e-9, `2 right, miss, 2 right: ${speeds[5]}`);
    assert.ok(Math.abs(speeds[6] - 1.1) < 1e-9, `…then a third right: ${speeds[6]}`);
  });
  it('the faster slope really moves faster', () => {
    const run = newRun('green', 'race');
    run.speed = 1.3;
    for (let i = 0; i < 60; i++) tick(run, STEP);
    assert.ok(Math.abs(run.d - 1.3 / run.rows[0].section.secPerRow) < 1e-6);
  });
  it('announces speed changes', () => {
    const run = newRun('green', 'race');
    const events = play(run, ['right', 'right', 'right', 'wrong']);
    assert.deepEqual(events.filter(e => e.type === 'speed').slice(0, 2).map(e => e.change), ['up', 'down']);
  });
  it('practice keeps one steady speed', () => {
    const run = newRun('green', 'practice');
    play(run);
    assert.equal(run.speed, 1);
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
  });
  it('each wrong flag costs 3 seconds and reports the number, the right answer and the miss streak', () => {
    const run = newRun('blue', 'race');
    const events = play(run, ['wrong', 'right']);
    const first = events.find(e => e.type === 'resolve');
    assert.equal(first.correct, false);
    assert.equal(isPrime(first.number), false);
    assert.ok(isPrime(first.answer));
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
    assert.equal(events.find(e => e.type === 'finish').result.passed, false);
  });
  it('2 wrong flags still passes; 3 (not in a row) does not', () => {
    const two = newRun('blue', 'race'); play(two, ['wrong', 'right', 'wrong']);
    assert.equal(runResult(two).passed, true);
    assert.equal(runResult(two).penalties, 6);
    const three = newRun('blue', 'race'); play(three, ['wrong', 'right', 'wrong', 'right', 'wrong']);
    assert.equal(runResult(three).passed, false);
  });
  it('divisibility: a non-multiple is a wrong flag', () => {
    const run = createRun({ challenge: 'div-4', mode: 'race', random: seeded(2) });
    const events = play(run, ['wrong']);
    const first = events.find(e => e.type === 'resolve');
    assert.equal(first.correct, false);
    assert.notEqual(first.number % 4, 0);
    assert.equal(first.answer % 4, 0);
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
    assert.deepEqual(events.filter(e => e.type === 'section').map(e => e.section.label), ['Easiest', 'More difficult', 'Black diamond']);
    assert.equal(events.find(e => e.type === 'finish').result.passed, false);
  });
});
