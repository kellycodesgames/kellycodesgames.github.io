import { describe, expect, it } from 'vitest';
import { gcd, lcm, parseNumber, parseSentence, checkSentence, checkEquation, evaluateExpression, roundCents, percentOfCents } from './numbers.js';

describe('number helpers', () => {
  it('finds GCF and LCM', () => {
    expect(gcd(24, 36)).toBe(12);
    expect(gcd(18, 24, 30)).toBe(6);
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(4, 6, 10)).toBe(60);
  });

  it('reads typed numbers, including minus signs, dollar signs, commas and percent signs', () => {
    expect(parseNumber('−36')).toBe(-36);
    expect(parseNumber('-36')).toBe(-36);
    expect(parseNumber('-$26.00')).toBe(-26);
    expect(parseNumber('$-26')).toBe(-26);
    expect(parseNumber('$19.60')).toBe(19.6);
    expect(parseNumber(' 1,200 ')).toBe(1200);
    expect(parseNumber('25%')).toBe(25);
    expect(parseNumber('+60')).toBe(60);
    expect(Number.isNaN(parseNumber(''))).toBe(true);
    expect(Number.isNaN(parseNumber('3x'))).toBe(true);
    expect(Number.isNaN(parseNumber('--4'))).toBe(true);
  });

  it('works in whole cents, rounding half a cent up', () => {
    expect(roundCents(1.5975)).toBe(1.6);
    expect(percentOfCents(1800, 625)).toBe(113); // 6.25% of $18.00 = $1.125, rounds to $1.13
    expect(percentOfCents(4200, 1800)).toBe(756); // 18% of $42.00 = $7.56
  });
});

describe('reading a number sentence', () => {
  it.each([
    ['(−3) × 12', [-3, 12]],
    ['-3*12', [-3, 12]],
    ['−3 x 12', [-3, 12]],
    ['12 × (−3)', [12, -3]],
    ['3 × (−12)', [3, -12]],
    ['(-3)(12)', [-3, 12]],
    ['(−4) · (−15)', [-4, -15]],
    ['(−2) × 3 × 12', [-2, 3, 12]],
    ['(−4) × 6.50', [-4, 6.5]],
    ['$6.50 × (−4)', [6.5, -4]],
  ])('reads %s', (text, factors) => {
    const result = parseSentence(text);
    expect(result.error).toBeUndefined();
    expect(result.factors).toEqual(factors);
  });

  it.each([
    ['−36', 'single-number'],
    ['3 + 12', 'not-product'],
    ['12 ÷ 3', 'not-product'],
    ['three times twelve', 'unreadable'],
    ['(−3 × 12', 'unreadable'],
    ['', 'empty'],
  ])('flags %s as %s', (text, error) => {
    expect(parseSentence(text).error).toBe(error);
  });
});

describe('checking a number sentence against the situation', () => {
  const cancel = { factors: [3, 12], negatives: 1, answer: -36 };
  const undo = { factors: [4, 15], negatives: 2, answer: 60 };
  const money = { factors: [4, 6.5], negatives: 1, answer: -26 };

  it('accepts any order and either place for the negative', () => {
    for (const text of ['(−3) × 12', '12 × (−3)', '3 × (−12)', '−3 × 12']) expect(checkSentence(cancel, text).ok).toBe(true);
    for (const text of ['(−4) × (−15)', '(−15)(−4)']) expect(checkSentence(undo, text).ok).toBe(true);
    for (const text of ['(−4) × 6.50', '6.5 × (−4)', '4 × (−$6.50)']) expect(checkSentence(money, text).ok).toBe(true);
  });

  it('explains what is wrong', () => {
    expect(checkSentence(cancel, '3 × 12')).toMatchObject({ ok: false, reason: 'missing-negative' });
    expect(checkSentence(undo, '4 × 15')).toMatchObject({ ok: false, reason: 'missing-negative' });
    expect(checkSentence(undo, '(−4) × 15')).toMatchObject({ ok: false, reason: 'missing-negative' });
    expect(checkSentence(cancel, '(−3) × (−12)')).toMatchObject({ ok: false, reason: 'extra-negative' });
    expect(checkSentence(cancel, '(−4) × 12')).toMatchObject({ ok: false, reason: 'wrong-numbers' });
    expect(checkSentence(cancel, '−36')).toMatchObject({ ok: false, reason: 'single-number' });
    expect(checkSentence(cancel, '12 − 3')).toMatchObject({ ok: false, reason: 'not-product' });
    expect(checkSentence(cancel, '')).toMatchObject({ ok: false, reason: 'empty' });
  });
});

