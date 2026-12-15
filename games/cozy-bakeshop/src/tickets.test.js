import { describe, expect, it } from 'vitest';
import { makeTicket, tierFor, STATIONS, TAX_RATES, registerChoices } from './tickets.js';
import { gcd, lcm, percentOfCents } from './numbers.js';

const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (station, tier, count = 400, seed = 11) => {
  const random = seeded(seed + tier * 101 + station.length);
  return Array.from({ length: count }, () => makeTicket(station, tier, random));
};
const cents = dollars => Math.round(dollars * 100);

describe('the ramp through each station', () => {
  it('tickets 1–2 are tier 0 (grade 6), 3–4 tier 1, 5–6 tier 2 (grade 7)', () => {
    expect([0, 1, 2, 3, 4, 5].map(i => tierFor(i, 6))).toEqual([0, 0, 1, 1, 2, 2]);
  });
  it('lists the three stations in order', () => {
    expect(STATIONS.map(s => s.id)).toEqual(['orders', 'register', 'packing']);
  });
});

describe('every ticket', () => {
  for (const station of ['orders', 'register', 'packing']) {
    for (const tier of [0, 1, 2]) {
      it(`${station}, tier ${tier}: has a prompt, a picture, steps with answers, an explanation and a skill name`, () => {
        for (const t of many(station, tier, 200)) {
          expect(t.station).toBe(station);
          expect(t.tier).toBe(tier);
          expect(typeof t.prompt).toBe('string');
          expect(t.prompt.length).toBeGreaterThan(20);
          expect(typeof t.question).toBe('string');
          expect(t.visual?.type).toBeDefined();
          expect(t.steps.length).toBeGreaterThan(0);
          for (const step of t.steps) expect(Number.isFinite(step.answer)).toBe(true);
          expect(t.explain.length).toBeGreaterThan(10);
          expect(t.skill.length).toBeGreaterThan(3);
        }
      });
    }
  }
});

describe('Morning Orders (signed numbers)', () => {
  it('asks for one complete equation whose factors and sign match the answer', () => {
    for (const tier of [0, 1, 2]) for (const t of many('orders', tier)) {
      expect(t.steps.map(s => s.kind)).toEqual(['equation']);
      const [eq] = t.steps;
      const product = eq.factors.reduce((a, b) => a * b, 1) * (eq.negatives % 2 ? -1 : 1);
      expect(cents(product)).toBe(cents(eq.answer));
      expect(t.equation.endsWith(`= ${eq.answer < 0 ? '−' : ''}${eq.unit === 'money' ? '$' + Math.abs(eq.answer).toFixed(2) : Math.abs(eq.answer)}`)).toBe(true);
    }
  });
  it('tickets 1–2 are new orders (+ × +), all positive', () => {
    for (const t of many('orders', 0)) {
      expect(t.kind).toBe('new-order');
      expect(t.steps[0].negatives).toBe(0);
      expect(t.steps[0].factors).toHaveLength(2);
      expect(t.steps[0].answer).toBeLessThanOrEqual(60);
    }
  });
  it('tickets 3–4 are cancellations (− × +)', () => {
    for (const t of many('orders', 1)) {
      expect(t.kind).toBe('cancel');
      expect(t.steps[0].negatives).toBe(1);
      expect(t.steps[0].factors).toHaveLength(2);
    }
  });
  it('tickets 5–6 bring in restored orders (− × −), three factors and money', () => {
    const tickets = many('orders', 2);
    expect(tickets.some(t => t.steps[0].negatives === 2 && t.steps[0].factors.length === 2)).toBe(true);
    expect(tickets.filter(t => t.steps[0].negatives === 2).length / tickets.length).toBeGreaterThan(0.4);
  });
  it('tier 2: includes three factors and money', () => {
    const tickets = many('orders', 2);
    expect(tickets.some(t => t.steps[0].factors.length === 3)).toBe(true);
    expect(tickets.some(t => t.steps[0].unit === 'money')).toBe(true);
    for (const t of tickets.filter(t => t.steps[0].unit === 'money')) {
      for (const f of t.steps[0].factors) expect([0, 25, 50, 75]).toContain(cents(f) % 100);
    }
  });
});

