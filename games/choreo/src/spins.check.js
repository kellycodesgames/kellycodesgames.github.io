// Checks for Choreo's spin math. Run with: node --test games/choreo/src/*.check.js
// Named *.check.js (not *.test.js) so the repository's Vitest run does not pick it up.
// Turns are counted in eighths of a full circle: 2 = 1/4 turn, 3 = 3/8 turn, 10 = 1 1/4 turns.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  facingAt, repeatsEvery, formatTurn, SPIN_LEVELS, directionsFor, spinHint,
  newProgress, isLevelOpen, finishLevel,
} from './spins.js';

describe('which way the skater faces', () => {
  it('quarter turns from N: spins 1 to 5 face E, S, W, N, E', () => {
    const p = { start: 'N', turn: 2 };
    assert.deepEqual([1, 2, 3, 4, 5].map(n => facingAt(p, n)), ['E', 'S', 'W', 'N', 'E']);
  });
  it('before any spin (spin 0) the skater faces the start', () => {
    assert.equal(facingAt({ start: 'W', turn: 3 }, 0), 'W');
  });
  it('3/8 turns from N: spin 1 faces SE and spin 50 faces W', () => {
    const p = { start: 'N', turn: 3 };
    assert.equal(facingAt(p, 1), 'SE');
    assert.equal(facingAt(p, 50), 'W');
  });
  it('3/4 turns from N go the long way: spin 1 faces W', () => {
    assert.equal(facingAt({ start: 'N', turn: 6 }, 1), 'W');
  });
  it('an extra full turn changes nothing: 1 1/4 turns lands like 1/4 turns', () => {
    assert.equal(facingAt({ start: 'S', turn: 10 }, 1), 'W');
    for (const n of [1, 7, 50, 99]) {
      assert.equal(facingAt({ start: 'S', turn: 10 }, n), facingAt({ start: 'S', turn: 2 }, n));
    }
  });
});

describe('how often the pattern repeats', () => {
  it('quarter turns repeat every 4 spins', () => assert.equal(repeatsEvery(2), 4));
  it('3/8 turns repeat every 8 spins', () => assert.equal(repeatsEvery(3), 8));
  it('3/4 turns repeat every 4 spins', () => assert.equal(repeatsEvery(6), 4));
  it('1 1/4 turns repeat every 4 spins', () => assert.equal(repeatsEvery(10), 4));
});

describe('writing a turn as a fraction', () => {
  it('reads nicely', () => {
    assert.deepEqual([2, 6, 3, 5, 10, 11].map(formatTurn), ['1/4', '3/4', '3/8', '5/8', '1 1/4', '1 3/8']);
  });
  it('writes half and whole turns plainly', () => {
    assert.deepEqual([4, 8, 12, 16].map(formatTurn), ['1/2', '1', '1 1/2', '2']);
  });
});

describe('levels start easy and build up', () => {
  it('there are 4 levels, in order', () => {
    assert.deepEqual(SPIN_LEVELS.map(l => l.level), [1, 2, 3, 4]);
  });
  it('level 1 is quarter, half and full turns, using N, E, S, W', () => {
    assert.deepEqual(SPIN_LEVELS[0].turns, [2, 4, 8]);
    assert.deepEqual(directionsFor(1), ['N', 'E', 'S', 'W']);
  });
  it('level 2 is three-quarter turns, still 4 directions', () => {
    assert.deepEqual(SPIN_LEVELS[1].turns, [6]);
    assert.equal(directionsFor(2).length, 4);
  });
  it('level 3 uses eighths and all 8 directions', () => {
    assert.ok(SPIN_LEVELS[2].turns.every(t => t < 8 && t % 2 === 1));
    assert.equal(directionsFor(3).length, 8);
  });
  it('level 4 includes 1 1/2 and 2 whole turns', () => {
    assert.ok(SPIN_LEVELS[3].turns.includes(12));
    assert.ok(SPIN_LEVELS[3].turns.includes(16));
  });
  it('level 4 turns are more than a full turn', () => {
    assert.ok(SPIN_LEVELS[3].turns.every(t => t > 8));
  });
  it('every answer a level can produce is one of its compass buttons', () => {
    assert.equal(SPIN_LEVELS.length, 4);
    for (const { level, turns } of SPIN_LEVELS) {
      const allowed = directionsFor(level);
      for (const turn of turns) for (const start of allowed) for (let n = 0; n <= 60; n++) {
        assert.ok(allowed.includes(facingAt({ start, turn }, n)), `level ${level}, turn ${turn}, spin ${n}`);
      }
    }
  });
});

describe('unlocking', () => {
  it('only level 1 is open at first', () => {
    const p = newProgress();
    assert.deepEqual([1, 2, 3, 4].map(l => isLevelOpen(p, l)), [true, false, false, false]);
  });
  it('finishing a level opens the next one only', () => {
    const p = newProgress();
    finishLevel(p, 1);
    assert.deepEqual([1, 2, 3, 4].map(l => isLevelOpen(p, l)), [true, true, false, false]);
  });
});

describe('hints for a far spin', () => {
  it('whole turns: the skater always ends facing the start', () => {
    assert.equal(facingAt({ start: 'E', turn: 8 }, 37), 'E');
    assert.equal(repeatsEvery(8), 1);
    assert.equal(repeatsEvery(4), 2);
  });
  it('3/8 turns, spin 50: repeats every 8, so it acts like spin 2', () => {
    assert.deepEqual(spinHint({ start: 'N', turn: 3 }, 50), { every: 8, laps: 6, sameAs: 2, facing: 'W' });
  });
  it('a spin that lands exactly on a lap acts like the last spin of the cycle, not spin 0', () => {
    assert.deepEqual(spinHint({ start: 'N', turn: 2 }, 8), { every: 4, laps: 1, sameAs: 4, facing: 'N' });
  });
});
