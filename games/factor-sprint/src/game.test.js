import { describe, expect, it } from 'vitest';
import { createRace, factorList, RACE_LAPS, startRace, submitFactor, tick, standing, createMoments, nextMoments, LEAD_SWITCH_METERS } from './game.js';

function runningRace(random = () => 0) {
  const race = createRace({ random });
  startRace(race);
  return race;
}

describe('Factor Sprint rules', () => {
  it('lists each positive factor exactly once in ascending order', () => {
    expect(factorList(18)).toEqual([1, 2, 3, 6, 9, 18]);
  });

  it('accepts a typed factor, increases pace, and records it once', () => {
    const race = runningRace();
    const previousSpeed = race.speed;
    expect(submitFactor(race, '3').type).toBe('correct');
    expect(race.foundFactors).toContain(3);
    expect(race.speed).toBeGreaterThan(previousSpeed);
  });

  it('slows down for a non-factor and for a repeated factor', () => {
    const race = runningRace();
    const initialSpeed = race.speed;
    expect(submitFactor(race, '5').type).toBe('incorrect');
    expect(race.speed).toBeLessThan(initialSpeed);
    submitFactor(race, '1');
    const afterCorrect = race.speed;
    expect(submitFactor(race, '1').type).toBe('incorrect');
    expect(race.speed).toBeLessThan(afterCorrect);
  });

  it('treats N as a penalty-free new-number command', () => {
    const race = runningRace();
    const speed = race.speed;
    const result = submitFactor(race, 'n');
    expect(result.type).toBe('skipped');
    expect(race.speed).toBe(speed);
    expect(race.target).not.toBe(result.previousTarget);
  });

  it('gives a temporary bigger boost for completing a factor-rich target', () => {
    const race = runningRace();
    for (const factor of factorList(race.target)) submitFactor(race, String(factor));
    expect(race.boostRemainingMs).toBeGreaterThan(0);
    const richBoost = race.boostMultiplier;

    const simple = runningRace();
    simple.target = 13;
    simple.allFactors = factorList(13);
    simple.foundFactors = [];
    for (const factor of simple.allFactors) submitFactor(simple, String(factor));
    expect(richBoost).toBeGreaterThan(simple.boostMultiplier);
  });

  it('moves both skaters forward and finishes when either reaches the finish', () => {
    const race = runningRace();
    tick(race, 1000);
    expect(race.playerProgress).toBeGreaterThan(0);
    expect(race.opponentProgress).toBeGreaterThan(0);
    tick(race, 200_000);
    expect(['won', 'lost']).toContain(race.status);
  });

  it('varies the opponent across races and adds a final-lap surge', () => {
    const slow = runningRace(() => 0);
    const fast = runningRace(() => .99);
    const final = runningRace(() => 0);
    final.opponentProgress = 2;
    for (const race of [slow, fast, final]) tick(race, 100);
    expect(fast.opponentProgress).toBeGreaterThan(slow.opponentProgress);
    expect(final.opponentProgress - 2).toBeGreaterThan(slow.opponentProgress);
  });

  it('allows steady answers to win but not an idle player', () => {
    for (const play of [true, false]) {
      const race = runningRace(() => .8);
      for (let i = 0; i < 600 && race.status === 'racing'; i++) {
        if (play && i % 15 === 0) submitFactor(race, race.allFactors[race.foundFactors.length]);
        tick(race, 100);
      }
      expect(race.status).toBe(play ? 'won' : 'lost');
    }
  });

  it('declares the computer the winner when it crosses the line first', () => {
    const race = runningRace();
    race.playerProgress = RACE_LAPS - 0.01;
    race.opponentProgress = RACE_LAPS - 0.02;
    race.speed = 0.45;
    tick(race, 1000);
    expect(race.status).toBe('lost');
  });
});

describe('following the race while typing', () => {
  const at = (you, cpu) => ({ status: 'racing', playerProgress: you, opponentProgress: cpu });

  it('reports who is ahead and by how many meters (1 lap = 1000 m), calling small gaps even', () => {
    expect(standing(at(0.512, 0.5))).toEqual({ leader: 'you', gap: 12, label: 'YOU +12 m' });
    expect(standing(at(1.2, 1.209))).toEqual({ leader: 'cpu', gap: 9, label: 'CPU +9 m' });
    expect(standing(at(0.5, 0.501))).toEqual({ leader: 'even', gap: 1, label: 'Neck and neck' });
  });

  it('calls out when you take the lead and when the CPU passes you', () => {
    const memory = createMoments();
    expect(nextMoments(memory, at(0.010, 0.0))).toEqual(['You took the lead!']);
    expect(nextMoments(memory, at(0.020, 0.005))).toEqual([]); // still ahead: nothing new
    expect(nextMoments(memory, at(0.030, 0.040))).toEqual(['The CPU passed you!']);
    expect(nextMoments(memory, at(0.050, 0.045))).toEqual(['You took the lead!']);
  });

  it('does not flicker when the skaters are side by side', () => {
    const memory = createMoments();
    nextMoments(memory, at(0.010, 0.0)); // you lead
    const small = LEAD_SWITCH_METERS - 1;
    expect(nextMoments(memory, at(0.1, 0.1 + small / 1000))).toEqual([]); // CPU barely ahead: not a pass yet
    expect(nextMoments(memory, at(0.1 + small / 1000, 0.1))).toEqual([]);
    expect(nextMoments(memory, at(0.2, 0.2 + (LEAD_SWITCH_METERS + 1) / 1000))).toEqual(['The CPU passed you!']);
  });

  it('calls out your laps: "Lap 2 of 3", then "Final lap!"', () => {
    const memory = createMoments();
    expect(nextMoments(memory, at(0.9, 0.9))).toEqual([]);
    expect(nextMoments(memory, at(1.001, 1.001))).toEqual(['Lap 2 of 3']);
    expect(nextMoments(memory, at(1.5, 1.5))).toEqual([]);
    expect(nextMoments(memory, at(2.001, 2.001))).toEqual(['Final lap!']);
    expect(nextMoments(memory, at(2.5, 2.5))).toEqual([]);
  });

  it('says nothing once the race is over', () => {
    const memory = createMoments();
    expect(nextMoments(memory, { status: 'won', playerProgress: 3, opponentProgress: 2.9 })).toEqual([]);
  });
});
