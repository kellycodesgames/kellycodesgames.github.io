// Checks for Choreo's jump math. Run with: node --test games/choreo/src/*.check.js
// Turns are counted in halves: a double toe loop is 4 halves (2 turns), a double axel 5 (2½ turns).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JUMPS, SIZES, JUMP_STAGES, halvesOf, comboHalves, formatTurns, landsFacing, jumpName, landingDirection } from './jumps.js';

describe('turns in a jump', () => {
  it('there are six jumps, axel last', () => {
    assert.deepEqual(JUMPS.map(j => j.key), ['toe loop', 'salchow', 'loop', 'flip', 'lutz', 'axel']);
  });
  it('single to quad', () => assert.deepEqual(SIZES.map(s => s.turns), [1, 2, 3, 4]));
  it('a double toe loop is 2 turns; a double axel is 2½', () => {
    assert.equal(halvesOf('toe loop', 'double'), 4);
    assert.equal(halvesOf('axel', 'double'), 5);
    assert.equal(formatTurns(halvesOf('axel', 'double')), '2½');
    assert.equal(formatTurns(halvesOf('lutz', 'quad')), '4');
    assert.equal(formatTurns(1), '½');
  });
  it('names read naturally', () => {
    assert.equal(jumpName({ jump: 'axel', size: 'triple' }), 'Triple axel');
    assert.equal(jumpName({ jump: 'toe loop', size: 'double' }), 'Double toe loop');
  });
});

describe('which way the skater lands', () => {
  it('whole turns land facing the same way; axels the opposite way', () => {
    assert.equal(JUMPS.length * SIZES.length, 24);
    for (const j of JUMPS) for (const s of SIZES) {
      assert.equal(landsFacing(halvesOf(j.key, s.key)), j.key === 'axel' ? 'opposite' : 'same', `${s.key} ${j.key}`);
    }
  });
  it('triple axel + double toe loop: 5½ turns, lands the opposite way', () => {
    const combo = [{ jump: 'axel', size: 'triple' }, { jump: 'toe loop', size: 'double' }];
    assert.equal(comboHalves(combo), 11);
    assert.equal(formatTurns(comboHalves(combo)), '5½');
    assert.equal(landsFacing(comboHalves(combo)), 'opposite');
  });
  it('two axels in a combo land facing the same way again', () => {
    const combo = [{ jump: 'axel', size: 'double' }, { jump: 'axel', size: 'single' }];
    assert.equal(landsFacing(comboHalves(combo)), 'same');
  });
  it('taking off facing N: same way is N, opposite way is S', () => {
    assert.equal(landingDirection('N', 4), 'N');
    assert.equal(landingDirection('N', 5), 'S');
    assert.equal(landingDirection('E', 7), 'W');
  });
});

describe('stages', () => {
  it('Watch, Find the pattern, Combine', () => {
    assert.deepEqual(JUMP_STAGES.map(s => [s.level, s.name]), [[1, 'Watch'], [2, 'Find the pattern'], [3, 'Combine']]);
  });
});
