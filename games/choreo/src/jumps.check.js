// Checks for Choreo's jump math. Run with: node --test games/choreo/src/*.check.js
// Turns are counted in halves: a double lutz is 4 halves (2 turns), a double axel 5 (2½ turns).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JUMPS, SIZES, halvesOf, comboHalves, formatTurns, landsFacing, jumpName, landingDirection,
  takeoffFacing, sizesFor, turnsLabel, jumpsLanding,
} from './jumps.js';

describe('the seven jumps', () => {
  it('five whole-turn jumps, then the waltz jump and axel', () => {
    assert.deepEqual(JUMPS.map(j => j.key), ['toe loop', 'salchow', 'loop', 'flip', 'lutz', 'waltz', 'axel']);
  });
  it('grouped by how they land', () => {
    assert.deepEqual(jumpsLanding('same').map(j => j.key), ['toe loop', 'salchow', 'loop', 'flip', 'lutz']);
    assert.deepEqual(jumpsLanding('opposite').map(j => j.key), ['waltz', 'axel']);
  });
  it('single to quad', () => assert.deepEqual(SIZES.map(s => s.turns), [1, 2, 3, 4]));
  it('the waltz jump only comes as a single: ½ turn', () => {
    assert.deepEqual(sizesFor('waltz'), ['single']);
    assert.deepEqual(sizesFor('axel'), ['single', 'double', 'triple', 'quad']);
    assert.equal(halvesOf('waltz', 'single'), 1);
    assert.equal(formatTurns(halvesOf('waltz', 'single')), '½');
  });
  it('a double lutz is 2 turns; a double axel is 2½', () => {
    assert.equal(halvesOf('lutz', 'double'), 4);
    assert.equal(halvesOf('axel', 'double'), 5);
    assert.equal(formatTurns(halvesOf('axel', 'double')), '2½');
    assert.equal(formatTurns(halvesOf('flip', 'quad')), '4');
  });
  it('names read naturally', () => {
    assert.equal(jumpName({ jump: 'axel', size: 'triple' }), 'Triple axel');
    assert.equal(jumpName({ jump: 'lutz', size: 'double' }), 'Double lutz');
    assert.equal(jumpName({ jump: 'waltz', size: 'single' }), 'Waltz jump');
  });
});

describe('facing at take-off', () => {
  it('skating toward N: axel and waltz jump take off facing forwards (N); the rest backwards (S)', () => {
    assert.deepEqual(JUMPS.map(j => takeoffFacing(j.key)), ['S', 'S', 'S', 'S', 'S', 'N', 'N']);
  });
  it('every jump lands facing backwards (S)', () => {
    for (const j of JUMPS) for (const s of sizesFor(j.key)) {
      assert.equal(landingDirection(takeoffFacing(j.key), halvesOf(j.key, s)), 'S', `${s} ${j.key}`);
    }
  });
});

describe('same way or opposite way', () => {
  it('whole-turn jumps land facing the same way as take-off; axel and waltz jump the opposite way', () => {
    let checked = 0;
    for (const j of JUMPS) for (const s of sizesFor(j.key)) {
      assert.equal(landsFacing(halvesOf(j.key, s)), ['axel', 'waltz'].includes(j.key) ? 'opposite' : 'same', `${s} ${j.key}`);
      checked++;
    }
    assert.equal(checked, 25);
  });
  it('triple axel + double lutz: 5½ turns, lands the opposite way', () => {
    const combo = [{ jump: 'axel', size: 'triple' }, { jump: 'lutz', size: 'double' }];
    assert.equal(comboHalves(combo), 11);
    assert.equal(formatTurns(comboHalves(combo)), '5½');
    assert.equal(landsFacing(comboHalves(combo)), 'opposite');
  });
  it('two half-turn jumps in a combo land facing the same way again', () => {
    assert.equal(landsFacing(comboHalves([{ jump: 'axel', size: 'double' }, { jump: 'waltz', size: 'single' }])), 'same');
  });
  it('landing direction from take-off', () => {
    assert.equal(landingDirection('N', 4), 'N');
    assert.equal(landingDirection('N', 5), 'S');
    assert.equal(landingDirection('E', 7), 'W');
  });
});

describe('turn or turns', () => {
  it('½ turn and 1 turn are singular; more is plural', () => {
    assert.deepEqual([1, 2, 3, 5, 11].map(turnsLabel), ['½ turn', '1 turn', '1½ turns', '2½ turns', '5½ turns']);
  });
});
