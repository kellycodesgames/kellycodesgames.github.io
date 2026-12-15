import { describe, expect, it } from 'vitest';
import { createShift, submit, nextTicket, tick, summary, TIPS, RUSH, TICKETS_PER_STATION } from './shift.js';

const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lhs = step => step.factors.map((f, i) => (i < step.negatives ? `(−${f})` : `${f}`)).join(' × ');
const rightText = step => (step.kind === 'equation' ? `${lhs(step)} = ${step.answer}` : String(step.answer));
const wrongText = step => (step.kind === 'equation' ? `${lhs(step)} = ${step.answer + 1}` : String(step.answer + 1));

function answerTicket(state, right = true) {
  let result;
  for (const step of state.ticket.steps) result = submit(state, right ? rightText(step) : wrongText(step));
  while (!right && !state.done) result = submit(state, wrongText(state.ticket.steps[state.stepIndex]));
  return result;
}

describe('a full shift', () => {
  it('runs 6 tickets at each station in order, getting harder within each station', () => {
    const state = createShift({ mode: 'shift', random: seeded(3) });
    const seen = [];
    while (state.status === 'playing') {
      seen.push([state.ticket.station, state.ticket.tier]);
      answerTicket(state);
      nextTicket(state);
    }
    expect(seen).toHaveLength(18);
    expect(seen.map(s => s[0])).toEqual([...Array(6).fill('orders'), ...Array(6).fill('register'), ...Array(6).fill('packing')]);
    expect(seen.map(s => s[1])).toEqual(Array(3).fill([0, 0, 1, 1, 2, 2]).flat());
    expect(TICKETS_PER_STATION).toBe(6);
  });

  it('earns a tip for each ticket answered right the first time', () => {
    const state = createShift({ mode: 'shift', random: seeded(5) });
    while (state.status === 'playing') { answerTicket(state); nextTicket(state); }
    const result = summary(state);
    expect(result.balance).toBe(6 * (TIPS.orders + TIPS.register + TIPS.packing));
    expect(result.stations.map(s => [s.id, s.right, s.total])).toEqual([['orders', 6, 6], ['register', 6, 6], ['packing', 6, 6]]);
    expect(result.practiceNext).toBeNull();
  });

  it('suggests the skill with the most misses', () => {
    const state = createShift({ mode: 'shift', random: seeded(8) });
    while (state.status === 'playing') {
      answerTicket(state, state.ticket.station !== 'register' || state.ticket.tier < 2);
      nextTicket(state);
    }
    const result = summary(state);
    expect(result.stations.find(s => s.id === 'register')).toMatchObject({ right: 4, total: 6 });
    expect(['Discount, then tax', 'Percent change', 'Adding sales tax', 'Total with a tip']).toContain(result.practiceNext);
    expect(result.best).toBe('orders');
    expect(result.practiceStation).toBe('register'); // the suggestion and its button point to the same station
  });
});

