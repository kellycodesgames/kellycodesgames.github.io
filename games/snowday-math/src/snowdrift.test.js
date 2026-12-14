import { describe, expect, it } from 'vitest';
import { createDrift, advanceDrift, chooseFlake, pauseDrift, resumeDrift, FALL_MS, PAIR_GAP_MIN_MS, PAIR_GAP_MAX_MS } from './snowdrift.js';
const start = options => createDrift({ now: 1000, random: () => 0.37, ...options });
const match = (game, now) => {
  let pair = game.flakes.find(first => game.flakes.some(second => second.id !== first.id && second.value === first.value));
  while (!pair) {
    const wait = Math.max(1, game.nextSpawnAt - game.elapsedMs);
    advanceDrift(game, game.lastAt + wait);
    pair = game.flakes.find(first => game.flakes.some(second => second.id !== first.id && second.value === first.value));
  }
  const second = game.flakes.find(f => f.id !== pair.id && f.value === pair.value);
  chooseFlake(game, pair.id, game.lastAt);
  return chooseFlake(game, second.id, game.lastAt);
};
const wrongPick = game => {
  let pick = () => { const a = game.flakes.find(f => !f.missed); const b = a && game.flakes.find(f => !f.missed && f.value !== a.value); return b && [a, b]; };
  while (!pick()) advanceDrift(game, game.lastAt + Math.max(1, game.nextSpawnAt - game.elapsedMs));
  const [a, b] = pick();
  chooseFlake(game, a.id, game.lastAt);
  return chooseFlake(game, b.id, game.lastAt);
};

