import { questionPool } from './game.js';

export const DRIFT_LIMIT = 18;
export const MATCH_GOAL = 12;
export const FALL_MS = 10000;
export const HISTORY_LIMIT = 100;
// Partners arrive apart so pairs are not obvious: the second flake of a pair appears 0.6–1.5 s after the first,
// in a different random spot. Every flake falls at the same steady speed. When a flake lands, its pair is
// missed; its partner does not vanish in mid-air but dims, can no longer be chosen, and finishes its fall.
export const MELT_RUN = 5;
export const PAIR_GAP_MIN_MS = 600;
export const PAIR_GAP_MAX_MS = 1500;
const OPENING_FLAKES = 3; // the game opens with single flakes from 3 different pairs
const CLEARANCE = 0.2; // flakes sharing a column stay at least this fraction of the fall apart, all the way down

export const startingPairs = endless => (endless ? 3 : 4);

// columns/clearance come from the page (how many columns fit, and how far apart flakes in a column must stay).
export function createDrift({ range = 12, endless = false, random = Math.random, now = 0, columns, clearance } = {}) {
  const game = { status: 'playing', endless, flakes: [], pile: [], selected: null,
    get drift() { return this.pile.length; },
    matched: 0, wrong: 0, missed: 0, streak: 0, bestStreak: 0, cleanRun: 0, meltedTotal: 0,
    history: [], eventCount: 0, elapsedMs: 0, lastAt: now, range,
    pool: questionPool(endless ? 30 : range), random, nextId: 0, nextSettledId: 0, pairsCreated: 0,
    pendingFlakes: [], nextSpawnAt: null,
    level: 1, maxBase: range, fallMs: endless ? 18000 : FALL_MS, pairCount: startingPairs(endless), columns, clearance };
  updateDifficulty(game);
  for (let i = 0; i < OPENING_FLAKES; i++) spawnNextFlake(game, 0, { startersOnly: true });
  scheduleNextSpawn(game, 0);
  return game;
}

function log(game, event) {
  game.eventCount++;
  game.history.push(event);
  if (game.history.length > HISTORY_LIMIT) game.history.shift();
}

function updateDifficulty(game) {
  if (!game.endless) return;
  game.level = Math.min(8, 1 + Math.floor(game.matched / 5));
  game.maxBase = Math.min(30, game.level * 5);
  game.fallMs = Math.max(6500, 18000 - (game.level - 1) * 1700);
  game.pairCount = Math.min(4, 3 + Math.floor((game.level - 1) / 2));
}

function spawnInterval(game) {
  const pace = Math.max(0.65, Math.min(1, game.fallMs / 18000));
  return (220 + game.random() * 260) * pace;
}

function canQueuePair(game) {
  return game.flakes.length + game.pendingFlakes.length + 2 <= game.pairCount * 2;
}

// The flake on screen whose partner is still waiting, if any.
const mateOf = (game, pending) => game.flakes.find(f => f.pairId === pending.pairId);

function scheduleNextSpawn(game, from = game.elapsedMs) {
  if (game.nextSpawnAt !== null) return;
  if (!game.pendingFlakes.length && !canQueuePair(game)) return;
  let next = from + spawnInterval(game);
  const starterReady = canQueuePair(game) || game.pendingFlakes.some(p => !mateOf(game, p));
  const partners = game.pendingFlakes.filter(p => mateOf(game, p));
  if (!starterReady && partners.length) next = Math.max(next, Math.min(...partners.map(p => p.notBefore)));
  if (partners.length && !game.waitingForColumn) next = Math.min(next, Math.min(...partners.map(p => mateOf(game, p).bornAt)) + PAIR_GAP_MAX_MS);
  game.nextSpawnAt = Math.max(from, next);
}

function queuePair(game) {
  const usedValues = new Set([...game.flakes, ...game.pendingFlakes].map(f => f.value));
  const choices = game.pool.filter(q => q.base <= game.maxBase && !usedValues.has(q.answer));
  if (!choices.length) return false;
  const question = choices[Math.floor(game.random() * choices.length)];
  const pairId = ++game.nextId;
  const labels = game.random() < 0.5 ? [question.prompt, String(question.answer)] : [String(question.answer), question.prompt];
  for (const [index, label] of labels.entries()) game.pendingFlakes.push({
    id: `${pairId}-${index}`, pairId, label, value: question.answer, base: question.base,
    style: Math.floor(game.random() * 12),
    connection: `${question.prompt} = ${question.answer}. ${question.explanation}`,
  });
  game.pairsCreated++;
  return true;
}

