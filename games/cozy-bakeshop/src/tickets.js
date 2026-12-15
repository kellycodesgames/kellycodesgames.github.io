// Ticket generators for Cozy Bakeshop. Every ticket has a prompt, a question, the steps to answer
// (with answers), a worked explanation, a skill name, and data for its picture.
// Tiers: 0 = grade 6 numbers, 1 = in between, 2 = grade 7 (tickets 1–2, 3–4 and 5–6 of each station).
import { gcd, lcm, percentOfCents } from './numbers.js';

export const STATIONS = [
  { id: 'orders', name: 'Morning Orders', topic: 'signed numbers', icon: '🥣' },
  { id: 'register', name: 'Register', topic: 'percents', icon: '🧾' },
  { id: 'packing', name: 'Packing', topic: 'LCM & GCF', icon: '🎁' },
];

export const COOKIES = [
  { id: 'gingerbread', many: 'gingerbread people' },
  { id: 'snowflake', many: 'snowflake sugar cookies' },
  { id: 'peppermint', many: 'peppermint crinkles' },
  { id: 'linzer', many: 'linzer stars' },
  { id: 'candycane', many: 'candy-cane twists' },
  { id: 'shortbread', many: 'cranberry shortbread squares' },
];

const CUSTOMERS = ['The Lindens', 'The Parks', 'The Ortegas', 'Ms. Okafor’s class', 'The hockey team', 'The book club', 'The choir', 'The Nguyens', 'The chess club', 'The Snow Day crew'];
const DECORATIONS = [['sprinkles', 'sprinkles'], ['silver stars', 'a silver star'], ['red hots', 'red hots'], ['white icing', 'white icing'], ['gold sugar', 'gold sugar']];
const TRAY_DECORATIONS = ['silver stars', 'candy holly leaves', 'mini candy canes', 'red hots', 'sugar snowflakes', 'gumdrops'];
const MENU_ITEMS = ['Hot cocoa', 'A gingerbread house kit', 'A dozen linzer stars', 'A peppermint mocha', 'A tin of shortbread', 'A cookie-decorating class'];
const SUPPLIES = [['Candy canes', 'packs'], ['Gift tags', 'packs'], ['Ribbon spools', 'boxes'], ['Cookie tins', 'cases'], ['Paper doilies', 'packs'], ['Sprinkle jars', 'cases']];

/** Whole numbers for tier 1; .25, .5 and .75 join at tier 2. */
export const TAX_RATES = [[4, 5, 6, 7, 8], [4.5, 6.25, 6.5, 7.25, 7.75, 8.25, 8.75]];

export const tierFor = (index, total = 6) => Math.min(2, Math.floor((index * 3) / total));