describe('Register (percents)', () => {
  it('only uses sales tax rates that are whole numbers or end in .25, .5 or .75', () => {
    for (const rate of TAX_RATES.flat()) expect([0, 0.25, 0.5, 0.75]).toContain(rate % 1);
    for (const tier of [1, 2]) for (const t of many('register', tier)) {
      if (t.visual.taxRate != null) expect([0, 0.25, 0.5, 0.75]).toContain(t.visual.taxRate % 1);
    }
  });
  it('tier 0 uses 10%, 20%, 25% or 50% of whole-dollar prices', () => {
    for (const t of many('register', 0)) {
      expect([10, 20, 25, 50]).toContain(t.visual.percent);
      expect(cents(t.visual.price) % 100).toBe(0);
    }
  });
  it('every money answer is in whole cents and matches the scene', () => {
    for (const tier of [0, 1, 2]) for (const t of many('register', tier)) {
      const step = t.steps[0];
      if (step.unit === 'money') expect(Math.abs(step.answer * 100 - Math.round(step.answer * 100))).toBeLessThan(1e-6);
      const v = t.visual;
      const p = cents(v.price);
      if (t.kind === 'discount-amount') expect(cents(step.answer)).toBe(percentOfCents(p, v.percent * 100));
      if (t.kind === 'sale-price') expect(cents(step.answer)).toBe(p - percentOfCents(p, v.percent * 100));
      if (t.kind === 'tip') expect(cents(step.answer)).toBe(percentOfCents(p, v.percent * 100));
      if (t.kind === 'tip-total') expect(cents(step.answer)).toBe(p + percentOfCents(p, v.percent * 100));
      if (t.kind === 'tax-total') expect(cents(step.answer)).toBe(p + percentOfCents(p, Math.round(v.taxRate * 100)));
      if (t.kind === 'discount-tax') {
        const sub = p - percentOfCents(p, v.percent * 100);
        expect(percentOfCents(p, v.percent * 100) * 10000 % (v.percent * 100)).toBe(0);
        expect(cents(step.answer)).toBe(sub + percentOfCents(sub, Math.round(v.taxRate * 100)));
      }
      if (t.kind === 'percent-change') {
        expect(Number.isInteger(step.answer)).toBe(true);
        expect(Math.abs(cents(v.newPrice) - cents(v.price)) * 100).toBe(step.answer * cents(v.price));
      }
    }
  });
  it('discounts come out to whole cents before any rounding', () => {
    for (const tier of [0, 1, 2]) for (const t of many('register', tier)) {
      if (t.visual.percent != null && /discount|sale/.test(t.kind)) expect((cents(t.visual.price) * t.visual.percent) % 100).toBe(0);
    }
  });
  it('gets harder: tier 2 has discount-then-tax and percent change', () => {
    const kinds = new Set(many('register', 2).map(t => t.kind));
    expect(kinds.has('discount-tax')).toBe(true);
    expect(kinds.has('percent-change')).toBe(true);
    expect(new Set(many('register', 0).map(t => t.kind))).toEqual(new Set(['discount-amount', 'tip']));
  });
});

describe('Packing (LCM and GCF)', () => {
  it('GCF tickets: the answer is the GCF, bigger than 1, and numbers grow by tier', () => {
    const limits = [40, 72, 120];
    for (const tier of [0, 1, 2]) for (const t of many('packing', tier).filter(t => t.visual.type === 'boxes' || t.visual.type === 'trays')) {
      const counts = t.visual.items.map(i => i.count);
      const g = gcd(...counts);
      expect(g).toBeGreaterThan(1);
      expect(Math.max(...counts)).toBeLessThanOrEqual(limits[tier]);
      if (t.kind === 'per-box') expect(t.steps[0].answer).toBe(counts.reduce((a, b) => a + b / g, 0));
      else expect(t.steps[0].answer).toBe(g);
    }
  });
  it('LCM tickets: the answer is the LCM, within each tier’s limit', () => {
    const limits = [24, 48, 72];
    for (const tier of [0, 1, 2]) for (const t of many('packing', tier).filter(t => t.visual.type === 'belt' || t.kind === 'restock')) {
      const every = t.visual.every;
      const l = lcm(...every);
      expect(l).toBeLessThanOrEqual(limits[tier]);
      expect(l).toBeGreaterThan(Math.max(...every)); // never just the bigger number
      if (t.kind === 'belt-count') expect(t.steps[0].answer).toBe(Math.floor(t.visual.total / l));
      else expect(t.steps[0].answer).toBe(l);
    }
  });
  it('mixes GCF and LCM tickets at every tier, with three types at tier 2', () => {
    for (const tier of [0, 1, 2]) {
      const types = new Set(many('packing', tier).map(t => t.visual.type));
      expect(types.has('belt')).toBe(true);
      expect(types.has('boxes')).toBe(true);
    }
    expect(many('packing', 2).some(t => (t.visual.items?.length ?? t.visual.every.length) === 3)).toBe(true);
  });
});

describe('Register multiple choice (Holiday Rush)', () => {
  it('gives 4 different positive choices, with the answer exactly once, for every kind of ticket', () => {
    const random = seeded(77);
    for (const tier of [0, 1, 2]) for (const t of many('register', tier, 300)) {
      const choices = registerChoices(t, random);
      expect(choices).toHaveLength(4);
      const values = choices.map(c => c.value);
      expect(new Set(values.map(v => Math.round(v * 100))).size).toBe(4);
      expect(values.filter(v => Math.round(v * 100) === Math.round(t.steps[0].answer * 100))).toHaveLength(1);
      expect(values.every(v => v > 0)).toBe(true);
      for (const c of choices) expect(c.text).toMatch(t.steps[0].unit === 'money' ? /^\$\d+\.\d\d$/ : /^\d+%$/);
      for (const c of choices) {
        const isRight = Math.round(c.value * 100) === Math.round(t.steps[0].answer * 100);
        if (isRight) expect(c.why).toBeUndefined();
        else expect(c.why).toMatch(/\w{3,}.*\./);
      }
    }
  });
  it('builds wrong choices from common mistakes, like forgetting the tax', () => {
    const random = seeded(5);
    const t = many('register', 2, 300).find(x => x.kind === 'discount-tax');
    const v = t.visual, price = Math.round(v.price * 100), off = price * v.percent / 100;
    const values = registerChoices(t, random).map(c => Math.round(c.value * 100));
    expect(values).toContain(price - off); // forgot the tax
  });
});
