// A bakery shift: a full shift (3 stations × 6 tickets), practice at one station, or Holiday Rush.
import { checkEquation, evaluateExpression, parseNumber } from './numbers.js';
import { makeTicket, tierFor, STATIONS, registerChoices } from './tickets.js';

export const TICKETS_PER_STATION = 6;
/** Tip (in cents) for each ticket answered right the first time. */
export const TIPS = { orders: 100, register: 150, packing: 125 };
export const MAX_TRIES = 3;
export const RUSH = { lives: 3, startMs: 45000, minMs: 20000, stepMs: 2000 };

const STATION_IDS = STATIONS.map(s => s.id);

export function createShift({ mode = 'shift', station = 'orders', random = Math.random } = {}) {
  const state = {
    mode, random, status: 'playing',
    number: 0, ticket: null, stepIndex: 0, clean: true, done: false,
    balance: 0, results: Object.fromEntries(STATION_IDS.map(id => [id, { right: 0, total: 0 }])),
    misses: new Map(), marks: [], streak: 0, bestStreak: 0, served: 0,
    lives: RUSH.lives, timeLimitMs: 0, timeLeftMs: 0,
    practiceStation: station,
  };
  deal(state);
  return state;
}

function plan(state) {
  const i = state.number; // 0-based index of the ticket being dealt
  if (state.mode === 'shift') {
    if (i >= TICKETS_PER_STATION * STATION_IDS.length) return null;
    return { station: STATION_IDS[Math.floor(i / TICKETS_PER_STATION)], tier: tierFor(i % TICKETS_PER_STATION, TICKETS_PER_STATION) };
  }
  if (state.mode === 'practice') {
    if (i >= TICKETS_PER_STATION) return null;
    return { station: state.practiceStation, tier: tierFor(i, TICKETS_PER_STATION) };
  }
  // Holiday Rush: any station, any level. Early tickets lean easy, later ones lean hard.
  const t = Math.min(1, i / 16);
  const weights = [3 - 2.5 * t, 2, 0.5 + 2.5 * t];
  let r = state.random() * weights.reduce((a, b) => a + b, 0), tier = 0;
  while (r >= weights[tier] && tier < 2) r -= weights[tier++];
  return { station: STATION_IDS[Math.floor(state.random() * STATION_IDS.length)], tier };
}

function deal(state) {
  const next = plan(state);
  if (!next) { state.status = 'done'; state.ticket = null; return false; }
  state.ticket = makeTicket(next.station, next.tier, state.random);
  if (state.mode === 'rush' && next.station === 'register') {
    // Holiday Rush: the register is multiple choice
    state.ticket.steps = [{ ...state.ticket.steps[0], kind: 'choice', prompt: 'Pick the answer.' }];
    state.ticket.choices = registerChoices(state.ticket, state.random);
  }
  state.number += 1;
  state.stepIndex = 0;
  state.tries = 0;
  state.clean = true;
  state.done = false;
  if (state.mode === 'rush') {
    state.timeLimitMs = Math.max(RUSH.minMs, RUSH.startMs - (state.number - 1) * RUSH.stepMs);
    state.timeLeftMs = state.timeLimitMs;
  }
  return true;
}

const EQUATION_HINTS = {
  empty: 'Type the whole equation, like (−2) × 5 = −10.',
  unreadable: 'Use numbers, ×, −, parentheses and one = sign, like (−2) × 5 = −10.',
  'no-equals': 'Write the whole equation: the multiplication, an = sign and the result, like (−2) × 5 = −10.',
  'no-result': 'Finish the equation: what does the multiplication equal?',
  'single-number': 'Put the multiplication on one side, like (−2) × 5 = −10.',
  'not-product': 'Write the situation as a multiplication (×), like (−2) × 5 = −10.',
};
const signed = (value, unit) => `${value < 0 ? '−' : ''}${unit === 'money' ? `$${Math.abs(value).toFixed(2)}` : Math.abs(value)}`;

function sentenceMessage(reason, step) {
  if (reason === 'missing-negative') {
    return step.negatives === 2
      ? 'Not quite. There are two negatives here: the cancellation (it took cookies away) and the undo (it takes the take-away away).'
      : 'Not quite. Something here takes away, so one factor should be negative.';
  }
  if (reason === 'extra-negative') {
    return step.negatives === 0
      ? 'Not quite. New orders add cookies, so no factor is negative.'
      : 'Not quite. Only one thing takes away here, so use one negative factor.';
  }
  return 'Not quite. Use the numbers from the ticket.';
}