describe('Snowdrift pairs', () => {
  it.each([12, 20])('starts with three flakes from three different pairs (no pair complete yet) in range %i', range => {
    const game = start({ range });
    expect(game.status).toBe('playing');
    expect(game.flakes).toHaveLength(3);
    expect(new Set(game.flakes.map(f => f.value)).size).toBe(3);
    expect(new Set(game.flakes.map(f => f.pairId)).size).toBe(3);
    expect(new Set(game.flakes.map(f => f.slot)).size).toBe(3);
    for (const flake of game.flakes) {
      expect(flake.value).toBeGreaterThanOrEqual(0);
      expect(flake.value).toBeLessThanOrEqual(range ** 2);
      expect(flake.lifetimeMs).toBe(FALL_MS);
    }
    expect(game.drift).toBe(0);
  });
  it('starts endless level one with three single flakes and faster falls/spawns', () => {
    const game = start({ endless: true });
    expect(game.flakes).toHaveLength(3);
    expect(new Set(game.flakes.map(f => f.pairId)).size).toBe(3);
    expect(game.level).toBe(1);
    expect(game.fallMs).toBe(18000);
    expect(game.nextSpawnAt).toBeGreaterThan(game.elapsedMs);
    match(game, game.lastAt);
    expect(game.nextSpawnAt).toBeGreaterThan(game.elapsedMs);
    expect(game.nextSpawnAt - game.elapsedMs).toBeLessThan(2300);
  });
  it('refills quickly after a match and never shows more than eight flakes', () => {
    const game = start();
    match(game, game.lastAt);
    const after = game.flakes.length;
    for (let i = 0; i < 2; i++) {
      expect(game.nextSpawnAt - game.elapsedMs).toBeLessThanOrEqual(PAIR_GAP_MIN_MS);
      advanceDrift(game, game.lastAt + (game.nextSpawnAt - game.elapsedMs));
    }
    expect(game.flakes.length).toBeGreaterThan(after);
    expect(game.flakes.length).toBeLessThanOrEqual(8);
  });
  it('adds one flake at randomized intervals and never fills the screen in a wave', () => {
    const game = start();
    const firstSpawn = game.nextSpawnAt;
    expect(game.flakes).toHaveLength(3);
    advanceDrift(game, 1000 + firstSpawn - 1);
    expect(game.flakes).toHaveLength(3);
    advanceDrift(game, 1000 + firstSpawn);
    expect(game.flakes).toHaveLength(4);
    const nextSpawn = game.nextSpawnAt;
    advanceDrift(game, 1000 + nextSpawn);
    expect(game.flakes).toHaveLength(5);
    expect(game.flakes.length + game.pendingFlakes.length).toBeLessThanOrEqual(game.pairCount * 2);
    expect(start({ random: () => 0.1 }).nextSpawnAt).not.toBe(start({ random: () => 0.9 }).nextSpawnAt);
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
    advanceDrift(game, game.lastAt + game.nextSpawnAt);
    advanceDrift(game, game.lastAt + (game.nextSpawnAt - game.elapsedMs));
    game.pile.push(...game.flakes.slice(0, 2).map((f, i) => ({ ...f, settledId: i + 1 })));
    const result = match(game, game.lastAt);
    expect(result.type).toBe('matched');
    expect(result.message).toContain('=');
    expect(game.matched).toBe(1);
    expect(game.drift).toBe(2); // a single match melts nothing
    const before = new Map(game.flakes.map(f => [f.id, f.slot]));
    advanceDrift(game, game.lastAt + 1);
    for (const f of game.flakes) if (before.has(f.id)) expect(f.slot).toBe(before.get(f.id));
    expect(game.history[0].type).toBe('matched');
  });
  it('a wrong pair adds no snow, but counts the mistake and keeps the flakes', () => {
    const game = start();
    const first = game.flakes[0];
    advanceDrift(game, game.lastAt + (game.nextSpawnAt - game.elapsedMs));
    const other = game.flakes.find(f => f.value !== first.value);
    chooseFlake(game, first.id, game.lastAt);
    expect(chooseFlake(game, other.id, game.lastAt).type).toBe('wrong');
    expect(game.drift).toBe(0); // no snow penalty: a wrong pair only costs time and the streak
    expect(game.pile).toHaveLength(0);
    expect(game.wrong).toBe(1);
    expect(game.selected).toBeNull();
    expect(game.flakes.some(f => f.id === first.id)).toBe(true);
  });
  it('keeps admitting individual flakes after matches free capacity', () => {
    const game = start();
    for (let i = 0; i < 3; i++) match(game, game.lastAt);
    expect(game.matched).toBe(3);
    expect(game.pairsCreated).toBeGreaterThanOrEqual(3);
    expect(game.flakes.length + game.pendingFlakes.length).toBeLessThanOrEqual(game.pairCount * 2);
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
    expect(game.missed).toBeGreaterThanOrEqual(2);
    expect(game.missed % 2).toBe(0);
    expect(game.flakes.some(f => f.id === oldest.id)).toBe(false);
    expect(game.flakes.filter(f => f.pairId === oldest.pairId).every(f => f.missed)).toBe(true);
    advanceDrift(game, deadline + 2000);
    expect(game.drift).toBe(game.missed);
    expect(game.flakes.some(f => f.pairId === oldest.pairId)).toBe(false);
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
    advanceDrift(game, 57000);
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

// ---- Less obvious pairs: mixed arrivals, random spots, up to 8 flakes, and partners that land together ----
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function simulate({ endless = false, seed = 7, ms = 120000, matchEvery = 1700, columns } = {}) {
  const game = createDrift({ now: 0, endless, random: seeded(seed), columns });
  const born = new Map(), maxOnScreen = [], freedThenReused = { matches: 0, reused: 0 };
  let freed = null, nextMatch = matchEvery;
  const note = (t = 0) => {
    const live = new Set(game.flakes.map(f => f.id));
    for (const b of born.values()) if (b.gone === undefined && !live.has(b.id)) b.gone = t;
    for (const f of game.flakes) if (!born.has(f.id)) {
      born.set(f.id, { ...f });
      const mates = [...born.values()].filter(b => b.pairId === f.pairId);
      if (freed && mates.length === 2 && mates.every(m => freed.has(m.cell))) freedThenReused.reused++;
    }
    maxOnScreen.push(game.flakes.length + game.pendingFlakes.length);
  };
  note();
  for (let t = 50; t <= ms && game.status === 'playing'; t += 50) {
    advanceDrift(game, t);
    note(t);
    if (t >= nextMatch) {
      const a = game.flakes.find(f => game.flakes.some(b => b.id !== f.id && b.value === f.value));
      if (a) {
        const b = game.flakes.find(f => f.id !== a.id && f.value === a.value);
        freed = new Set([a.cell, b.cell]);
        chooseFlake(game, a.id, t); chooseFlake(game, b.id, t);
        freedThenReused.matches++;
        nextMatch = t + matchEvery;
      }
    }
  }
  const pairs = new Map();
  for (const f of born.values()) pairs.set(f.pairId, [...(pairs.get(f.pairId) || []), f]);
  const complete = [...pairs.values()].filter(p => p.length === 2).map(p => p.sort((x, y) => x.bornAt - y.bornAt));
  return { game, born: [...born.values()], complete, maxOnScreen, freedThenReused };
}

describe('Snowdrift: less obvious pairs', () => {
  it('the short game shows up to eight flakes (four pairs) and never more', () => {
    const { game, maxOnScreen } = simulate({ matchEvery: 1e9, ms: 9000 });
    expect(game.pairCount).toBe(4);
    expect(Math.max(...maxOnScreen)).toBe(8);
  });
  it('endless starts with three pairs and grows to four', () => {
    expect(createDrift({ endless: true }).pairCount).toBe(3);
    const { game } = simulate({ endless: true, ms: 200000, matchEvery: 900 });
    expect(game.level).toBeGreaterThanOrEqual(3);
    expect(game.pairCount).toBe(4);
  });
  it.each([[false], [true]])('partners arrive 0.6 to 1.5 seconds apart, at varied times (endless: %s)', endless => {
    let pairs = 0, between = 0;
    const gaps = new Set();
    for (const seed of [3, 4, 5, 6]) {
      const { complete, born } = simulate({ endless, seed });
      for (const [a, b] of complete) {
        const gap = b.bornAt - a.bornAt;
        expect(gap).toBeGreaterThanOrEqual(PAIR_GAP_MIN_MS);
        expect(gap).toBeLessThanOrEqual(PAIR_GAP_MAX_MS + 1e-6);
        gaps.add(Math.round(gap / 50));
        pairs++;
        if (born.some(f => f.pairId !== a.pairId && f.bornAt > a.bornAt && f.bornAt < b.bornAt)) between++;
      }
    }
    expect(pairs).toBeGreaterThan(40);
    expect(gaps.size).toBeGreaterThan(5); // not a fixed rhythm a student could learn
    expect(between).toBeGreaterThan(0); // sometimes other flakes arrive in between (mostly at the start and after misses)
  });
  it('when a pair is missed, the partner dims and finishes its fall instead of vanishing in mid-air', () => {
    const game = createDrift({ now: 0, random: seeded(4) });
    const first = [...game.flakes].sort((a, b) => a.bornAt - b.bornAt)[0];
    let partner;
    for (let t = 0; !partner; t += 50) { advanceDrift(game, t); partner = game.flakes.find(f => f.pairId === first.pairId && f.id !== first.id); }
    expect(partner.lifetimeMs).toBe(first.lifetimeMs); // same steady speed
    advanceDrift(game, first.bornAt + first.lifetimeMs);
    expect(game.flakes.includes(first)).toBe(false);
    expect(game.pile.some(f => f.id === first.id)).toBe(true);
    expect(game.flakes.find(f => f.id === partner.id)?.missed).toBe(true); // still falling, dimmed
    expect(chooseFlake(game, partner.id, game.lastAt).type).toBe('ignored');
    expect(game.missed).toBeGreaterThanOrEqual(2);
    advanceDrift(game, partner.bornAt + partner.lifetimeMs);
    expect(game.flakes.some(f => f.id === partner.id)).toBe(false);
    expect(game.pile.some(f => f.id === partner.id)).toBe(true); // it lands in the pile
  });
  it('gives each new flake a random open spot along the top, away from flakes that just arrived there', () => {
    const { born } = simulate({ seed: 21, ms: 60000 });
    const cells = new Set(born.map(f => f.cell));
    expect(cells.size).toBe(8);
    for (const f of born) {
      const crowd = born.filter(g => g.id !== f.id && g.cell === f.cell && g.bornAt < f.bornAt && f.bornAt - g.bornAt < 0.2 * g.lifetimeMs - 1e-9 && (g.gone === undefined || g.gone > f.bornAt + 50));
      expect(crowd).toHaveLength(0);
    }
  });
  it('a new pair rarely takes over the two spots the last matched pair left', () => {
    const { freedThenReused } = simulate({ endless: true, seed: 9, ms: 150000 });
    expect(freedThenReused.matches).toBeGreaterThan(20);
    expect(freedThenReused.reused / freedThenReused.matches).toBeLessThan(0.25);
  });
  it('never has more flakes falling and waiting than the screen holds', () => {
    for (const endless of [false, true]) {
      const { game, maxOnScreen } = simulate({ endless, seed: 13 });
      expect(Math.max(...maxOnScreen)).toBeLessThanOrEqual(8);
      expect(game.flakes.length + game.pendingFlakes.length).toBeLessThanOrEqual(game.pairCount * 2);
    }
  });
  it('with fewer columns than flakes, flakes sharing a column stay well apart all the way down', () => {
    for (const endless of [false, true]) for (const seed of [2, 8]) {
      const { born } = simulate({ endless, seed, columns: 4, ms: 60000 });
      expect(born.every(f => f.cell >= 0 && f.cell < 4)).toBe(true);
      for (const a of born) for (const b of born) {
        if (a === b || a.cell !== b.cell || b.bornAt <= a.bornAt) continue;
        const end = Math.min(a.bornAt + a.lifetimeMs, b.bornAt + b.lifetimeMs, a.gone ?? Infinity, b.gone ?? Infinity);
        for (let t = b.bornAt; t <= end; t += 100) {
          const ahead = (t - a.bornAt) / a.lifetimeMs - (t - b.bornAt) / b.lifetimeMs;
          expect(ahead).toBeGreaterThanOrEqual(0.15);
        }
      }
    }
  });
});

describe('Snowdrift with a screen attached: covered and melting', () => {
  it('the pile can grow past 18; the game ends only when a new flake would appear on the pile', () => {
    const game = createDrift({ now: 0, random: seeded(3) });
    let covered = false;
    game.isCovered = () => covered;
    for (let t = 0; t <= 100000; t += 100) advanceDrift(game, t);
    expect(game.status).toBe('playing');
    expect(game.pile.length).toBeGreaterThan(18);
    covered = true;
    for (let t = 100100; game.status === 'playing' && t <= 110000; t += 100) advanceDrift(game, t);
    expect(game.status).toBe('lost');
    expect(game.history.at(-1).type).toBe('covered');
  });
  it('single matches melt nothing; every fifth clean match melts the layer the screen names, then the count starts over', () => {
    const game = createDrift({ now: 0, random: seeded(6) });
    game.pile.push(...Array.from({ length: 9 }, (_, i) => ({ ...game.flakes[0], settledId: 500 + i })));
    game.meltLayer = () => game.pile.slice(0, 3).map(f => f.settledId); // the screen says these 3 touch the ground
    expect(game.cleanRun).toBe(0);
    for (let i = 1; i <= 4; i++) {
      const result = match(game, game.lastAt);
      expect(result.melted).toBe(0);
      expect(result.layerMelted).toBe(false);
      expect(game.cleanRun).toBe(i);
      expect(game.pile).toHaveLength(9);
    }
    const fifth = match(game, game.lastAt);
    expect(fifth.layerMelted).toBe(true);
    expect(fifth.melted).toBe(3);
    expect(game.pile.map(f => f.settledId)).toEqual([503, 504, 505, 506, 507, 508]);
    expect(game.cleanRun).toBe(0); // the count starts over for the next melt
    for (let i = 0; i < 4; i++) expect(match(game, game.lastAt).melted).toBe(0);
    expect(match(game, game.lastAt).melted).toBe(3); // the tenth clean match melts the next layer
    expect(game.meltedTotal).toBe(6);
  });
  it('a wrong pair or a missed pair starts the melt count over', () => {
    const game = createDrift({ now: 0, random: seeded(6) });
    match(game, 0); match(game, game.lastAt);
    expect(game.cleanRun).toBe(2);
    wrongPick(game);
    expect(game.cleanRun).toBe(0);
    match(game, game.lastAt);
    expect(game.cleanRun).toBe(1);
    advanceDrift(game, Math.min(...game.flakes.map(f => f.bornAt + f.lifetimeMs)));
    expect(game.cleanRun).toBe(0);
  });
});
