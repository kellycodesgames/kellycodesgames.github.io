import { describe, expect, it } from 'vitest';
import { createDrift, advanceDrift, chooseFlake, pauseDrift, resumeDrift } from './snowdrift.js';
const start = options => createDrift({ now: 1000, random: () => 0.37, ...options });
const match = (game, now) => {
  const first = game.flakes[0];
  const second = game.flakes.find(f => f.id !== first.id && f.value === first.value);
  chooseFlake(game, first.id, now);
  return chooseFlake(game, second.id, now);
};

describe('Snowdrift pairs', () => {
  it.each([12, 20])('starts six flakes in range %i with exactly one partner each', range => {
    const game = start({ range });
    expect(game.status).toBe('playing');
    expect(game.flakes).toHaveLength(6);
    expect(new Set(game.flakes.map(f => f.slot)).size).toBe(6);
    expect(new Set(game.flakes.map(f => f.id)).size).toBe(6);
    for (const flake of game.flakes) {
      expect(game.flakes.filter(f => f.value === flake.value)).toHaveLength(2);
      expect(flake.value).toBeGreaterThanOrEqual(0);
      expect(flake.value).toBeLessThanOrEqual(range ** 2);
      expect(flake.lifetimeMs).toBe(14000);
    }
    expect(game.drift).toBe(0);
  });
  it('starts the falling pairs at different ages, rather than a single sheet', () => {
    expect(new Set(start().flakes.map(f => f.bornAt)).size).toBe(3);
  });
  it('selects, deselects, and ignores unknown or stale IDs', () => {
    const game = start();
    const first = game.flakes[0];
    expect(chooseFlake(game, first.id, 1000).type).toBe('selected');
    expect(game.selected).toBe(first.id);
    expect(chooseFlake(game, first.id, 1000).type).toBe('deselected');
    expect(game.selected).toBeNull();
    expect(chooseFlake(game, 'missing', 1000).type).toBe('ignored');
    match(game, 1000);
    expect(chooseFlake(game, first.id, 1000).type).toBe('ignored');
  });
  it('clears equal values and removes drift without moving the remaining flakes', () => {
    const game = start();
    game.pile.push(...game.flakes.slice(0, 2).map((f, i) => ({ ...f, settledId: i + 1 })));
    const result = match(game, 1000);
    expect(result.type).toBe('matched');
    expect(result.message).toContain('=');
    expect(game.matched).toBe(1);
    expect(game.drift).toBe(1);
    expect(game.flakes).toHaveLength(4);
    for (const f of game.flakes) expect(game.flakes.filter(other => other.value === f.value)).toHaveLength(2);
    expect(game.history[0].type).toBe('matched');
  });
  it('adds one drift unit for an incorrect pair without removing flakes', () => {
    const game = start();
    const first = game.flakes[0];
    const other = game.flakes.find(f => f.value !== first.value);
    chooseFlake(game, first.id, 1000);
    expect(chooseFlake(game, other.id, 1000).type).toBe('wrong');
    expect(game.drift).toBe(1);
    expect(game.wrong).toBe(1);
    expect(game.selected).toBeNull();
    expect(game.flakes).toHaveLength(6);
  });
  it('starts a new shuffled snowfall after all three pairs clear', () => {
    const game = start();
    for (let i = 0; i < 3; i++) match(game, 1000);
    expect(game.flakes).toHaveLength(6);
    expect(game.wave).toBe(2);
    expect(new Set(game.flakes.map(f => f.slot)).size).toBe(6);
  });
  it('never makes drift negative', () => {
    const game = start(); match(game, 1000);
    expect(game.drift).toBe(0);
  });
});

describe('Snowdrift time and endings', () => {
  it('expires both partners at their deadline, records the connection, and clears selection', () => {
    const game = start();
    const oldest = [...game.flakes].sort((a, b) => a.bornAt - b.bornAt)[0];
    chooseFlake(game, oldest.id, 1000);
    const deadline = 1000 + oldest.bornAt + oldest.lifetimeMs;
    advanceDrift(game, deadline - 1);
    expect(game.missed).toBe(0);
    advanceDrift(game, deadline);
    expect(game.missed).toBe(2);
    expect(game.drift).toBe(2);
    expect(game.selected).toBeNull();
    expect(game.flakes.some(f => f.id === oldest.id)).toBe(false);
    expect(game.history[0]).toMatchObject({ type: 'missed' });
    expect(game.history[0].message).toContain('=');
  });
  it('does not accept a flake clicked at its expiry', () => {
    const game = start(); const first = game.flakes[0];
    const deadline = 1000 + first.bornAt + first.lifetimeMs;
    expect(chooseFlake(game, first.id, deadline).type).toBe('ignored');
    expect(game.missed).toBeGreaterThanOrEqual(2);
  });
  it('loses when the window fills, caps drift, and stops accepting input', () => {
    const game = start();
    advanceDrift(game, 15000);
    advanceDrift(game, 29000);
    advanceDrift(game, 43000);
    expect(game.status).toBe('lost');
    expect(game.drift).toBe(18);
    expect(chooseFlake(game, game.flakes[0]?.id, 30000).type).toBe('ignored');
    const count = game.history.length;
    advanceDrift(game, 999999);
    expect(game.history).toHaveLength(count);
  });
  it('wins on twelve matches and freezes the result', () => {
    const game = start();
    for (let i = 0; i < 12; i++) match(game, 1000);
    expect(game.status).toBe('won');
    expect(game.matched).toBe(12);
    expect(advanceDrift(game, 999999)).toBe(false);
    expect(game.status).toBe('won');
  });
  it('pauses all game time, disallows selections while paused, and resumes without a jump', () => {
    const game = start();
    pauseDrift(game, 3000);
    expect(game.status).toBe('paused');
    const elapsed = game.elapsedMs;
    expect(chooseFlake(game, game.flakes[0].id, 4000).type).toBe('ignored');
    advanceDrift(game, 100000);
    expect(game.elapsedMs).toBe(elapsed);
    resumeDrift(game, 100000);
    advanceDrift(game, 101000);
    expect(game.elapsedMs).toBe(elapsed + 1000);
    expect(game.missed).toBe(0);
  });
  it('a fresh game has independent state', () => {
    const game = start(); match(game, 1000);
    expect(start().matched).toBe(0);
    expect(start().history).toEqual([]);
  });
});