const sameAnswer = (value, step) => {
  if (step.unit === 'money') return Math.round(value * 100 + 1e-6) === Math.round(step.answer * 100);
  if (step.unit === 'percent') return Math.abs(value - step.answer) < 0.05 || Math.abs(value * 100 - step.answer) < 0.05;
  return Math.abs(value - step.answer) < 1e-9;
};

// ---------- Packing: try what the student says ----------
const RETRY_KINDS = new Set(['boxes', 'trays', 'restock', 'belt']);
const listText = list => (list.length <= 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

function tryPacking(ticket, n) {
  const v = ticket.visual, g = ticket.steps[0].answer;
  const unit = ticket.kind === 'trays' ? 'tray' : 'box', units = ticket.kind === 'trays' ? 'trays' : 'boxes';
  const items = v.items.map(i => ({ name: i.name, cookie: i.cookie, count: i.count, per: Math.floor(i.count / n), left: i.count % n }));
  const attempt = { kind: 'pack', n, items };
  if (n === g) return { ok: true, attempt };
  const short = items.filter(i => i.per === 0);
  if (short.length) return { ok: false, attempt, message: `There aren’t enough ${listText(short.map(i => i.name))} to put one in each of ${n} ${units}. Try again.` };
  const left = items.filter(i => i.left > 0);
  if (left.length) return { ok: false, attempt, message: `Packing ${n} ${units} leaves ${listText(left.map(i => `${i.left} ${i.name}`))} left over. Try again.` };
  return { ok: false, attempt, message: `That works: ${n} matching ${units} with nothing left over. But you can make more ${units}. Try again.` };
}

function tryRestock(ticket, n) {
  const v = ticket.visual, l = ticket.steps[0].answer;
  const packs = v.every.map((size, i) => ({ name: v.supplies[i], size, packs: n / size }));
  const attempt = { kind: 'restock', n, packs };
  if (n === l) return { ok: true, attempt };
  const uneven = packs.filter(p => !Number.isInteger(p.packs));
  if (uneven.length) return { ok: false, attempt, message: `You can’t buy exactly ${n} ${uneven[0].name.toLowerCase()} in packs of ${uneven[0].size}: ${Math.floor(n / uneven[0].size)} packs make ${Math.floor(n / uneven[0].size) * uneven[0].size}. Try again.` };
  return { ok: false, attempt, message: `That works: ${packs.map(p => `${p.packs} packs of ${p.size}`).join(' and ')}. But you can buy fewer of each. Try again.` };
}

function tryBelt(ticket, n) {
  const v = ticket.visual, answer = ticket.steps[0].answer;
  if (ticket.kind === 'belt-count') return { ok: n === answer, attempt: { kind: 'belt', upTo: v.total }, message: `The line ran all ${v.total} cookies: ${answer} got every decoration.` };
  const attempt = { kind: 'belt', upTo: Math.min(n, answer * 4) };
  if (n === answer) return { ok: true, attempt };
  const got = v.every.map((e, i) => (n % e === 0 ? v.decorations[i] : null)).filter(Boolean);
  if (got.length === v.every.length) return { ok: false, attempt, message: `Cookie ${n} gets every decoration, but an earlier cookie got them first. Try again.` };
  return { ok: false, attempt, message: `Cookie ${n} gets ${got.length ? `only ${listText(got)}` : 'no decorations'}. Try again.` };
}

const ATTEMPTS = { boxes: tryPacking, trays: tryPacking, restock: tryRestock, belt: tryBelt, 'belt-count': tryBelt };

/** Checks a typed answer for the current step. */
export function submit(state, text) {
  if (state.status !== 'playing' || state.done) return { type: 'ignored' };
  const ticket = state.ticket;
  const step = ticket.steps[state.stepIndex];

  if (step.kind === 'equation') {
    const check = checkEquation(step, text);
    if (EQUATION_HINTS[check.reason]) return { type: 'hint', step: 'equation', message: EQUATION_HINTS[check.reason] };
    if (check.ok) return finish(state, 'correct');
    state.clean = false;
    const message = check.reason === 'wrong-result'
      ? `Your setup is right, but ${ticket.equation.split(' = ')[0]} is ${signed(check.value, step.unit)}, not ${String(text).split('=').map(t => t.trim()).find(t => !/[×x*(]/.test(t)) ?? 'that'}.`
      : sentenceMessage(check.reason, step);
    return { ...finish(state, 'wrong'), message, correct: ticket.equation };
  }

  if (step.kind === 'math') {
    const result = evaluateExpression(text);
    if (result.error) return { type: 'hint', step: 'math', message: result.error === 'empty' ? 'Type the answer, or the math to work it out, like 24 × 0.75.' : 'The register can’t read that. Use numbers, + − × ÷, parentheses and %, like 24 × 0.75.' };
    const right = sameAnswer(result.value, step);
    if (!right) state.clean = false;
    return finish(state, right ? 'correct' : 'wrong');
  }

  if (step.kind === 'choice') {
    const value = Number(text);
    const right = sameAnswer(value, step);
    if (right) return finish(state, 'correct');
    state.clean = false;
    const choice = ticket.choices.find(c => Math.round(c.value * 100) === Math.round(value * 100));
    return { ...finish(state, 'wrong'), picked: value, message: choice?.why };
  }

  const value = parseNumber(text);
  const attemptOf = ATTEMPTS[ticket.kind];
  if (attemptOf && !Number.isNaN(value)) {
    if (!Number.isInteger(value) || value <= 0) return { type: 'hint', step: 'number', message: 'Type a whole number, like 6.' };
    const { ok, message, attempt } = attemptOf(ticket, value);
    if (ok) return { ...finish(state, 'correct'), attempt };
    state.clean = false;
    state.tries += 1;
    if (RETRY_KINDS.has(ticket.kind) && state.tries < MAX_TRIES) return { type: 'retry', step: 'number', done: false, message, attempt, triesLeft: MAX_TRIES - state.tries };
    return { ...finish(state, 'wrong'), message, attempt };
  }
  if (Number.isNaN(value)) {
    return { type: 'hint', step: 'number', message: step.unit === 'money' ? 'Type an amount of money, like 12.50 or −12.50.' : 'Type a number, like 24 or −36.' };
  }
  const right = sameAnswer(value, step);
  if (!right) state.clean = false;
  return finish(state, right ? 'correct' : 'wrong');
}

function finish(state, type) {
  const ticket = state.ticket;
  const right = type === 'correct' && state.clean;
  state.done = true;
  const result = state.results[ticket.station];
  result.total += 1;
  let earned = 0;
  state.marks.push(right ? 'right' : 'wrong');
  if (right) {
    result.right += 1;
    earned = TIPS[ticket.station];
    state.balance += earned;
    state.served += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
  } else {
    const miss = state.misses.get(ticket.skill) ?? { count: 0, station: ticket.station };
    miss.count += 1;
    state.misses.set(ticket.skill, miss);
    state.streak = 0;
    if (state.mode === 'rush') state.lives -= 1;
  }
  return { type, step: ticket.steps.at(-1).kind, done: true, earned, explain: ticket.explain, answer: ticket.steps.at(-1).answer };
}

/** Moves on to the next ticket. Returns { finished, stationChanged }. */
export function nextTicket(state) {
  if (state.status !== 'playing') return { finished: true };
  if (!state.done) return { finished: false, stationChanged: false };
  const before = state.ticket.station;
  if (state.mode === 'rush' && state.lives <= 0) { state.status = 'done'; state.ticket = null; return { finished: true }; }
  if (!deal(state)) return { finished: true };
  return { finished: false, stationChanged: state.mode === 'shift' && state.ticket.station !== before };
}

/** Holiday Rush clock. Returns a timeout result when time runs out, otherwise null. */
export function tick(state, ms) {
  if (state.mode !== 'rush' || state.status !== 'playing' || state.done) return null;
  state.timeLeftMs = Math.max(0, state.timeLeftMs - ms);
  if (state.timeLeftMs > 0) return null;
  state.clean = false;
  return { ...finish(state, 'timeout'), type: 'timeout' };
}

export function summary(state) {
  const stations = STATIONS.map(s => ({ ...s, ...state.results[s.id] })).filter(s => s.total > 0);
  let best = null, bestRate = -1;
  for (const s of stations) if (s.right / s.total > bestRate) { best = s.id; bestRate = s.right / s.total; }
  // The most-missed skill; ties go to the station with the lowest score.
  const rate = id => state.results[id].right / Math.max(1, state.results[id].total);
  const ranked = [...state.misses].sort((a, b) => b[1].count - a[1].count || rate(a[1].station) - rate(b[1].station));
  const practiceNext = ranked[0]?.[0] ?? null;
  const practiceStation = ranked[0]?.[1].station ?? null;
  return { mode: state.mode, balance: state.balance, stations, best, practiceNext, practiceStation, served: state.served, bestStreak: state.bestStreak };
}
