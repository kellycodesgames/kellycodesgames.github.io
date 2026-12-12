import { describe, expect, it } from 'vitest';
import { createRace, factorList, RACE_LAPS, startRace, submitFactor, tick } from './game.js';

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