// Picks which waiting flake comes next: a partner that is due, or else a random one that may appear now.
function pickPending(game, now, startersOnly) {
  const waiting = game.pendingFlakes.map(p => ({ p, mate: mateOf(game, p) }));
  if (startersOnly) {
    const firsts = waiting.filter(w => !w.mate && !waiting.some(o => o !== w && o.p.pairId === w.p.pairId && game.pendingFlakes.indexOf(o.p) < game.pendingFlakes.indexOf(w.p)));
    return firsts.length ? firsts[Math.floor(game.random() * firsts.length)].p : null;
  }
  const due = waiting.filter(w => w.mate && now >= w.p.notBefore && now >= w.mate.bornAt + PAIR_GAP_MAX_MS - 500).sort((a, b) => a.mate.bornAt - b.mate.bornAt);
  if (due.length) return due[0].p;
  const overdue = waiting.filter(w => w.mate && now >= w.mate.bornAt + PAIR_GAP_MAX_MS).sort((a, b) => a.mate.bornAt - b.mate.bornAt);
  if (overdue.length) return overdue[0].p;
  const ready = waiting.filter(w => (w.mate ? now >= w.p.notBefore : true));
  // A pair's first flake is "ready" only once; its partner waits for the first to appear.
  const choices = ready.filter(w => w.mate || !waiting.some(o => o !== w && o.p.pairId === w.p.pairId && game.pendingFlakes.indexOf(o.p) < game.pendingFlakes.indexOf(w.p)));
  return choices.length ? choices[Math.floor(game.random() * choices.length)].p : null;
}

// A random column (spot along the top) where the new flake stays clear of the flakes already falling there,
// all the way down, even if it falls a little faster than they do. The page sets game.columns to the number
// of columns that fit on the screen; without a page, every flake slot gets its own column.
function pickCell(game, now, lifetimeMs) {
  const columns = Math.max(1, game.columns || game.pairCount * 2);
  const room = column => Math.min(1, ...game.flakes.filter(f => f.cell === column).map(f => {
    const end = Math.min(f.bornAt + f.lifetimeMs, now + lifetimeMs);
    const aheadNow = (now - f.bornAt) / f.lifetimeMs;
    const aheadAtEnd = (end - f.bornAt) / f.lifetimeMs - (end - now) / lifetimeMs;
    return Math.min(aheadNow, aheadAtEnd);
  }));
  const all = Array.from({ length: columns }, (_, i) => i);
  const clear = all.filter(c => room(c) >= (game.clearance ?? CLEARANCE));
  return clear.length ? clear[Math.floor(game.random() * clear.length)] : null; // null: wait for a column to clear
}

function spawnNextFlake(game, bornAt, { startersOnly = false } = {}) {
  while (canQueuePair(game) && queuePair(game));
  const pending = pickPending(game, bornAt, startersOnly);
  if (!pending) return false;
  const occupied = new Set(game.flakes.map(f => f.slot));
  const freeSlots = Array.from({ length: game.pairCount * 2 }, (_, i) => i).filter(i => !occupied.has(i));
  if (!freeSlots.length) return false;
  const mate = mateOf(game, pending);
  const lifetimeMs = game.fallMs;
  const cell = pickCell(game, bornAt, lifetimeMs);
  if (cell === null) { game.waitingForColumn = true; return false; } // a narrow screen: try again shortly
  game.waitingForColumn = false;
  const slot = freeSlots[Math.floor(game.random() * freeSlots.length)];
  game.pendingFlakes.splice(game.pendingFlakes.indexOf(pending), 1);
  if (!mate) { // this is a pair's first flake: give its partner a random earliest arrival, 0.6–1.2 s later
    const partner = game.pendingFlakes.find(p => p.pairId === pending.pairId);
    if (partner) partner.notBefore = bornAt + PAIR_GAP_MIN_MS + game.random() * (PAIR_GAP_MAX_MS - PAIR_GAP_MIN_MS - 300);
  }
  game.flakes.push({
    ...pending, slot, cell, bornAt, lifetimeMs,
    fallRow: Math.floor(slot / game.pairCount),
    fallJitter: (slot % game.pairCount * 0.61803398875) % 1,
    driftPhase: slot * 2.399963 + game.random() * Math.PI * 2,
    driftRate: 0.0004 + game.random() * 0.00025,
  });
  if (game.isCovered?.(game.flakes.at(-1))) { // the new flake appeared on top of the pile
    game.status = 'lost'; game.selected = null; game.nextSpawnAt = null;
    log(game, { type: 'covered', message: 'The snow reached the top: a new flake landed right on the pile.' });
  }
  return true;
}

// With a screen attached (game.isCovered set), the window is covered only when a new flake appears on the pile.
// Without one (as in simple tests), the pile counts as covered at DRIFT_LIMIT flakes.
function settle(game, flakes) {
  for (const flake of flakes) {
    if (!game.isCovered && game.pile.length === DRIFT_LIMIT) break;
    game.pile.push({ ...flake, settledId: ++game.nextSettledId });
  }
  if (!game.isCovered && game.pile.length === DRIFT_LIMIT) { game.status = 'lost'; game.selected = null; }
}