describe('Morning Orders: one complete equation', () => {
  it('a right equation finishes the ticket and earns a tip', () => {
    const state = createShift({ mode: 'practice', station: 'orders', random: seeded(2) });
    expect(state.ticket.steps).toHaveLength(1);
    expect(submit(state, rightText(state.ticket.steps[0]))).toMatchObject({ type: 'correct', done: true, earned: TIPS.orders });
  });

  it('a wrong setup says what is off and shows a right equation', () => {
    const s0 = createShift({ mode: 'practice', station: 'orders', random: seeded(2) });
    const step = s0.ticket.steps[0];
    const result = submit(s0, `${step.factors[0] + 1} × ${step.factors[1]} = 1`); // wrong numbers in the setup
    expect(result).toMatchObject({ type: 'wrong', done: true, earned: 0 });
    expect(result.message.length).toBeGreaterThan(10);
    expect(result.correct).toBe(s0.ticket.equation);
  });

  it('a right setup with a wrong result points at the result', () => {
    const state = createShift({ mode: 'practice', station: 'orders', random: seeded(2) });
    const result = submit(state, wrongText(state.ticket.steps[0]));
    expect(result).toMatchObject({ type: 'wrong', done: true });
    expect(result.message).toMatch(/is −?\$?[\d.]+, not/);
  });

  it('gives a hint without penalty for an incomplete equation', () => {
    const state = createShift({ mode: 'practice', station: 'orders', random: seeded(2) });
    const step = state.ticket.steps[0];
    for (const text of ['', 'twelve', lhs(step), String(step.answer), `${lhs(step)} =`]) {
      const result = submit(state, text);
      expect(result.type).toBe('hint');
      expect(result.message.length).toBeGreaterThan(5);
    }
    expect(submit(state, rightText(step)).type).toBe('correct');
  });

  it('accepts money typed with a minus sign and a dollar sign', () => {
    let state;
    for (let seed = 1; seed < 400; seed++) {
      state = createShift({ mode: 'practice', station: 'orders', random: seeded(seed) });
      while (state.status === 'playing' && state.ticket.steps[0].unit !== 'money') { answerTicket(state); nextTicket(state); }
      if (state.status === 'playing') break;
    }
    const step = state.ticket.steps[0];
    const money = `${step.answer < 0 ? '−' : ''}$${Math.abs(step.answer).toFixed(2)}`;
    expect(submit(state, `${lhs({ ...step, factors: step.factors.map((f, i) => (i === step.factors.length - 1 ? `$${f.toFixed(2)}` : f)) })} = ${money}`).type).toBe('correct');
  });
});

describe('answers and pacing', () => {
  it('a hint for something that is not a number; a wrong number ends the ticket with the explanation', () => {
    const state = createShift({ mode: 'practice', station: 'register', random: seeded(4) });
    expect(submit(state, 'twelve').type).toBe('hint');
    const result = submit(state, String(state.ticket.steps[0].answer + 1));
    expect(result).toMatchObject({ type: 'wrong', done: true, earned: 0 });
    expect(result.explain).toBe(state.ticket.explain);
    expect(submit(state, String(state.ticket.steps[0].answer)).type).toBe('ignored'); // already done
    nextTicket(state);
    expect(state.number).toBe(2);
  });

  it('practice mode: 6 tickets from one station, getting harder', () => {
    const state = createShift({ mode: 'practice', station: 'register', random: seeded(6) });
    const tiers = [];
    while (state.status === 'playing') { expect(state.ticket.station).toBe('register'); tiers.push(state.ticket.tier); answerTicket(state); nextTicket(state); }
    expect(tiers).toEqual([0, 0, 1, 1, 2, 2]);
  });
});

