// How a Prime Slalom run plays out over time: the slope moving, steering, scoring each row,
// penalties, wipeouts and finishing. No page code here (see game.check.js); main.js draws it.
//
// Distances are measured in rows: row i sits at position i + LEAD_ROWS, and the skier is at
// position run.d. Sideways positions are fractions of the slope's width (0 = left edge, 1 = right).
import { makeCourse, isPrime, passedTrail, PENALTY_SECONDS, CRASH_AFTER } from './rules.js';

export const LANES = [0.2, 0.5, 0.8];
export const SIDE_OFFSET = 0.075; // how far beside a flag the skier passes
export const LEAD_ROWS = 1.6;     // distance to the first row at the start
export const HOLD_ROWS = 0.7;     // practice: where a row waits until a flag is picked
export const FINISH_ROWS = 0.8;   // run-out after the last row
const REACH = 0.04;               // a row is scored when it is this close to the skier
const TURN_RATE = 6;              // how quickly the skier carves toward the aim point

/** The skier passes row i's flags on the left (-1) or right (+1), alternating like a real slalom. */
export const passSide = i => (i % 2 ? 1 : -1);

export function createRun({ level = 'green', mode = 'race', random = Math.random } = {}) {
  const rows = makeCourse(level, random).map((row, i) => ({ ...row, pos: i + LEAD_ROWS, pick: null, result: null }));
  return {
    level, mode, rows,
    d: 0, x: LANES[1] + passSide(0) * SIDE_OFFSET, target: 1, next: 0,
    time: 0, penalties: 0, streak: 0, misses: [], passLog: [],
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

/** The point the skier is carving toward: beside the target flag, on this row's passing side. */
export function aimX(run) {
  return LANES[run.target] + passSide(Math.min(run.next, run.rows.length - 1)) * SIDE_OFFSET;
}

function scoreRow(run, events) {
  const index = run.next, row = run.rows[index], side = passSide(index);
  // Score by where the skier actually is, so a late change of mind can still miss.
  const lane = LANES.reduce((best, laneX, k) => (Math.abs(laneX + side * SIDE_OFFSET - run.x) < Math.abs(LANES[best] + side * SIDE_OFFSET - run.x) ? k : best), 0);
  const number = row.numbers[lane], correct = isPrime(number);
  run.passLog.push({ lane, offset: run.x - LANES[lane] });
  run.streak = correct ? 0 : run.streak + 1;
  const penalty = !correct && run.mode === 'race' ? PENALTY_SECONDS : 0;
  run.penalties += penalty;
  if (!correct) run.misses.push(number);
  row.result = { lane, number, correct };
  events.push({ type: 'resolve', rowIndex: index, lane, number, correct, prime: row.numbers[row.primeLane], streak: run.streak, penalty });
  if (!correct && run.mode === 'race' && run.streak >= CRASH_AFTER) {
    run.over = true; run.crashed = true;
    events.push({ type: 'crash' });
    return;
  }
  run.next++;
  if (run.next >= run.rows.length) run.finishAt = run.d + FINISH_ROWS;
}

/** Advance the run by dt seconds. Returns what happened: section, resolve, crash and finish events. */
export function tick(run, dt) {
  const events = [];
  if (run.over || run.paused) return events;
  const upcoming = run.rows[Math.min(run.next, run.rows.length - 1)];
  if (run.section !== upcoming.section) {
    run.section = upcoming.section;
    events.push({ type: 'section', section: upcoming.section });
  }
  let move = dt / upcoming.section.secPerRow;
  if (run.mode === 'practice' && run.next < run.rows.length && upcoming.pick === null) {
    move = Math.max(0, Math.min(move, upcoming.pos - HOLD_ROWS - run.d)); // wait for a pick
  }
  run.d += move;
  if (run.mode === 'race') run.time += dt;
  run.x += (aimX(run) - run.x) * Math.min(1, dt * TURN_RATE);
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
    level: run.level, mode: run.mode, crashed: run.crashed, finished: run.finished,
    misses, time: run.time, penalties: run.penalties, total: run.time + run.penalties,
    passed: run.finished && passedTrail({ level: run.level, mode: run.mode, crashed: run.crashed, misses }),
  };
}