// With a screen attached (game.meltLayer set), melting removes the bottom layer of snow the screen names;
// the screen lets the rest settle down. Without one, it removes the most recent flakes.
function melt(game, count) {
  if (game.meltLayer) {
    const ids = new Set(game.meltLayer());
    const before = game.pile.length;
    game.pile = game.pile.filter(f => !ids.has(f.settledId));
    return before - game.pile.length;
  }
  const removed = Math.min(count, game.pile.length);
  game.pile.splice(game.pile.length - removed, removed);
  return removed;
}

function expirePairs(game, deadline) {
  const landed = game.flakes.filter(f => f.bornAt + f.lifetimeMs <= deadline).sort((a, b) => a.bornAt - b.bornAt);
  for (const flake of landed) {
    if (!game.flakes.includes(flake)) continue;
    game.flakes = game.flakes.filter(f => f !== flake);
    if (flake.missed) { settle(game, [flake]); } // the partner of a missed pair finishes its fall
    else {
      const partners = game.flakes.filter(f => f.pairId === flake.pairId);
      const waiting = game.pendingFlakes.filter(f => f.pairId === flake.pairId);
      game.pendingFlakes = game.pendingFlakes.filter(f => f.pairId !== flake.pairId);
      if ([flake, ...partners].some(f => f.id === game.selected)) game.selected = null;
      for (const p of partners) p.missed = true; // dims and keeps falling; it can no longer be chosen
      game.missed += 1 + partners.length + waiting.length;
      game.streak = 0;
      game.cleanRun = 0;
      log(game, { type: 'missed', message: `Missed pair: ${flake.connection}` });
      settle(game, [flake, ...waiting]);
    }
    if (game.status === 'lost') break;
  }
  if (game.status === 'playing') scheduleNextSpawn(game, deadline);
}

export function advanceDrift(game, now) {
  if (game.status !== 'playing') return false;
  const elapsed = game.elapsedMs + Math.max(0, now - game.lastAt);
  game.lastAt = Math.max(now, game.lastAt);
  while (game.status === 'playing') {
    const expiryAt = Math.min(Infinity, ...game.flakes.map(f => f.bornAt + f.lifetimeMs));
    const spawnAt = game.nextSpawnAt ?? Infinity;
    const eventAt = Math.min(expiryAt, spawnAt);
    if (eventAt > elapsed + 1e-6) break;
    game.elapsedMs = eventAt;
    if (expiryAt <= spawnAt) expirePairs(game, expiryAt);
    else {
      game.nextSpawnAt = null;
      spawnNextFlake(game, spawnAt);
      scheduleNextSpawn(game, spawnAt);
    }
  }
  if (game.status === 'playing') game.elapsedMs = elapsed;
  return true;
}

export function chooseFlake(game, id, now) {
  advanceDrift(game, now);
  if (game.status !== 'playing') return { type: 'ignored' };
  const flake = game.flakes.find(f => f.id === id && !f.missed);
  if (!flake) return { type: 'ignored' };
  if (game.selected === id) { game.selected = null; return { type: 'deselected' }; }
  const first = game.flakes.find(f => f.id === game.selected);
  if (!first) { game.selected = id; return { type: 'selected' }; }
  game.selected = null;
  if (first.value !== flake.value) {
    game.wrong++;
    game.streak = 0; // no snow penalty: a wrong pair costs the streak, and time
    game.cleanRun = 0;
    const message = `${first.label} and ${flake.label} are not equal. ${first.connection} ${flake.connection}`;
    log(game, { type: 'wrong', message });
    return { type: 'wrong', message };
  }
  game.matched++;
  updateDifficulty(game);
  game.streak++;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const message = first.connection;
  // Every MELT_RUN clean matches in a row melt one layer of snow; then the count starts over.
  game.cleanRun++;
  const layerMelted = game.cleanRun === MELT_RUN;
  const melted = layerMelted ? melt(game, 4) : 0;
  if (layerMelted) game.cleanRun = 0;
  game.meltedTotal += melted;
  log(game, { type: 'matched', message, melted });
  game.flakes = game.flakes.filter(f => f.pairId !== first.pairId);
  game.pendingFlakes = game.pendingFlakes.filter(f => f.pairId !== first.pairId);
  if (!game.endless && game.matched === MATCH_GOAL) {
    game.status = 'won';
    game.nextSpawnAt = null;
  } else scheduleNextSpawn(game, game.elapsedMs);
  return { type: 'matched', message, melted, layerMelted };
}

export function pauseDrift(game, now) {
  advanceDrift(game, now);
  if (game.status !== 'playing') return false;
  game.status = 'paused';
  return true;
}

export function resumeDrift(game, now) {
  if (game.status !== 'paused') return false;
  game.lastAt = now;
  game.status = 'playing';
  return true;
}
