import { describe, expect, it } from 'vitest';
import { createDrift, chooseFlake, advanceDrift, pauseDrift, resumeDrift } from './snowdrift.js';
import { questionPool } from './game.js';
import { snowflakeSvg } from './snowflake-art.js';
const start = options => createDrift({ now: 0, random: () => 0.37, ...options });
function match(game, now = 0) {
  const a = game.flakes[0]; const b = game.flakes.find(f => f.id !== a.id && f.value === a.value);
  chooseFlake(game, a.id, now); return chooseFlake(game, b.id, now);
}
function wrong(game) {
  const a = game.flakes[0]; const b = game.flakes.find(f => f.value !== a.value);
  chooseFlake(game, a.id, 0); return chooseFlake(game, b.id, 0);
}

describe('snowflake drawings', () => {
  it('provides twelve distinct six-armed drawings, not tile backgrounds', () => {
    const art = Array.from({ length: 12 }, (_, i) => snowflakeSvg(i));
    expect(new Set(art).size).toBe(12);
    for (const svg of art) {
      expect(svg).toContain('<svg');
      expect(svg.match(/<g transform=/g)).toHaveLength(6);
      expect(svg).not.toContain('<rect');
      expect(svg).toContain('aria-hidden="true"');
    }
  });
  it('assigns each flake a stable random drawing independently of its value', () => {
    let count = 0;
    const game = start({ random: () => (++count % 12) / 12 });
    expect(game.flakes.every(f => Number.isInteger(f.style) && f.style >= 0 && f.style < 12)).toBe(true);
    expect(new Set(game.flakes.map(f => f.style)).size).toBeGreaterThan(1);
    const styles = game.flakes.map(f => f.style);
    advanceDrift(game, 500);
    expect(game.flakes.map(f => f.style)).toEqual(styles);
  });
});

describe('the actual snowflake pile', () => {
  it('keeps missed flakes with their labels, styles and identity', () => {
    const game = start();
    const oldest = [...game.flakes].sort((a,b) => a.bornAt - b.bornAt)[0];
    const partners = game.flakes.filter(f => f.pairId === oldest.pairId);
    advanceDrift(game, oldest.bornAt + oldest.lifetimeMs);
    expect(game.pile).toHaveLength(2);
    expect(game.pile.map(f => f.id)).toEqual(partners.map(f => f.id));
    for (const f of game.pile) expect(f).toMatchObject(partners.find(p => p.id === f.id));
    expect(game.drift).toBe(game.pile.length);
  });
  it('uses a copy of a selected flake for a wrong-pair penalty', () => {
    const game = start(); const first = game.flakes[0]; wrong(game);
    expect(game.pile[0]).toMatchObject({ id: first.id, label: first.label, style: first.style });
    expect(game.flakes).toHaveLength(6);
  });
  it('caps the pile at eighteen, preserves it after loss, and prevents further play', () => {
    const game = start();
    for (let i = 0; i < 18; i++) wrong(game);
    expect(game.status).toBe('lost');
    expect(game.pile).toHaveLength(18);
    expect(new Set(game.pile.map(f => f.settledId)).size).toBe(18);
    const pile = [...game.pile];
    advanceDrift(game, 999999);
    expect(game.pile).toEqual(pile);
  });
});

describe('clean-match clearing streaks', () => {
  it('the fifth clean pair clears one normal flake plus four bonus flakes', () => {
    const game = start({ endless: true });
    for (let i = 0; i < 12; i++) wrong(game);
    for (let i = 0; i < 4; i++) match(game);
    expect(game.pile).toHaveLength(8);
    const result = match(game);
    expect(result).toMatchObject({ type: 'matched', melted: 1, bonus: 4 });
    expect(game.pile).toHaveLength(3);
    expect(game.streak).toBe(5);
    expect(game.bestStreak).toBe(5);
    expect(game.bonusCleared).toBe(4);
  });
  it('does not report clearing nonexistent snow', () => {
    const game = start({ endless: true });
    let result;
    for (let i = 0; i < 5; i++) result = match(game);
    expect(result.melted).toBe(0);
    expect(result.bonus).toBe(0);
    expect(result.streakBonus).toBe(true);
    expect(game.pile).toEqual([]);
  });
  it('errors and misses reset the streak, but preserve the best streak', () => {
    const game = start({ endless: true });
    for (let i = 0; i < 4; i++) match(game);
    wrong(game);
    expect(game.streak).toBe(0);
    expect(game.bestStreak).toBe(4);
    match(game);
    const deadline = Math.min(...game.flakes.map(f => f.bornAt + f.lifetimeMs));
    advanceDrift(game, deadline);
    expect(game.streak).toBe(0);
    expect(game.bestStreak).toBe(4);
  });
});

describe('endless progression', () => {
  it('starts with two slow pairs using only bases zero to five', () => {
    const game = start({ endless: true });
    expect(game.endless).toBe(true);
    expect(game.flakes).toHaveLength(4);
    expect(game.level).toBe(1);
    expect(game.maxBase).toBe(5);
    expect(game.fallMs).toBe(24000);
    expect(game.flakes.every(f => f.base <= 5 && f.lifetimeMs === 24000)).toBe(true);
  });
  it('does not end at twelve matches and grows toward four pairs and bases thirty', () => {
    const game = start({ endless: true });
    for (let i = 0; i < 36; i++) match(game);
    expect(game.status).toBe('playing');
    expect(game.matched).toBe(36);
    expect(game.pairCount).toBe(4);
    expect(game.maxBase).toBe(30);
    expect(game.fallMs).toBeLessThan(24000);
  });
  it('changes speed and range only for new snowfalls, never for existing flakes', () => {
    const game = start({ endless: true });
    for (let i = 0; i < 4; i++) match(game);
    const remainingPair = game.flakes.filter(f => f.pairId !== game.flakes[0].pairId);
    const original = remainingPair.map(f => ({ ...f }));
    match(game);
    expect(game.level).toBe(1);
    expect(game.flakes).toEqual(original);
    match(game);
    expect(game.level).toBe(2);
    expect(game.maxBase).toBe(10);
    expect(game.fallMs).toBe(21500);
  });
  it('caps pace, count, and difficulty, and bounds history in long sessions', () => {
    const game = start({ endless: true });
    for (let i = 0; i < 1200; i++) match(game);
    expect(game.status).toBe('playing');
    expect(game.fallMs).toBe(6500);
    expect(game.maxBase).toBe(30);
    expect(game.flakes.length).toBeLessThanOrEqual(8);
    expect(game.history.length).toBeLessThanOrEqual(100);
    expect(game.eventCount).toBe(1200);
  });
  it('freezes endless progression and snow while paused', () => {
    const game = start({ endless: true });
    pauseDrift(game, 1000); advanceDrift(game, 100000);
    expect(game.pile).toEqual([]);
    expect(game.level).toBe(1);
    resumeDrift(game, 100000); advanceDrift(game, 101000);
    expect(game.elapsedMs).toBe(2000);
  });
  it('includes 30² = 900 and √900 = 30 without exceeding the limit', () => {
    const pool = questionPool(30);
    expect(pool.find(q => q.id === 'square-30').answer).toBe(900);
    expect(pool.find(q => q.id === 'root-30').answer).toBe(30);
    expect(pool.every(q => q.base <= 30 && q.value <= 900 && q.answer <= 900)).toBe(true);
  });
});