describe('Holiday Rush', () => {
  it('mixes all three stations and difficulty levels, leaning harder as tickets are served', () => {
    const state = createShift({ mode: 'rush', random: seeded(9) });
    const stations = new Set(), tiers = [];
    for (let i = 0; i < 24; i++) { stations.add(state.ticket.station); tiers.push(state.ticket.tier); answerTicket(state); nextTicket(state); }
    expect([...stations].sort()).toEqual(['orders', 'packing', 'register']);
    expect(new Set(tiers.slice(0, 8)).size).toBeGreaterThan(1);
    const early = [], late = [];
    for (let seed = 1; seed <= 40; seed++) {
      const s = createShift({ mode: 'rush', random: seeded(seed) });
      for (let i = 0; i < 24; i++) { (i < 6 ? early : i >= 18 ? late : []).push(s.ticket.tier); s.done = true; nextTicket(s); }
    }
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    expect([...new Set(early)].sort()).toEqual([0, 1, 2]);
    expect([...new Set(late)].sort()).toEqual([0, 1, 2]);
    expect(mean(late) - mean(early)).toBeGreaterThan(0.5);
    expect(state.status).toBe('playing');
    expect(summary(state).served).toBe(24);
    expect(summary(state).bestStreak).toBe(24);
  });

  it('the timer shortens as the rush builds, but never below the minimum', () => {
    const state = createShift({ mode: 'rush', random: seeded(9) });
    const limits = [];
    for (let i = 0; i < 20; i++) { limits.push(state.timeLimitMs); answerTicket(state); nextTicket(state); }
    expect(limits[0]).toBe(RUSH.startMs);
    expect(limits[5]).toBeLessThan(limits[0]);
    expect(Math.min(...limits)).toBeGreaterThanOrEqual(RUSH.minMs);
    expect(limits.at(-1)).toBe(RUSH.minMs);
  });

  it('running out of time or a wrong answer costs a life; three misses end the rush', () => {
    const state = createShift({ mode: 'rush', random: seeded(9) });
    answerTicket(state); nextTicket(state);
    expect(state.streak).toBe(1);
    expect(tick(state, state.timeLimitMs - 1)).toBeNull();
    const timeout = tick(state, 5);
    expect(timeout).toMatchObject({ type: 'timeout', done: true });
    expect(state.lives).toBe(RUSH.lives - 1);
    expect(state.streak).toBe(0);
    nextTicket(state);
    answerTicket(state, false); nextTicket(state);
    answerTicket(state, false);
    expect(state.lives).toBe(0);
    expect(nextTicket(state)).toMatchObject({ finished: true });
    expect(state.status).toBe('done');
    expect(summary(state)).toMatchObject({ served: 1, bestStreak: 1 });
  });

  it('a wrong multiple-choice pick says which mistake it was', () => {
    let checked = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const state = createShift({ mode: 'rush', random: seeded(seed) });
      for (let i = 0; i < 30 && state.ticket.station !== 'register'; i++) { state.done = true; nextTicket(state); }
      if (state.ticket.station !== 'register') continue;
      const answer = state.ticket.steps[0].answer;
      const wrong = state.ticket.choices.find(c => Math.round(c.value * 100) !== Math.round(answer * 100));
      const result = submit(state, String(wrong.value));
      expect(result.type).toBe('wrong');
      expect(result.message).toBe(wrong.why);
      expect(result.picked).toBe(wrong.value);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('the clock does not run in a full shift or while a result is showing', () => {
    const shift = createShift({ mode: 'shift', random: seeded(1) });
    expect(tick(shift, 999999)).toBeNull();
    const rush = createShift({ mode: 'rush', random: seeded(1) });
    answerTicket(rush);
    expect(tick(rush, 999999)).toBeNull();
    expect(rush.lives).toBe(RUSH.lives);
  });
});

describe('Register: type the math', () => {
  it('works out what the student types and grades the result, rounded to the cent', () => {
    for (let seed = 1; seed < 200; seed++) {
      const state = createShift({ mode: 'practice', station: 'register', random: seeded(seed) });
      while (state.status === 'playing' && state.ticket.kind !== 'discount-tax') { answerTicket(state); nextTicket(state); }
      if (state.status !== 'playing') continue;
      const v = state.ticket.visual;
      expect(state.ticket.steps[0].kind).toBe('math');
      const text = `${v.price.toFixed(2)} × ${1 - v.percent / 100} × ${1 + v.taxRate / 100}`;
      expect(submit(state, text)).toMatchObject({ type: 'correct', done: true });
      return;
    }
    throw new Error('no discount-tax ticket');
  });
  it('accepts a plain number too; unreadable math gets a hint', () => {
    const state = createShift({ mode: 'practice', station: 'register', random: seeded(3) });
    expect(submit(state, '24 ×').type).toBe('hint');
    expect(submit(state, String(state.ticket.steps[0].answer)).type).toBe('correct');
  });
  it('percent answers can be typed as a percent or as the division', () => {
    for (let seed = 1; seed < 300; seed++) {
      const state = createShift({ mode: 'practice', station: 'register', random: seeded(seed) });
      while (state.status === 'playing' && state.ticket.kind !== 'percent-change') { answerTicket(state); nextTicket(state); }
      if (state.status !== 'playing') continue;
      const v = state.ticket.visual;
      expect(submit(state, `${Math.abs(v.newPrice - v.price).toFixed(2)} ÷ ${v.price.toFixed(2)}`).type).toBe('correct');
      return;
    }
    throw new Error('no percent-change ticket');
  });
  it('Holiday Rush: register tickets are multiple choice', () => {
    const state = createShift({ mode: 'rush', random: seeded(9) });
    let seen = 0;
    for (let i = 0; i < 30; i++) {
      if (state.ticket.station === 'register') {
        seen++;
        expect(state.ticket.steps[0].kind).toBe('choice');
        expect(state.ticket.choices).toHaveLength(4);
      } else expect(state.ticket.choices).toBeUndefined();
      answerTicket(state); nextTicket(state);
    }
    expect(seen).toBeGreaterThan(3);
  });
});

describe('Packing tries what the student says', () => {
  function packingTicket(kind, seed0 = 1) {
    for (let seed = seed0; seed < 400; seed++) {
      const state = createShift({ mode: 'practice', station: 'packing', random: seeded(seed) });
      while (state.status === 'playing' && state.ticket.kind !== kind) { answerTicket(state); nextTicket(state); }
      if (state.status === 'playing') return state;
    }
    throw new Error(`no ${kind} ticket`);
  }

  it('gift boxes: a number that leaves cookies over shows the leftovers and asks to try again', () => {
    const state = packingTicket('boxes');
    const g = state.ticket.steps[0].answer;
    const counts = state.ticket.visual.items.map(i => i.count);
    let n = g + 1;
    while (counts.every(c => c % n === 0)) n++;
    const result = submit(state, String(n));
    expect(result.type).toBe('retry');
    expect(result.message).toMatch(/left over/);
    expect(result.attempt.items.some(i => i.left > 0)).toBe(true);
    expect(result.attempt.items.every(i => i.per * n + i.left === i.count)).toBe(true);
    expect(state.done).toBe(false);
    const second = submit(state, String(g));
    expect(second).toMatchObject({ type: 'correct', done: true, earned: 0 });
    expect(second.attempt.items.every(i => i.left === 0)).toBe(true);
  });

  it('gift boxes: a number that works but is not the greatest asks for more boxes', () => {
    for (let seed = 1; seed < 400; seed++) {
      const state = packingTicket('boxes', seed);
      const g = state.ticket.steps[0].answer;
      const smaller = [2, 3, 4, 5, 6].find(d => d < g && g % d === 0);
      if (!smaller) continue;
      const result = submit(state, String(smaller));
      expect(result.type).toBe('retry');
      expect(result.message).toMatch(/more boxes/);
      return;
    }
    throw new Error('no ticket with a smaller common factor');
  });

  it('after 3 tries, the answer is shown', () => {
    const state = packingTicket('boxes');
    const wrong = String(state.ticket.steps[0].answer + 100);
    expect(submit(state, wrong).type).toBe('retry');
    expect(submit(state, wrong).type).toBe('retry');
    expect(submit(state, wrong)).toMatchObject({ type: 'wrong', done: true });
  });

  it('decorating line: a cookie without every decoration, or a later one, asks to try again; the belt runs to that cookie', () => {
    const state = packingTicket('belt');
    const l = state.ticket.steps[0].answer;
    const every = state.ticket.visual.every;
    let n = l - 1;
    while (n > 0 && every.every(e => n % e === 0)) n--;
    const result = submit(state, String(n));
    expect(result).toMatchObject({ type: 'retry', attempt: { kind: 'belt', upTo: n } });
    expect(result.message).toMatch(new RegExp(`Cookie ${n}`));
    const later = submit(state, String(2 * l));
    expect(later.type).toBe('retry');
    expect(later.message).toMatch(/earlier/);
    expect(submit(state, String(l))).toMatchObject({ type: 'correct', attempt: { kind: 'belt', upTo: l } });
  });

  it('restocking: a number the packs cannot make asks to try again', () => {
    const state = packingTicket('restock');
    const l = state.ticket.steps[0].answer;
    const result = submit(state, String(l + 1));
    expect(result.type).toBe('retry');
    expect(result.message).toMatch(/packs/);
  });

  it('counting on the line runs the whole belt, with one try', () => {
    const state = packingTicket('belt-count');
    const result = submit(state, String(state.ticket.steps[0].answer + 1));
    expect(result).toMatchObject({ type: 'wrong', done: true, attempt: { kind: 'belt', upTo: state.ticket.visual.total } });
  });
});