describe('checking a complete equation', () => {
  const cancel = { factors: [3, 12], negatives: 1, answer: -36 };
  const undo = { factors: [4, 15], negatives: 2, answer: 60 };
  const money = { factors: [4, 6.5], negatives: 1, answer: -26 };

  it('accepts a right equation in any equivalent form', () => {
    for (const text of ['(−3) × 12 = −36', '12 × (−3) = −36', '3 × (−12) = -36', '−36 = (−3) × 12', '(-3)*12=-36']) expect(checkEquation(cancel, text)).toMatchObject({ ok: true });
    for (const text of ['(−4) × (−15) = 60', '(−4)(−15) = +60']) expect(checkEquation(undo, text)).toMatchObject({ ok: true });
    for (const text of ['(−4) × 6.50 = −26', '(−4) × $6.50 = −$26.00', '4 × (−6.5) = -26.00']) expect(checkEquation(money, text)).toMatchObject({ ok: true });
  });

  it('says whether the setup or the result is off', () => {
    expect(checkEquation(cancel, '3 × 12 = 36')).toMatchObject({ ok: false, reason: 'missing-negative' });
    expect(checkEquation(undo, '(−4) × 15 = −60')).toMatchObject({ ok: false, reason: 'missing-negative' });
    expect(checkEquation(cancel, '(−3) × (−12) = 36')).toMatchObject({ ok: false, reason: 'extra-negative' });
    expect(checkEquation(cancel, '(−4) × 12 = −48')).toMatchObject({ ok: false, reason: 'wrong-numbers' });
    expect(checkEquation(cancel, '(−3) × 12 = 36')).toMatchObject({ ok: false, reason: 'wrong-result', value: -36 });
    expect(checkEquation(undo, '(−4) × (−15) = −60')).toMatchObject({ ok: false, reason: 'wrong-result', value: 60 });
  });

  it('gives hints (no penalty) for an incomplete equation', () => {
    expect(checkEquation(cancel, '(−3) × 12')).toMatchObject({ ok: false, reason: 'no-equals' });
    expect(checkEquation(cancel, '−36')).toMatchObject({ ok: false, reason: 'no-equals' });
    expect(checkEquation(cancel, '(−3) × 12 =')).toMatchObject({ ok: false, reason: 'no-result' });
    expect(checkEquation(cancel, '−36 = −36')).toMatchObject({ ok: false, reason: 'single-number' });
    expect(checkEquation(cancel, '(−3) × 12 = −36 = −36')).toMatchObject({ ok: false, reason: 'unreadable' });
    expect(checkEquation(cancel, '')).toMatchObject({ ok: false, reason: 'empty' });
  });
});

describe('working out typed math at the register', () => {
  it.each([
    ['24 × 0.75 × 1.0625', 19.125],
    ['24 - 24 * 0.25', 18],
    ['24(1 − 0.25)', 18],
    ['$42.00 × 18%', 7.56],
    ['0.18 x 42', 7.56],
    ['(3.00 − 2.40) ÷ 2.40', 0.25],
    ['0.6 / 2.4 × 100', 25],
    ['19.6', 19.6],
    ['$19.60', 19.6],
    ['−(2 + 3)', -5],
    ['2 + 3 × 4', 14],
  ])('%s = %s', (text, value) => {
    const result = evaluateExpression(text);
    expect(result.error).toBeUndefined();
    expect(Math.abs(result.value - value)).toBeLessThan(1e-9);
  });
  it.each([[''], ['abc'], ['24 ×'], ['(24'], ['24 = 18'], ['1 ÷ 0']])('flags %s', text => {
    expect(evaluateExpression(text).error).toBeDefined();
  });
});
