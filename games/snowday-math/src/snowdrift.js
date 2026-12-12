import { questionPool } from './game.js';

export const DRIFT_LIMIT = 18;
export const MATCH_GOAL = 12;
export const FALL_MS = 10000;
export const HISTORY_LIMIT = 100;

export function createDrift({ range = 12, endless = false, random = Math.random, now = 0 } = {}) {
  const game = { status: 'playing', endless, flakes: [], pile: [], selected: null,
    get drift() { return this.pile.length; },
    matched: 0, wrong: 0, missed: 0, streak: 0, bestStreak: 0, bonusCleared: 0,
    history: [], eventCount: 0, elapsedMs: 0, lastAt: now, range,
    pool: questionPool(endless ? 30 : range), random, nextId: 0, nextSettledId: 0, pairsCreated: 0,
    pendingFlakes: [], nextSpawnAt: null,
    level: 1, maxBase: range, fallMs: endless ? 18000 : FALL_MS, pairCount: endless ? 2 : 3 };
  updateDifficulty(game);
  queuePair(game);
  for (let i = 0; i < 4; i++) spawnNextFlake(game, 0);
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
  game.pairCount = Math.min(3, 2 + Math.floor((game.level - 1) / 2));
}

function spawnInterval(game) {
  const pace = Math.max(0.65, Math.min(1, game.fallMs / 18000));
  return (220 + game.random() * 260) * pace;
}

function canQueuePair(game) {
  return game.flakes.length + game.pendingFlakes.length + 2 <= game.pairCount * 2;
}

function scheduleNextSpawn(game, from = game.elapsedMs) {
  if (game.nextSpawnAt !== null) return;
  if (game.pendingFlakes.length || canQueuePair(game)) game.nextSpawnAt = from + spawnInterval(game);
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

function spawnNextFlake(game, bornAt) {
  if (!game.pendingFlakes.length && (!canQueuePair(game) || !queuePair(game))) return false;
  const occupied = new Set(game.flakes.map(f => f.slot));
  const slot = Array.from({ length: game.pairCount * 2 }, (_, i) => i).find(i => !occupied.has(i));
  if (slot === undefined) return false;
  const pending = game.pendingFlakes.shift();
  game.flakes.push({
    ...pending, slot, bornAt, lifetimeMs: game.fallMs,
    fallRow: Math.floor(slot / game.pairCount),
    fallJitter: (slot % game.pairCount * 0.61803398875) % 1,
    driftPhase: slot * 2.399963 + game.random() * Math.PI * 2,
    driftRate: 0.0004 + game.random() * 0.00025,
  });
  return true;
}

function settle(game, flakes) {
  for (const flake of flakes) {
    if (game.pile.length === DRIFT_LIMIT) break;
    game.pile.push({ ...flake, settledId: ++game.nextSettledId });
  }
  if (game.pile.length === DRIFT_LIMIT) { game.status = 'lost'; game.selected = null; }
}

function melt(game, count) {
  const removed = Math.min(count, game.pile.length);
  game.pile.splice(game.pile.length - removed, removed);
  return removed;
}

function expirePairs(game, deadline) {
  const pairIds = new Set(game.flakes.filter(f => f.bornAt + f.lifetimeMs <= deadline).map(f => f.pairId));
  for (const pairId of pairIds) {
    const pair = [...game.flakes, ...game.pendingFlakes].filter(f => f.pairId === pairId);
    game.flakes = game.flakes.filter(f => f.pairId !== pairId);
    game.pendingFlakes = game.pendingFlakes.filter(f => f.pairId !== pairId);
    if (pair.some(f => f.id === game.selected)) game.selected = null;
    game.missed += pair.length;
    game.streak = 0;
    log(game, { type: 'missed', message: `Missed pair: ${pair[0].connection}` });
    settle(game, pair);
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
  const flake = game.flakes.find(f => f.id === id);
  if (!flake) return { type: 'ignored' };
  if (game.selected === id) { game.selected = null; return { type: 'deselected' }; }
  const first = game.flakes.find(f => f.id === game.selected);
  if (!first) { game.selected = id; return { type: 'selected' }; }
  game.selected = null;
  if (first.value !== flake.value) {
    game.wrong++;
    game.streak = 0;
    settle(game, [first]);
    const message = `${first.label} and ${flake.label} are not equal. ${first.connection} ${flake.connection}`;
    log(game, { type: 'wrong', message });
    return { type: 'wrong', message };
  }
  game.matched++;
  updateDifficulty(game);
  game.streak++;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const message = first.connection;
  const melted = melt(game, 1);
  const streakBonus = game.streak % 5 === 0;
  const bonus = streakBonus ? melt(game, 4) : 0;
  game.bonusCleared += bonus;
  log(game, { type: 'matched', message, bonus });
  game.flakes = game.flakes.filter(f => f.pairId !== first.pairId);
  game.pendingFlakes = game.pendingFlakes.filter(f => f.pairId !== first.pairId);
  if (!game.endless && game.matched === MATCH_GOAL) {
    game.status = 'won';
    game.nextSpawnAt = null;
  } else scheduleNextSpawn(game, game.elapsedMs);
  return { type: 'matched', message, melted, bonus, streakBonus };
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
