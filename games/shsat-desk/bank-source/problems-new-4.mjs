// New SHSAT-style problems, part 4: number sense and counting, plus more numbers, percents, ratios, algebra and data.
import { F, TOPICS as T, n, frac, money, pct } from './helpers.mjs';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const lcm = list => list.reduce((a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return (a * b) / x; });

export const problems = [
  {
    id: 'SH102', topic: T.SENSE,
    stem: 'The least positive integer that is divisible by each of the integers 1 through 5 is 60. What is the least positive integer that is divisible by each of the integers 1 through 10?',
    answer: () => lcm([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
    wrong: [
      { why: 'Multiplied 60 by 7 but missed the extra 2 needed for 8 and the extra 3 needed for 9', value: () => 60 * 7 },
      { why: 'Multiplied 60 by 7 and by 3 (for 9) but missed the extra 2 needed for 8', value: () => 60 * 7 * 3 },
      { why: 'Multiplied 60 by 7, 8 and 9, which repeats factors 60 already has', value: () => 60 * 7 * 8 * 9 },
    ],
    solution: '60 = 2 × 2 × 3 × 5. To be divisible by 7, 8 = 2 × 2 × 2, 9 = 3 × 3 and 10, it needs one more 7, one more 2 and one more 3: 60 × 7 × 2 × 3 = 2,520.',
  },
  {
    id: 'SH103', topic: T.SENSE,
    stem: 'Rosa’s second piano recital was 75 days after her first recital. The second recital was on a Friday. On what day of the week was the first recital?',
    answer: () => DAYS[(((5 - 75) % 7) + 7) % 7],
    wrong: [
      { why: 'Counted forward 75 days instead of back', value: () => DAYS[(5 + 75) % 7] },
      { why: 'Counted back only 4 days instead of 5 (75 = 10 weeks and 5 days)', value: () => DAYS[(5 - 4 + 7) % 7] },
      { why: null, value: () => 'Saturday' },
    ],
    order: ['Sunday', 'Monday', 'Wednesday', 'Saturday'],
    solution: '75 days is 10 weeks and 5 days. Ten full weeks land on Friday again, so count back 5 more days: Thursday, Wednesday, Tuesday, Monday, Sunday.',
  },
  {
    id: 'SH104', topic: T.SENSE,
    stem: 'The integers (n − 1), n and (n + 1) are all factors of 120. What is the greatest possible value of n?',
    answer: () => Math.max(...[...Array(120).keys()].filter(k => k > 1 && [k - 1, k, k + 1].every(f => 120 % f === 0))),
    wrong: [
      { why: 'Gave n + 1 instead of n', value: () => 6 },
      { why: 'Checked only n − 1 and n + 1 (10 and 12) but not n = 11', value: () => 11 },
      { why: 'Picked the largest factor of 120 less than 120', value: () => 60 },
    ],
    solution: 'The factors of 120 are 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 40, 60, 120. The highest run of three in a row is 4, 5, 6, so n = 5.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: only n = 5 has n − 1, n and n + 1 (4, 5, 6) all dividing 120.', test: k => [k - 1, k, k + 1].every(f => 120 % f === 0) },
  },
  {
    id: 'SH105', topic: T.SENSE,
    stem: 'Suppose a, b and c are integers, none of which is zero. Under which conditions is the product a²bc³ always negative?',
    answer: () => {
      const conds = { 'a < 0 and c < 0': (a, b, c) => a < 0 && c < 0, 'b < 0 and c < 0': (a, b, c) => b < 0 && c < 0, 'b > 0 and c < 0': (a, b, c) => b > 0 && c < 0, 'a < 0 and b > 0': (a, b, c) => a < 0 && b > 0 };
      const vals = [-2, -1, 1, 2];
      return Object.keys(conds).find(k => vals.every(a => vals.every(b => vals.every(c => !conds[k](a, b, c) || a * a * b * c ** 3 < 0))));
    },
    wrong: [
      { why: 'Treated a² as negative when a is negative; a² is never negative', value: () => 'a < 0 and c < 0' },
      { why: 'Forgot that two negative factors make a positive product', value: () => 'b < 0 and c < 0' },
      { why: 'Ignored c, whose sign can still make the product positive', value: () => 'a < 0 and b > 0' },
    ],
    order: ['a < 0 and c < 0', 'b < 0 and c < 0', 'b > 0 and c < 0', 'a < 0 and b > 0'],
    solution: 'a² is always positive. c³ has the same sign as c. So the product has the sign of b × c, which is negative when b and c have opposite signs. Only "b > 0 and c < 0" guarantees that.',
  },
  {
    id: 'SH106', topic: T.SENSE,
    stem: 'If n is an integer less than −1, which expression has the greatest value?',
    answer: () => { const ex = { n: k => k, 'n²': k => k ** 2, 'n³': k => k ** 3, '−n³': k => -(k ** 3) }; return Object.keys(ex).find(e => [-2, -3, -5, -10].every(k => Object.values(ex).every(f => ex[e](k) >= f(k)))); },
    wrong: [
      { why: 'Thought squaring always gives the greatest result', value: () => 'n²' },
      { why: 'Thought a higher power always gives a greater value; for negative n, n³ is negative', value: () => 'n³' },
      { why: null, value: () => 'n' },
    ],
    order: ['n', 'n²', 'n³', '−n³'],
    solution: 'Try n = −2: n = −2, n² = 4, n³ = −8 and −n³ = 8. The greatest is −n³, and that stays true for every integer below −1.',
    shortcut: { kind: 'test-choices', note: 'Plug in n = −2 and compare: −2, 4, −8 and 8. The greatest is −n³.', test: e => ({ n: -2, 'n²': 4, 'n³': -8, '−n³': 8 })[e] === 8 },
  },
  {
    id: 'SH107', topic: T.SENSE,
    stem: 'Four colors of paint are available for the door, the trim and the fence of a house. If no two of the three parts can be painted the same color, how many different ways can the three parts be painted?',
    answer: () => { let c = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let d = 0; d < 4; d++) if (a !== b && b !== d && a !== d) c++; return c; },
    wrong: [
      { why: 'Allowed the same color to be used more than once (4 × 4 × 4)', value: () => 4 ** 3 },
      { why: 'Multiplied 4 colors by 3 parts', value: () => 4 * 3 },
      { why: 'Added the choices (4 + 3 + 2) instead of multiplying', value: () => 4 + 3 + 2 },
    ],
    solution: 'The door has 4 color choices, the trim then has 3, and the fence has 2. That gives 4 × 3 × 2 = 24 ways.',
  },
  {
    id: 'SH108', topic: T.SENSE, type: 'fill',
    stem: 'Two number cubes have sides numbered 1 through 6. Both cubes are rolled. How many different outcomes have a sum of 8?',
    answer: () => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === 8) c++; return c; },
    wrong: [
      { why: 'Counted each pair once (2 + 6, 3 + 5, 4 + 4) without using the order of the cubes', value: () => 3 },
      { why: 'Counted 4 + 4 twice, but there is only one way to roll it', value: () => 6 },
    ],
    solution: 'List the outcomes as (first cube, second cube): (2, 6), (3, 5), (4, 4), (5, 3), (6, 2). That is 5 outcomes.',
  },
  {
    id: 'SH109', topic: T.NUM,
    stem: '4.8 ÷ 0.016 =',
    answer: () => F(48, 10).div(F(16, 1000)),
    wrong: [
      { why: 'Moved the decimal point 2 places instead of 3', value: () => 30 },
      { why: 'Moved the decimal point 4 places instead of 3', value: () => 3000 },
      { why: 'Multiplied instead of dividing', value: () => F(48, 10).mul(F(16, 1000)) },
    ],
    solution: 'Move the decimal point 3 places right in both numbers: 4,800 ÷ 16 = 300.',
    shortcut: { kind: 'math', note: 'Check by multiplying instead: 0.016 × 300 = 4.8, so the answer is 300.', check: () => 4800 / 16 },
  },
  {
    id: 'SH110', topic: T.NUM, format: money,
    stem: 'A city spent about $1,800,000,000 on a project. About 60,000,000 people live in the region the project serves. Which amount is the best estimate of the cost per person?',
    answer: () => 1800000000 / 60000000,
    wrong: [
      { why: 'Canceled one zero too many when dividing', value: () => 3 },
      { why: 'Canceled one zero too few when dividing', value: () => 300 },
      { why: null, value: () => 3000 },
    ],
    solution: 'Cancel 7 zeros from each number: 180 ÷ 6 = 30. That is $30 per person.',
    shortcut: { kind: 'math', note: 'In powers of 10: 1.8 × 10⁹ ÷ (6 × 10⁷) = 0.3 × 10² = 30.', check: () => 0.3 * 100 },
  },
  {
    id: 'SH111', topic: T.NUM, format: frac,
    stem: 'If (2/3 − 1/2)x = 1/4 + 1/6, what is the value of x?',
    answer: () => F(1, 4).add(F(1, 6)).div(F(2, 3).sub(F(1, 2))),
    wrong: [
      { why: 'Multiplied by 1/6 instead of dividing by it', value: () => F(5, 12).mul(F(1, 6)) },
      { why: 'Subtracted 2/3 − 1/2 as (2 − 1)/(3 − 2) = 1', value: () => F(5, 12) },
      { why: 'Added 1/4 + 1/6 as (1 + 1)/(4 + 6) = 1/5', value: () => F(1, 5).div(F(1, 6)) },
    ],
    solution: 'Left: 2/3 − 1/2 = 4/6 − 3/6 = 1/6. Right: 1/4 + 1/6 = 3/12 + 2/12 = 5/12. So (1/6)x = 5/12, and x = 5/12 × 6 = 5/2.',
  },
  {
    id: 'SH112', topic: T.NUM, format: frac,
    stem: 'What is the value of (2 3/5 − 2 4/5) ÷ (4 1/5 − 3 4/5)?',
    answer: () => F(13, 5).sub(F(14, 5)).div(F(21, 5).sub(F(19, 5))),
    wrong: [
      { why: 'Subtracted the top in the wrong order (4/5 − 3/5)', value: () => F(1, 5).div(F(2, 5)) },
      { why: 'Subtracted only the fraction parts on the bottom (1/5 − 4/5)', value: () => F(-1, 5).div(F(-3, 5)) },
      { why: 'Divided the bottom by the top instead', value: () => F(2, 5).div(F(-1, 5)) },
    ],
    solution: 'Top: 2 3/5 − 2 4/5 = −1/5. Bottom: 4 1/5 − 3 4/5 = 21/5 − 19/5 = 2/5. Then −1/5 ÷ 2/5 = −1/2.',
  },
  {
    id: 'SH113', topic: T.NUM,
    stem: 'If x = −5, what is the sum of x and 20% of |x|?',
    answer: () => -5 + 0.2 * Math.abs(-5),
    wrong: [
      { why: 'Took 20% of x instead of 20% of |x|', value: () => -5 + 0.2 * -5 },
      { why: 'Dropped the negative sign on x', value: () => 5 + 0.2 * 5 },
      { why: 'Added 0.2 instead of 20% of 5', value: () => -5 + 0.2 },
    ],
    solution: '|−5| = 5, and 20% of 5 is 1. Then −5 + 1 = −4.',
  },
  {
    id: 'SH114', topic: T.NUM, type: 'fill',
    stem: 'At 6:00 a.m. the temperature was −9°F. By 10:00 a.m. it had risen to 3°F. By noon, the temperature was 2.5 times the 10:00 a.m. temperature. What was the total increase in temperature, in degrees Fahrenheit, from 6:00 a.m. to noon?',
    answer: () => 3 * 2.5 - -9,
    wrong: [
      { why: 'Subtracted 9 instead of −9', value: () => 3 * 2.5 - 9 },
      { why: 'Added the noon temperature to the first increase instead of the second increase', value: () => (3 - -9) + 3 * 2.5 },
      { why: 'Gave the noon temperature instead of the increase', value: () => 3 * 2.5 },
    ],
    solution: 'At noon it was 2.5 × 3 = 7.5°F. The total increase is 7.5 − (−9) = 7.5 + 9 = 16.5 degrees.',
  },
  {
    id: 'SH115', topic: T.PCT, format: pct,
    stem: 'A rectangular field is 50 meters long and 40 meters wide. Its length is increased by 20%, and its width is increased by 5 meters. By what percent does the area increase?',
    answer: () => ((50 * 1.2 * 45 - 50 * 40) / (50 * 40)) * 100,
    wrong: [
      { why: 'Gave only the 20% increase in length', value: () => 20 },
      { why: 'Divided the increase by the new area instead of the original area', value: () => Math.round(((60 * 45 - 2000) / (60 * 45)) * 1000) / 10 },
      { why: 'Added 20% and the width’s 12.5% increase', value: () => 20 + (5 / 40) * 100 },
    ],
    solution: 'The original area is 50 × 40 = 2,000. The new field is 60 by 45, so its area is 2,700. The increase is 700, and 700 ÷ 2,000 = 35%.',
    shortcut: { kind: 'math', note: 'Multiply the growth factors: 1.2 × (45/40) = 1.2 × 1.125 = 1.35, a 35% increase.', check: () => (1.2 * 1.125 - 1) * 100 },
  },
  {
    id: 'SH116', topic: T.RATIO,
    stem: 'Gia’s trail mix has 10 pretzels and 4 raisins. Which other mix has pretzels and raisins in the same ratio as Gia’s mix?',
    answer: () => [[15, 6], [12, 6], [8, 2], [14, 8]].filter(([p, r]) => p * 4 === r * 10).map(([p, r]) => `${p} pretzels and ${r} raisins`)[0],
    wrong: [
      { why: 'Added the same number (2) to both amounts; ratios multiply, they do not add', value: () => '12 pretzels and 6 raisins' },
      { why: 'Subtracted the same number (2) from both amounts', value: () => '8 pretzels and 2 raisins' },
      { why: 'Added 4 to both amounts', value: () => '14 pretzels and 8 raisins' },
    ],
    order: ['8 pretzels and 2 raisins', '12 pretzels and 6 raisins', '14 pretzels and 8 raisins', '15 pretzels and 6 raisins'],
    solution: 'Gia’s ratio is 10 : 4 = 5 : 2. Only 15 : 6 simplifies to 5 : 2 as well (multiply both by 3/2).',
  },
  {
    id: 'SH117', topic: T.ALG, format: money,
    stem: 'The value of a car decreases by the same amount each year. The car was worth $24,000 two years after it was bought and $18,000 five years after it was bought. What was the car worth when it was bought?',
    answer: () => { const perYear = (24000 - 18000) / (5 - 2); return 24000 + 2 * perYear; },
    wrong: [
      { why: 'Went back only one year from $24,000', value: () => 24000 + 2000 },
      { why: 'Used $6,000 as the yearly drop instead of the drop over 3 years', value: () => 24000 + 2 * 6000 },
      { why: null, value: () => 30000 },
    ],
    solution: 'From year 2 to year 5 (3 years) the value fell $6,000, so it falls $2,000 a year. Two years before $24,000 it was worth $24,000 + $4,000 = $28,000.',
  },
  {
    id: 'SH118', topic: T.ALG,
    stem: 'A theater usually sells twice as many tickets on Sunday as on any weekday, and three times as many on Saturday as on Sunday. If it sells 24,000 tickets on Saturday and Sunday together, how many tickets does it sell on a weekday?',
    answer: () => [...Array(24001).keys()].find(w => w > 0 && 2 * w + 3 * 2 * w === 24000),
    wrong: [
      { why: 'Divided 24,000 by 2 + 3 = 5 parts', value: () => 24000 / 5 },
      { why: 'Gave the number sold on Sunday', value: () => 24000 / 8 * 2 },
      { why: null, value: () => 2000 },
    ],
    solution: 'Call the weekday number w. Sunday is 2w and Saturday is 3 × 2w = 6w. Together 8w = 24,000, so w = 3,000.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: a weekday of 3,000 gives Sunday 6,000 and Saturday 18,000, which add to 24,000.', test: w => 2 * w + 6 * w === 24000 },
  },
  {
    id: 'SH119', topic: T.ALG, format: frac,
    stem: 'If 3/4 x − 5 = 2/3 x + 1, what is the value of x?',
    answer: () => F(1 + 5).div(F(3, 4).sub(F(2, 3))),
    wrong: [
      { why: 'Stopped at (1/12)x = 6 and gave 6', value: () => F(6) },
      { why: 'Moved the 5 to the other side as −5 instead of +5', value: () => F(1 - 5).div(F(1, 12)) },
      { why: 'Divided 6 by 12 instead of multiplying', value: () => F(6, 12) },
    ],
    solution: 'Subtract 2/3 x from both sides: (3/4 − 2/3)x − 5 = 1, which is (1/12)x − 5 = 1. Add 5: (1/12)x = 6. Multiply by 12: x = 72.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: x = 72 gives 54 − 5 = 49 on the left and 48 + 1 = 49 on the right.', test: x => { const v = Number(x.value ?? x); return Math.abs(0.75 * v - 5 - ((2 / 3) * v + 1)) < 1e-9; } },
  },
  {
    id: 'SH120', topic: T.STAT,
    stem: 'A computer program picks whole numbers at random from 1 to 8, inclusive. If it picks 400 numbers, what is the best prediction of how many of them will be multiples of 3?',
    answer: () => (400 * [1, 2, 3, 4, 5, 6, 7, 8].filter(k => k % 3 === 0).length) / 8,
    wrong: [
      { why: 'Divided 400 by 3', value: () => Math.round(400 / 3) },
      { why: 'Counted 9 as a multiple of 3 in the list (3 out of 8)', value: () => (400 * 3) / 8 },
      { why: 'Assumed half the numbers would be multiples of 3', value: () => 200 },
    ],
    solution: 'From 1 to 8, only 3 and 6 are multiples of 3: 2 out of 8, or 1/4. One fourth of 400 is 100.',
  },
];
