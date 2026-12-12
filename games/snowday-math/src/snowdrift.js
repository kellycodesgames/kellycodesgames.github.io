import { questionPool } from './game.js';

export const DRIFT_LIMIT = 18;
export const MATCH_GOAL = 12;
export const FALL_MS = 14000;
export const HISTORY_LIMIT = 100;

export function createDrift({ range = 12, endless = false, random = Math.random, now = 0 } = {}) {
  const game = { status: 'playing', endless, flakes: [], pile: [], selected: null,
    get drift() { return this.pile.length; },
    matched: 0, wrong: 0, missed: 0, streak: 0, bestStreak: 0, bonusCleared: 0,
    history: [], eventCount: 0, elapsedMs: 0, lastAt: now, range,
    pool: questionPool(endless ? 30 : range), random, nextId: 0, nextSettledId: 0, wave: 0,
    level: 1, maxBase: range, fallMs: FALL_MS, pairCount: 3 };
  spawnWave(game);
  return game;
}

function log(game, event) {
  game.eventCount++;
  game.history.push(event);
  if (game.history.length > HISTORY_LIMIT) game.history.shift();
}

function spawnWave(game) {
  if (game.endless) {
    game.level = Math.min(8, 1 + Math.floor(game.matched / 5));
    game.maxBase = Math.min(30, game.level * 5);
    game.fallMs = Math.max(6500, 24000 - (game.level - 1) * 2500);
    game.pairCount = Math.min(4, 2 + Math.floor((game.level - 1) / 2));
  }
  const slots = Array.from({ length: game.pairCount * 2 }, (_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(game.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  game.wave++;
  for (let i = 0; i < game.pairCount; i++) spawnPair(game, slots.slice(i * 2, i * 2 + 2), game.elapsedMs - i * 50);
}

function spawnPair(game, slots, bornAt) {
  const activeValues = new Set(game.flakes.map(f => f.value));
  const choices = game.pool.filter(q => q.base <= game.maxBase && !activeValues.has(q.answer));
  const question = choices[Math.floor(game.random() * choices.length)];
  const pairId = ++game.nextId;
  const labels = game.random() < 0.5 ? [question.prompt, String(question.answer)] : [String(question.answer), question.prompt];
  slots.forEach((slot, index) => game.flakes.push({
    id: `${pairId}-${index}`, pairId, slot, label: labels[index], value: question.answer, base: question.base,
    style: Math.floor(game.random() * 12), bornAt, lifetimeMs: game.fallMs,
    connection: `${question.prompt} = ${question.answer}. ${question.explanation}`,
  }));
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

export function advanceDrift(game, now) {
  if (game.status !== 'playing') return false;
  game.elapsedMs += Math.max(0, now - game.lastAt);
  game.lastAt = Math.max(now, game.lastAt);
  const expiredPairs = [...new Set(game.flakes.filter(f => game.elapsedMs - f.bornAt >= f.lifetimeMs).map(f => f.pairId))];
  for (const pairId of expiredPairs) {
    const pair = game.flakes.filter(f => f.pairId === pairId);
    game.flakes = game.flakes.filter(f => f.pairId !== pairId);
    if (pair.some(f => f.id === game.selected)) game.selected = null;
    game.missed += pair.length;
    game.streak = 0;
    log(game, { type: 'missed', message: `Missed pair: ${pair[0].connection}` });
    settle(game, pair);
    if (game.status === 'lost') break;
  }
  if (game.status === 'playing' && game.flakes.length === 0) spawnWave(game);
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
  game.streak++;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const message = first.connection;
  const melted = melt(game, 1);
  const streakBonus = game.streak % 5 === 0;
  const bonus = streakBonus ? melt(game, 4) : 0;
  game.bonusCleared += bonus;
  log(game, { type: 'matched', message, bonus });
  game.flakes = game.flakes.filter(f => f.pairId !== first.pairId);
  if (!game.endless && game.matched === MATCH_GOAL) game.status = 'won';
  else if (game.flakes.length === 0) spawnWave(game);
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
