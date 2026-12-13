// How a Prime Slalom run plays out over time: the slope moving, steering, scoring each row,
// penalties, streak speed, wipeouts and finishing. No page code here (see game.check.js); main.js draws it.
//
// Distances are measured in rows: row i sits at position i + LEAD_ROWS, and the skier is at
// position run.d. Sideways positions are fractions of the slope's width (0 = left edge, 1 = right).
import { makeCourse, getChallenge, levelFor, passedTrail, PENALTY_SECONDS, CRASH_AFTER } from './rules.js';

export const LANES = [0.2, 0.5, 0.8];
export const SIDE_OFFSET = 0.075; // how far beside a flag the skier passes
export const LEAD_ROWS = 1.6;     // distance to the first row at the start
export const HOLD_ROWS = 0.7;     // practice: where a row waits until a flag is picked
export const FINISH_ROWS = 0.8;   // run-out after the last row
export const SPEED_STEP = 0.1;    // +10% for every 3 right in a row, −10% for a miss (races only)
export const SPEED_MAX = 1.5;     // never more than 50% above the trail's normal speed
export const STREAK_FOR_SPEED = 3;
const REACH = 0.04;               // a row is scored when it is this close to the skier
const ARRIVE_EARLY = 0.12;        // the skier aims to be in place this many rows before the flag
const MIN_TURN = 0.45, MAX_TURN = 2.4; // seconds a carve may take

/** The skier passes row i's flags on the left (-1) or right (+1), alternating like a real slalom. */
export const passSide = i => (i % 2 ? 1 : -1);

export function createRun({ level = 'green', mode = 'race', challenge = 'prime', random = Math.random } = {}) {
  const ch = getChallenge(challenge);
  const runLevel = levelFor(ch.key, level);
  const rows = makeCourse(runLevel, random, ch.key).map((row, i) => ({ ...row, pos: i + LEAD_ROWS, pick: null, result: null }));
  const x = LANES[1] + passSide(0) * SIDE_OFFSET;
  return {
    level: runLevel, mode, challenge: ch, rows,
    d: 0, x, vx: 0, carve: null, target: 1, next: 0,
    time: 0, penalties: 0, streak: 0, rightStreak: 0, speed: 1, misses: [], passLog: [],
    paused: false, over: false, crashed: false, finished: false, section: null, finishAt: null,
  };
}

const canAct = run => !run.over && !run.paused && run.next < run.rows.length;

/** Pick a flag (0, 1 or 2) in the next row. */
export function pickLane(run, lane) {
  if (!canAct(run) || !Number.isInteger(lane) || lane < 0 || lane >= LANES.length) return false;
  run.target = lane;
  run.rows[run.next].pick = lane;
  return true;
}

/** Arrow steering: move one lane left (-1) or right (+1). In practice this does not confirm a pick. */
export function steer(run, dir) {
  if (canAct(run)) run.target = Math.max(0, Math.min(LANES.length - 1, run.target + Math.sign(dir)));
  return run.target;
}

/** Practice: ski around the flag the skier is steering toward (Enter or ↓). */
export const confirmSteer = run => pickLane(run, run.target);

export function setPaused(run, paused) {
  if (!run.over) run.paused = paused;
}

const upcomingRow = run => run.rows[Math.min(run.next, run.rows.length - 1)];

/** The point the skier is carving toward: beside the target flag, on this row's passing side. */
export function aimX(run) {
  return LANES[run.target] + passSide(Math.min(run.next, run.rows.length - 1)) * SIDE_OFFSET;
}

// ---------- Carving ----------
// A carve is a smooth curve from where the skier is (keeping its current sideways speed) to the
// aim point, timed to arrive just before the flag. It eases in and out, so there is no sudden dart.
function planCarve(run) {
  const row = upcomingRow(run);
  const rowsPerSecond = run.speed / row.section.secPerRow;
  const secondsToFlag = Math.max(0, row.pos - ARRIVE_EARLY - run.d) / rowsPerSecond;
  run.carve = { x0: run.x, v0: run.vx, x1: aimX(run), T: Math.min(MAX_TURN, Math.max(MIN_TURN, secondsToFlag)), t: 0 };
}