const int = (random, lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
const pick = (random, list) => list[Math.floor(random() * list.length)];
const weighted = (random, table) => {
  let roll = random() * table.reduce((sum, [, w]) => sum + w, 0);
  for (const [value, w] of table) if ((roll -= w) < 0) return value;
  return table.at(-1)[0];
};
const sample = (random, list, n) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy.slice(0, n);
};
const possessive = name => (name.endsWith('s') && !name.endsWith('class') ? `${name}’` : `${name}’s`);
const andList = list => (list.length <= 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const multiplesUpTo = (n, limit) => (limit / n <= 8 ? Array.from({ length: limit / n }, (_, k) => (k + 1) * n).join(', ') : `${n}, ${2 * n}, ${3 * n}, …, ${limit}`);
const minus = n => (n < 0 ? `−${Math.abs(n)}` : `${n}`);
const paren = n => (n < 0 ? `(−${Math.abs(n)})` : `${n}`);
export const money = cents => `${cents < 0 ? '−' : ''}$${(Math.abs(cents) / 100).toFixed(2)}`;
const pct = rate => `${rate}%`;
const toDollars = cents => cents / 100;

// ---------- Morning Orders: signed numbers ----------
function ordersTicket(tier, random) {
  const cookie = pick(random, COOKIES);
  const customer = pick(random, CUSTOMERS);
  const choice = weighted(random, [
    [['new-order', 1]],
    [['cancel', 1]],
    [['undo', 4], ['undo-boxes', 1.5], ['cancel-boxes', 1.5], ['refund', 1.5], ['undo-refund', 1.5]],
  ][tier]);
  const base = { station: 'orders', tier, kind: choice };

  const equationTicket = (factors, negatives, value, unit, extra) => {
    const signed = factors.map((f, i) => (i < negatives ? -f : f));
    const left = signed.map((f, i) => (unit === 'money' && i === factors.length - 1 ? `${f < 0 ? '(−' : ''}$${Math.abs(f).toFixed(2)}${f < 0 ? ')' : ''}` : paren(f))).join(' × ');
    const right = `${value < 0 ? '−' : ''}${unit === 'money' ? `$${Math.abs(value).toFixed(2)}` : Math.abs(value)}`;
    return {
      ...base,
      ...extra,
      steps: [{ kind: 'equation', factors, negatives, answer: value, unit, prompt: 'Write the whole equation: the multiplication and its result.' }],
      equation: `${left} = ${right}`,
    };
  };

  if (choice === 'cancel' || choice === 'new-order') {
    const n = tier === 0 ? int(random, 2, 5) : int(random, 2, 6);
    const k = pick(random, tier === 0 ? [6, 8, 10, 12] : [8, 10, 12, 15, 18]);
    const canceled = choice === 'cancel';
    const value = canceled ? -n * k : n * k;
    return equationTicket([n, k], canceled ? 1 : 0, value, 'count', {
      title: canceled ? 'Canceled order' : 'New order',
      skill: canceled ? 'Canceled orders' : 'New orders',
      prompt: canceled
        ? `${customer} canceled <b>${n} orders</b> of <b>${k} ${cookie.many}</b>.`
        : `${customer} placed <b>${n} new orders</b> of <b>${k} ${cookie.many}</b>.`,
      question: 'How does today’s bake count change?',
      explain: canceled
        ? `Each canceled order takes away ${k}: (−${n}) × ${k} = −${n * k}. The bake count goes down by ${n * k}.`
        : `Each new order adds ${k}: ${n} × ${k} = +${n * k}. The bake count goes up by ${n * k}.`,
      visual: { type: 'slips', slips: n, perSlip: k, cookie: cookie.id, stamp: canceled ? 'canceled' : 'new', customer },
    });
  }
  if (choice === 'undo') {
    const n = int(random, 2, 6);
    const k = pick(random, [8, 12, 15, 18, 24]);
    return equationTicket([n, k], 2, n * k, 'count', {
      title: 'Undoing cancellations',
      skill: 'Undoing cancellations',
      prompt: `The bakery <b>undoes ${n} cancellations</b>. Each one had taken away <b>${k} ${cookie.many}</b>.`,
      question: 'How does today’s bake count change?',
      explain: `Undoing a cancellation takes away a take-away: (−${n}) × (−${k}) = +${n * k}. The cookies go back on the bake list.`,
      visual: { type: 'slips', slips: n, perSlip: k, cookie: cookie.id, stamp: 'undo', customer: 'The bakery' },
    });
  }
  if (choice === 'cancel-boxes' || choice === 'undo-boxes') {
    const n = int(random, 2, 4), m = int(random, 2, 4), k = pick(random, [6, 8, 10, 12]);
    const undo = choice === 'undo-boxes';
    const value = undo ? n * m * k : -n * m * k;
    return equationTicket([n, m, k], undo ? 2 : 1, value, 'count', {
      title: undo ? 'Undoing cancellations' : 'Canceled orders',
      skill: undo ? 'Undoing cancellations (three factors)' : 'Canceled orders (three factors)',
      prompt: undo
        ? `The bakery <b>undoes ${n} cancellations</b>. Each one had taken away <b>${m} boxes</b> of <b>${k} ${cookie.many}</b>.`
        : `${customer} canceled <b>${n} orders</b>, each for <b>${m} boxes</b> of <b>${k} ${cookie.many}</b>.`,
      question: 'How does today’s bake count change?',
      explain: undo
        ? `(−${n}) × (−${m}) × ${k} = +${n * m * k}. Two negatives make a positive: the cookies go back on the list.`
        : `(−${n}) × ${m} × ${k} = −${n * m * k}. One negative factor makes the product negative.`,
      visual: { type: 'slips', slips: n, boxesPerSlip: m, perBox: k, cookie: cookie.id, stamp: undo ? 'undo' : 'canceled', customer },
    });
  }
  // refunds with money
  const n = int(random, 2, 6);
  const priceCents = 25 * int(random, 17, 39); // $4.25 to $9.75, in quarters
  const undo = choice === 'undo-refund';
  const total = n * priceCents;
  const value = toDollars(undo ? total : -total);
  return equationTicket([n, toDollars(priceCents)], undo ? 2 : 1, value, 'money', {
    title: undo ? 'Reversed refunds' : 'Refunds',
    skill: undo ? 'Reversing refunds (money)' : 'Refunds (money)',
    prompt: undo
      ? `The bakery <b>reverses ${n} refunds</b> by mistake. Each refund had paid back <b>${money(priceCents)}</b> for a tin of ${cookie.many}.`
      : `${customer} canceled <b>${n} orders</b> of ${cookie.many} and got a refund of <b>${money(priceCents)}</b> for each one.`,
    question: 'How does the bakery’s money change?',
    explain: undo
      ? `(−${n}) × (−${money(priceCents)}) = +${money(total)}. Reversing a refund brings the money back.`
      : `(−${n}) × ${money(priceCents)} = ${money(-total)}. Refunds take money out of the register.`,
    visual: { type: 'slips', slips: n, price: toDollars(priceCents), cookie: cookie.id, stamp: undo ? 'undo' : 'refund', customer },
  });
}

// ---------- Register: percents ----------
function exactPrice(random, percent, lo, hi, step) {
  for (;;) {
    const cents = step * int(random, Math.ceil(lo / step), Math.floor(hi / step));
    if ((cents * percent) % 100 === 0) return cents;
  }
}

function registerTicket(tier, random) {
  const cookie = pick(random, COOKIES);
  const customer = pick(random, CUSTOMERS);
  const kind = weighted(random, [
    [['discount-amount', 5], ['tip', 5]],
    [['sale-price', 3], ['tip', 2.5], ['tax-total', 3], ['tip-total', 1.5]],
    [['discount-tax', 4], ['percent-change', 3.5], ['tax-total', 1.5], ['tip-total', 1]],
  ][tier]);
  const base = { station: 'register', tier, kind };
  const one = (answer, unit, extra) => ({ ...base, ...extra, steps: [{ kind: 'math', answer, unit, prompt: 'Type the answer, or type the math and the register works it out.' }] });
  const dozen = int(random, 1, 3);
  const item = `${dozen === 1 ? 'a dozen' : `${dozen} dozen`} ${cookie.many}`;

  if (kind === 'discount-amount' || kind === 'sale-price') {
    const percent = tier === 0 ? pick(random, [10, 20, 25, 50]) : pick(random, [15, 30, 35, 40, 60]);
    const price = tier === 0 ? 100 * int(random, 8, 40) : exactPrice(random, percent, 1200, 4800, 25);
    const off = percentOfCents(price, percent * 100);
    const savings = kind === 'discount-amount';
    return one(toDollars(savings ? off : price - off), 'money', {
      title: 'Coupon', skill: savings ? 'Percent of a price (discount)' : 'Price after a discount',
      prompt: `An order for ${customer.replace(/^The /, 'the ')}: ${item} for <b>${money(price)}</b>, with a Snow Day coupon for <b>${pct(percent)} off</b>.`,
      question: savings ? 'How much does the coupon save?' : 'What is the price after the coupon?',
      explain: savings
        ? `${pct(percent)} of ${money(price)} = ${percent / 100} × ${money(price)} = ${money(off)}.`
        : `The coupon saves ${pct(percent)} of ${money(price)} = ${money(off)}. ${money(price)} − ${money(off)} = ${money(price - off)}.`,
      visual: { type: 'counter', price: toDollars(price), percent, cookie: cookie.id, dozen },
    });
  }
  if (kind === 'tip' || kind === 'tip-total') {
    const percent = tier === 0 ? pick(random, [10, 20]) : pick(random, [15, 18, 20]);
    const price = tier === 0 ? 100 * int(random, 10, 60) : 25 * int(random, 60, 280);
    const tip = percentOfCents(price, percent * 100);
    const total = kind === 'tip-total';
    return one(toDollars(total ? price + tip : tip), 'money', {
      title: 'Tip jar', skill: total ? 'Total with a tip' : 'Finding a tip',
      prompt: `${possessive(customer)} bill comes to <b>${money(price)}</b>. They leave a <b>${pct(percent)} tip</b>.`,
      question: total ? 'What do they pay in all, tip included? Round to the nearest cent.' : `How much is the tip?${tier ? ' Round to the nearest cent.' : ''}`,
      explain: `${pct(percent)} of ${money(price)} = ${percent / 100} × ${money(price)} ≈ ${money(tip)}.${total ? ` ${money(price)} + ${money(tip)} = ${money(price + tip)}.` : ''}`,
      visual: { type: 'tipjar', price: toDollars(price), percent, customer },
    });
  }
  if (kind === 'tax-total') {
    const taxRate = pick(random, TAX_RATES[tier === 1 ? 0 : 1]);
    const price = 25 * int(random, 40, 200);
    const tax = percentOfCents(price, Math.round(taxRate * 100));
    return one(toDollars(price + tax), 'money', {
      title: 'Sales tax', skill: 'Adding sales tax',
      prompt: `${item[0].toUpperCase()}${item.slice(1)} cost <b>${money(price)}</b>. Sales tax is <b>${pct(taxRate)}</b>.`,
      question: 'What is the total with tax? Round to the nearest cent.',
      explain: `Tax: ${taxRate / 100} × ${money(price)} ≈ ${money(tax)}. Total: ${money(price)} + ${money(tax)} = ${money(price + tax)}.`,
      visual: { type: 'receipt', price: toDollars(price), taxRate, cookie: cookie.id, dozen },
    });
  }
  if (kind === 'discount-tax') {
    const percent = pick(random, [10, 15, 20, 25, 30, 40]);
    const taxRate = pick(random, TAX_RATES[1]);
    const price = exactPrice(random, percent, 1600, 6000, 25);
    const off = percentOfCents(price, percent * 100);
    const sub = price - off;
    const tax = percentOfCents(sub, Math.round(taxRate * 100));
    return one(toDollars(sub + tax), 'money', {
      title: 'Coupon, then tax', skill: 'Discount, then tax',
      prompt: `${item[0].toUpperCase()}${item.slice(1)} cost <b>${money(price)}</b>. The coupon takes <b>${pct(percent)} off</b>, then <b>${pct(taxRate)}</b> sales tax is added.`,
      question: 'What does the customer pay? Round to the nearest cent.',
      explain: `${pct(percent)} off: ${money(price)} − ${money(off)} = ${money(sub)}. Tax: ${taxRate / 100} × ${money(sub)} ≈ ${money(tax)}. Total: ${money(sub + tax)}.`,
      visual: { type: 'counter', price: toDollars(price), percent, taxRate, cookie: cookie.id, dozen },
    });
  }
  // percent change
  for (;;) {
    const old = 20 * int(random, 6, 40); // $1.20 to $8.00
    const percent = pick(random, [10, 20, 25, 40, 50, 15, 30, 75]);
    const up = random() < 0.6;
    const change = (old * percent) / 100;
    const fresh = up ? old + change : old - change;
    if (!Number.isInteger(change) || fresh % 5 !== 0 || fresh <= 0) continue;
    const what = pick(random, MENU_ITEMS);
    return one(percent, 'percent', {
      title: 'New price', skill: 'Percent change',
      prompt: `${what} went from <b>${money(old)}</b> to <b>${money(fresh)}</b>.`,
      question: `By what percent did the price go ${up ? 'up' : 'down'}?`,
      explain: `Change: ${money(Math.abs(fresh - old))}. Change ÷ old price = ${money(Math.abs(fresh - old))} ÷ ${money(old)} = ${percent / 100} = ${percent}%.`,
      visual: { type: 'menu', item: what, price: toDollars(old), newPrice: toDollars(fresh), direction: up ? 'up' : 'down' },
    });
  }
}

// ---------- Packing: LCM and GCF ----------
const GCF_LIMITS = [40, 72, 120];
const BELT_PAIRS = [
  [[2, 3], [3, 4], [4, 6], [2, 5], [3, 5], [4, 10], [6, 8], [3, 8], [2, 7], [6, 9], [4, 5]],
  [[6, 8], [8, 12], [9, 12], [10, 15], [4, 10], [6, 10], [8, 10], [12, 16], [6, 9], [4, 6], [12, 18], [5, 6], [6, 7]],
  [[2, 3, 5], [4, 6, 9], [3, 4, 10], [4, 6, 10], [6, 8, 9], [8, 18], [12, 18], [9, 15], [10, 12], [3, 4, 6], [2, 5, 6]],
];

function gcfSet(random, tier, types) {
  const gLo = [3, 4, 6][tier], gHi = [8, 12, 15][tier], mHi = [5, 7, 7][tier];
  for (;;) {
    const g = int(random, gLo, gHi);
    const mults = Array.from({ length: types }, () => int(random, 2, mHi));
    if (new Set(mults).size !== types || gcd(...mults) !== 1) continue;
    const counts = mults.map(m => m * g);
    if (Math.max(...counts) > GCF_LIMITS[tier]) continue;
    return { g, mults, counts };
  }
}

function packingTicket(tier, random) {
  const kind = weighted(random, [
    [['boxes', 4], ['trays', 1.5], ['belt', 4.5]],
    [['boxes', 2.5], ['per-box', 1.5], ['trays', 1], ['belt', 3], ['restock', 2]],
    [['boxes', 2.5], ['per-box', 1.5], ['trays', 1], ['belt', 2.5], ['belt-count', 1.5], ['restock', 1]],
  ][tier]);
  const base = { station: 'packing', tier, kind };
  const one = (answer, unit, extra) => ({ ...base, ...extra, steps: [{ kind: 'number', answer, unit, prompt: extra.question }] });

  if (kind === 'boxes' || kind === 'per-box') {
    const types = tier === 2 && random() < 0.6 ? 3 : 2;
    const { g, mults, counts } = gcfSet(random, tier, types);
    const cookies = sample(random, COOKIES, types);
    const items = cookies.map((c, i) => ({ cookie: c.id, name: c.many, count: counts[i], perBox: mults[i] }));
    const list = items.map(i => `<b>${i.count} ${i.name}</b>`);
    const listText = list.length === 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
    const perBoxText = andList(items.map(i => `${i.perBox} ${i.name}`));
    const perBox = kind === 'per-box';
    return one(perBox ? mults.reduce((a, b) => a + b, 0) : g, 'count', {
      title: 'Gift boxes', skill: perBox ? 'GCF: cookies in each box' : 'GCF: greatest number of boxes',
      prompt: `You have ${listText}. Every gift box must be identical, with no cookies left over.`,
      question: perBox ? 'Make the greatest number of boxes. How many cookies go in each box?' : 'What is the greatest number of boxes you can make?',
      explain: `The GCF of ${andList(counts)} is ${g}, so make ${g} boxes. Each box gets ${perBoxText}${perBox ? `: ${mults.join(' + ')} = ${mults.reduce((a, b) => a + b, 0)} cookies` : ''}.`,
      visual: { type: 'boxes', items, boxes: g },
    });
  }
  if (kind === 'trays') {
    const { g, mults, counts } = gcfSet(random, tier, 2);
    const names = sample(random, TRAY_DECORATIONS, 2);
    const items = names.map((name, i) => ({ name, count: counts[i], perBox: mults[i] }));
    return one(g, 'count', {
      title: 'Decorating trays', skill: 'GCF: sharing decorations evenly',
      prompt: `Spread <b>${counts[0]} ${names[0]}</b> and <b>${counts[1]} ${names[1]}</b> evenly over cookie trays. Every tray gets the same, with nothing left over.`,
      question: 'What is the greatest number of trays you can decorate?',
      explain: `The GCF of ${counts[0]} and ${counts[1]} is ${g}: ${g} trays, each with ${mults[0]} ${names[0]} and ${mults[1]} ${names[1]}.`,
      visual: { type: 'trays', items, trays: g },
    });
  }
  const every = pick(random, BELT_PAIRS[tier]);
  const l = lcm(...every);
  if (kind === 'restock') {
    const [a, b] = every.length === 2 ? every : every.slice(0, 2);
    const pair = every.length === 2 ? every : [a, b];
    const supplies = sample(random, SUPPLIES, 2);
    const l2 = lcm(...pair);
    return one(l2, 'count', {
      title: 'Restocking', skill: 'LCM: restocking in packs',
      prompt: `${supplies[0][0]} come in ${supplies[0][1]} of <b>${pair[0]}</b>. ${supplies[1][0]} come in ${supplies[1][1]} of <b>${pair[1]}</b>. You want exactly the same number of each.`,
      question: 'What is the smallest number of each you can buy?',
      explain: `Multiples of ${pair[0]}: ${multiplesUpTo(pair[0], l2)}. Multiples of ${pair[1]}: ${multiplesUpTo(pair[1], l2)}. The first one in both lists is ${l2} (the LCM): ${l2 / pair[0]} ${supplies[0][1]} and ${l2 / pair[1]} ${supplies[1][1]}.`,
      visual: { type: 'restock', every: pair, supplies: supplies.map(s => s[0]) },
    });
  }
  const decorations = sample(random, DECORATIONS, every.length);
  const rules = every.map((n, i) => `<b>${decorations[i][0]}</b> on every <b>${ordinal(n)}</b> cookie`);
  const rulesText = rules.length === 2 ? rules.join(' and ') : `${rules.slice(0, -1).join(', ')} and ${rules.at(-1)}`;
  const allText = every.length === 2 ? 'both' : `all ${every.length}`;
  if (kind === 'belt-count') {
    const total = 12 * int(random, 5, 10);
    return one(Math.floor(total / l), 'count', {
      title: 'Decorating line', skill: 'LCM: counting shared multiples',
      prompt: `The decorating line puts ${rulesText}. Today the line decorates <b>${total} cookies</b>.`,
      question: `How many of the ${total} cookies get ${allText} decorations?`,
      explain: `${allText[0].toUpperCase() + allText.slice(1)} land together every ${ordinal(l)} cookie (the LCM of ${andList(every)} is ${l}). ${total} ÷ ${l} = ${Math.floor(total / l)}${total % l ? ` remainder ${total % l}` : ''}, so ${Math.floor(total / l)} cookies get ${allText}.`,
      visual: { type: 'belt', every, decorations: decorations.map(d => d[0]), total },
    });
  }
  return one(l, 'count', {
    title: 'Decorating line', skill: 'LCM: first cookie with every decoration',
    prompt: `The decorating line puts ${rulesText}.`,
    question: `Which cookie is the first to get ${allText} decorations?`,
    explain: `${every.map(n => `Every ${ordinal(n)}: ${multiplesUpTo(n, l)}.`).join(' ')} The first number on every list is ${l} (the LCM), so cookie ${l} is the first with ${allText}.`,
    visual: { type: 'belt', every, decorations: decorations.map(d => d[0]) },
  });
}

function ordinal(n) {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th');
  return `${n}${s}`;
}

/**
 * Four choices for a Register ticket (Holiday Rush): the answer plus wrong answers built from
 * common mistakes, like forgetting the tax or using the percent as dollars.
 */
export function registerChoices(ticket, random = Math.random) {
  const v = ticket.visual, unit = ticket.steps[0].unit;
  const answer = Math.round(ticket.steps[0].answer * (unit === 'money' ? 100 : 1));
  const price = Math.round(v.price * 100);
  let wrong;
  if (unit === 'percent') {
    const newPrice = Math.round(v.newPrice * 100), change = Math.abs(newPrice - price);
    wrong = [
      [Math.round((change / newPrice) * 100), 'That divides by the new price. Percent change compares the change to the original price.'],
      [100 - answer, 'That’s 100% minus the change. Find the change, then divide by the original price.'],
      [change, 'That’s the change in cents. Divide it by the original price to get a percent.'],
      [answer * 2, 'That’s double the change. Divide the change by the original price.'],
    ];
  } else {
    const pct = v.percent, off = pct != null ? percentOfCents(price, pct * 100) : 0;
    const rate = v.taxRate, tax = rate != null ? percentOfCents(price, Math.round(rate * 100)) : 0;
    wrong = {
      'discount-amount': [
        [price - off, 'That’s the price after the coupon. The question asks how much is saved.'],
        [pct * 100, `That takes off $${pct}, not ${pct}% of the price.`],
        [Math.round(off / 2), `That’s too small. Find ${pct}% of the price.`]],
      'sale-price': [
        [off, 'That’s the amount saved. Subtract it from the price.'],
        [price + off, 'That adds the discount. A coupon takes money off.'],
        [price - pct * 100, `That takes off $${pct}, not ${pct}% of the price.`]],
      tip: [
        [price + off, 'That’s the bill plus the tip. The question asks for the tip alone.'],
        [price - off, 'That takes the tip off the bill. The question asks for the tip alone.'],
        [pct * 100, `That’s $${pct}, not ${pct}% of the bill.`]],
      'tip-total': [
        [off, 'That’s the tip alone. Add it to the bill.'],
        [price - off, 'That subtracts the tip. A tip is added to the bill.'],
        [price + pct * 100, `That adds $${pct}, not ${pct}% of the bill.`]],
      'tax-total': [
        [tax, 'That’s the tax alone. Add it to the price.'],
        [price - tax, 'That subtracts the tax. Sales tax is added.'],
        [price + Math.round(rate * 100), `That adds $${rate}, not ${rate}% of the price.`]],
      'discount-tax': (() => {
        const sub = price - off, subTax = percentOfCents(sub, Math.round(rate * 100));
        return [
          [sub, 'That’s the price after the coupon, before the tax is added.'],
          [price + tax, 'That’s the price plus tax with no coupon. Take the coupon off first.'],
          [sub - subTax, 'That subtracts the tax. Sales tax is added after the coupon.']];
      })(),
    }[ticket.kind] ?? [];
  }
  const values = [[answer]];
  const has = n => values.some(([x]) => x === n);
  for (const [w, why] of wrong) if (w > 0 && !has(w)) values.push([w, why]);
  for (let step = 1; values.length < 4; step++) {
    const w = unit === 'money' ? answer + step * 100 * (step % 2 ? 1 : -1) : answer + step * 5 * (step % 2 ? 1 : -1);
    if (w > 0 && !has(w)) values.push([w, 'That’s not it. Work it out step by step.']);
  }
  const picked = [values[0], ...sample(random, values.slice(1), 3)];
  return sample(random, picked, 4).map(([n, why]) => ({
    value: unit === 'money' ? n / 100 : n,
    text: unit === 'money' ? `$${(n / 100).toFixed(2)}` : `${n}%`,
    ...(why ? { why } : {}),
  }));
}

const MAKERS = { orders: ordersTicket, register: registerTicket, packing: packingTicket };
let nextId = 1;

export function makeTicket(station, tier, random = Math.random) {
  const ticket = MAKERS[station](tier, random);
  return { id: nextId++, ...ticket };
}