function moveSkier(run, dt) {
  if (!run.carve || run.carve.x1 !== aimX(run)) planCarve(run);
  const c = run.carve;
  c.t = Math.min(c.T, c.t + dt);
  const s = c.t / c.T, s2 = s * s, s3 = s2 * s;
  // Cubic Hermite curve: starts at x0 moving at v0, ends at x1 standing still (sideways).
  run.x = (2 * s3 - 3 * s2 + 1) * c.x0 + (s3 - 2 * s2 + s) * c.T * c.v0 + (-2 * s3 + 3 * s2) * c.x1;
  run.vx = s >= 1 ? 0 : ((6 * s2 - 6 * s) * c.x0 + (3 * s2 - 4 * s + 1) * c.T * c.v0 + (-6 * s2 + 6 * s) * c.x1) / c.T;
}

// ---------- Scoring ----------
function changeSpeed(run, change, events) {
  const before = run.speed;
  const raw = change === 'up' ? run.speed + SPEED_STEP : run.speed - SPEED_STEP;
  run.speed = Math.round(Math.min(SPEED_MAX, Math.max(1, raw)) * 100) / 100;
  if (run.speed !== before) events.push({ type: 'speed', change, speed: run.speed });
}

function scoreRow(run, events) {
  const index = run.next, row = run.rows[index], side = passSide(index);
  // Score by where the skier actually is, so a late change of mind can still miss.
  const lane = LANES.reduce((best, laneX, k) => (Math.abs(laneX + side * SIDE_OFFSET - run.x) < Math.abs(LANES[best] + side * SIDE_OFFSET - run.x) ? k : best), 0);
  const number = row.numbers[lane], correct = run.challenge.isAnswer(number);
  run.passLog.push({ lane, offset: run.x - LANES[lane] });
  run.streak = correct ? 0 : run.streak + 1;
  const penalty = !correct && run.mode === 'race' ? PENALTY_SECONDS : 0;
  run.penalties += penalty;
  if (!correct) run.misses.push(number);
  row.result = { lane, number, correct };
  events.push({ type: 'resolve', rowIndex: index, lane, number, correct, answer: row.numbers[row.answerLane], streak: run.streak, penalty });
  if (run.mode === 'race') {
    if (correct) { run.rightStreak++; if (run.rightStreak % STREAK_FOR_SPEED === 0) changeSpeed(run, 'up', events); }
    else { run.rightStreak = 0; changeSpeed(run, 'down', events); }
  }
  if (!correct && run.mode === 'race' && run.streak >= CRASH_AFTER) {
    run.over = true; run.crashed = true;
    events.push({ type: 'crash' });
    return;
  }
  run.next++;
  if (run.next >= run.rows.length) run.finishAt = run.d + FINISH_ROWS;
}

/** Advance the run by dt seconds. Returns what happened: section, resolve, speed, crash and finish events. */
export function tick(run, dt) {
  const events = [];
  if (run.over || run.paused) return events;
  const upcoming = upcomingRow(run);
  if (run.section !== upcoming.section) {
    run.section = upcoming.section;
    events.push({ type: 'section', section: upcoming.section });
  }
  let move = (dt * run.speed) / upcoming.section.secPerRow;
  if (run.mode === 'practice' && run.next < run.rows.length && upcoming.pick === null) {
    move = Math.max(0, Math.min(move, upcoming.pos - HOLD_ROWS - run.d)); // wait for a pick
  }
  run.d += move;
  if (run.mode === 'race') run.time += dt;
  moveSkier(run, dt);
  if (run.next < run.rows.length) {
    if (upcoming.pos - run.d <= REACH) scoreRow(run, events);
  } else if (run.d >= run.finishAt) {
    run.over = true; run.finished = true;
    events.push({ type: 'finish', result: runResult(run) });
  }
  return events;
}

export function runResult(run) {
  const misses = run.misses.length;
  return {
    level: run.level, mode: run.mode, challenge: run.challenge.key, crashed: run.crashed, finished: run.finished,
    misses, time: run.time, penalties: run.penalties, total: run.time + run.penalties,
    passed: run.finished && passedTrail({ level: run.level, mode: run.mode, crashed: run.crashed, misses }),
  };
}
