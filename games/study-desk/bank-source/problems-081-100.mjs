// Problems 81–100. Same rules as the other problem files.
import { F, Frac } from './frac.mjs';
import { TOPICS as T } from './problems-01-20.mjs';
import { svgWrap, text, poly, line, barChart, SHADE, FILL } from './figures.mjs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mixed = v => { const f = Frac.of(v); if (f.d === 1) return String(f.n); const w = Math.floor(f.n / f.d), r = f.n - w * f.d; return w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
const money = v => `$${Number(Frac.of(v).value).toFixed(2)}`;
const deg = v => `${v}°`;
const dec = v => String(Number(Frac.of(v).value));
const perms = a => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));

// ---------- figures ----------
const FRUIT = [['Apples', 12], ['Bananas', 8], ['Grapes', 15], ['Oranges', 5]];
const FIG_FRUIT = barChart(FRUIT, { yMax: 16, yStep: 4, title: 'Favorite fruit', yLabel: 'Students' });

const T_SHAPE = { bar: [10, 2], stem: [2, 6] };
const FIG_T = svgWrap(320, 300, `
  ${poly([[40, 30], [280, 30], [280, 78], [184, 78], [184, 222], [136, 222], [136, 78], [40, 78]])}
  ${text(160, 22, '10')}${text(296, 60, '2', 'start')}${text(160, 244, '2')}
  ${line([22, 30], [22, 222], 'stroke-dasharray="4 3"')}${text(12, 130, '8', 'middle')}`, 'A T-shaped figure. The top bar is 10 units wide and 2 units tall. A stem 2 units wide hangs from the middle of the bar. The whole figure is 8 units tall. All corners are right angles.');

const FIG_QUAD = svgWrap(320, 220, `
  ${poly([[40, 190], [270, 190], [230, 40], [90, 70]])}
  ${text(66, 178, '85°')}${text(240, 178, '100°')}${text(220, 66, '115°')}${text(102, 94, 'x°')}`, 'A four-sided figure with angles marked 85 degrees, 100 degrees, 115 degrees and x degrees. The figure is not drawn to scale.');

export const problems = [
  {
    id: 'HM081', topic: T.ARITH, format: mixed,
    stem: 'What is 2 1/2 ÷ 1/4?',
    answer: () => F(5, 2).div(F(1, 4)),
    wrong: [
      { why: 'Flipped the wrong fraction (1/4 ÷ 2 1/2)', value: () => F(1, 4).div(F(5, 2)) },
      { why: 'Multiplied instead of dividing', value: () => F(5, 2).mul(F(1, 4)) },
      { why: 'Divided only the fraction part: 2 + (½ ÷ ¼)', value: () => F(2).add(F(1, 2).div(F(1, 4))) },
      { why: 'Used 2 instead of 2 1/2 (2 × 4)', value: () => F(8) },
    ],
    solution: 'Dividing by 1/4 is the same as multiplying by 4: 2 1/2 × 4 = 10. (There are 10 quarters in 2 1/2.)',
  },
  {
    id: 'HM082', topic: T.ARITH,
    stem: 'What is 25% of 25% of 640?',
    answer: () => F(640).mul(F(25, 100)).mul(F(25, 100)),
    wrong: [
      { why: 'Misplaced the decimal: 0.25 × 0.25 as 0.00625', value: () => F(4) },
      { why: 'Took 25% only once', value: () => F(160) },
      { why: 'Added the percents to get 50%', value: () => F(320) },
      { why: 'Took 25% off twice instead (640 − 160 − 120)', value: () => F(360) },
    ],
    solution: '25% is one fourth. One fourth of 640 is 160, and one fourth of 160 is 40.',
  },
  {
    id: 'HM083', topic: T.ARITH, format: dec,
    stem: 'What is 0.3 ÷ 0.003?',
    answer: () => F(3, 10).div(F(3, 1000)),
    wrong: [
      { why: 'Divided the other way (0.003 ÷ 0.3)', value: () => F(1, 10) },
      { why: 'Ignored the decimal points (3 ÷ 3)', value: () => F(1) },
      { why: 'Moved the decimal point one place too few', value: () => F(10) },
      { why: 'Moved the decimal point one place too many', value: () => F(1000) },
    ],
    solution: 'Multiply both numbers by 1,000 to clear the decimals: 0.3 ÷ 0.003 = 300 ÷ 3 = 100.',
  },
  {
    id: 'HM084', topic: T.ARITH, format: v => String(v),
    stem: 'What is (1 − 1/2) × (1 − 1/3) × (1 − 1/4) × (1 − 1/5)?',
    answer: () => [2, 3, 4, 5].reduce((p, d) => p.mul(F(1).sub(F(1, d))), F(1)),
    wrong: [
      { why: 'Left out the last factor', value: () => [2, 3, 4].reduce((p, d) => p.mul(F(1).sub(F(1, d))), F(1)) },
      { why: 'Assumed the product stays ½', value: () => F(1, 2) },
      { why: 'Used only the last factor', value: () => F(4, 5) },
      { why: 'Multiplied 1/2 × 1/3 × 1/4 × 1/5 and subtracted from 1', value: () => F(1).sub(F(1, 120)) },
    ],
    solution: 'The factors are 1/2 × 2/3 × 3/4 × 4/5. Each numerator cancels the denominator before it, leaving 1/5.',
    shortcut: { kind: 'math', note: 'Write each factor as a fraction: 1/2 × 2/3 × 3/4 × 4/5. Everything cancels except the first 1 and the last 5, so the answer is 1/5.', check: () => F(1, 5) },
  },
  {
    id: 'HM085', topic: T.ARITH, format: money,
    stem: 'Apples cost $1.80 a pound. How much do 3.5 pounds of apples cost?',
    answer: () => F(180, 100).mul(F(35, 10)),
    wrong: [
      { why: 'Misplaced the decimal point', value: () => F(63, 100) },
      { why: 'Gave the price of one pound', value: () => F(180, 100) },
      { why: 'Added $1.80 and 3.5', value: () => F(530, 100) },
      { why: 'Left out the half pound (3 × $1.80)', value: () => F(540, 100) },
    ],
    solution: '3 pounds cost $5.40 and half a pound costs $0.90, so 3.5 pounds cost $6.30.',
  },
  {
    id: 'HM086', topic: T.NT,
    stem: 'The sum of three consecutive odd numbers is 75. What is the largest of the three numbers?',
    answer: () => { const a = range(1, 75).find(a => a % 2 === 1 && a + (a + 2) + (a + 4) === 75); return a + 4; },
    wrong: [
      { why: 'Gave the smallest number', value: () => 23 },
      { why: 'Gave the middle number (75 ÷ 3)', value: () => 25 },
      { why: 'Used consecutive whole numbers instead of odd ones (24, 25, 26)', value: () => 26 },
      { why: 'Added 4 to the middle number', value: () => 29 },
    ],
    solution: 'The middle number is 75 ÷ 3 = 25, so the numbers are 23, 25 and 27. The largest is 27.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: if the largest is 27, the numbers are 23 + 25 + 27 = 75. No other choice works.', test: c => c % 2 === 1 && (c - 4) + (c - 2) + c === 75 },
  },
  {
    id: 'HM087', topic: T.NT,
    stem: 'How many multiples of 6 are between 100 and 200?',
    answer: () => range(101, 199).filter(n => n % 6 === 0).length,
    wrong: [
      { why: 'Was off by one: forgot to count both ends (102 and 198)', value: () => 16 },
      { why: 'Was off by one the other way', value: () => 18 },
      { why: 'Counted all the multiples of 6 up to 200', value: () => Math.floor(200 / 6) },
      { why: 'Counted the multiples of 2 instead', value: () => range(101, 199).filter(n => n % 2 === 0).length },
    ],
    solution: 'The first multiple is 102 = 6 × 17 and the last is 198 = 6 × 33. That is 33 − 17 + 1 = 17 multiples.',
  },
  {
    id: 'HM088', topic: T.NT,
    stem: 'A whole number is divisible by both 6 and 10. Which of these must the number also be divisible by?',
    answer: () => { const hits = [15, 18, 20, 40, 60].filter(d => range(1, 100).every(k => (30 * k) % d === 0)); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Multiplied 6 × 10', value: () => 60 },
      { why: 'Used 2 × 10, but 30 is divisible by 6 and 10 and not by 20', value: () => 20 },
      { why: 'Thought it must be divisible by 4, and so by 40', value: () => 40 },
      { why: null, value: () => 18 },
    ],
    solution: 'The smallest such number is 30, the least common multiple of 6 and 10. Every such number is a multiple of 30, and 15 divides 30. The other choices do not divide 30.',
  },
  {
    id: 'HM089', topic: T.COUNT,
    stem: 'Two different numbers are chosen from 1, 3, 5, 7 and 9 and added. How many different sums are possible?',
    answer: () => { const sums = new Set(); const s = [1, 3, 5, 7, 9]; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) sums.add(s[i] + s[j]); return sums.size; },
    wrong: [
      { why: 'Counted pairs instead of different sums', value: () => 10 },
      { why: 'Counted ordered pairs (1 + 3 and 3 + 1 separately)', value: () => 20 },
      { why: 'Allowed the same number twice and counted order (5 × 5)', value: () => 25 },
      { why: null, value: () => 5 },
    ],
    solution: 'The sums run from 1 + 3 = 4 to 7 + 9 = 16, and every even number in between can be made: 4, 6, 8, 10, 12, 14, 16. That is 7 sums.',
  },
  {
    id: 'HM090', topic: T.COUNT, figure: FIG_FRUIT, format: v => String(v),
    stem: 'The bar graph shows the favorite fruit of every student in a class. What fraction of the class chose grapes?',
    answer: () => F(FRUIT.find(f => f[0] === 'Grapes')[1], FRUIT.reduce((s, f) => s + f[1], 0)),
    wrong: [
      { why: 'Read the oranges bar instead', value: () => F(5, 40) },
      { why: 'Used 100 as the total', value: () => F(15, 100) },
      { why: 'Thought each of the 4 fruits is 1/4', value: () => F(1, 4) },
      { why: 'Compared grapes to the other fruits instead of to the whole class', value: () => F(15, 25) },
    ],
    solution: 'The class has 12 + 8 + 15 + 5 = 40 students. 15 chose grapes, and 15/40 = 3/8.',
  },
  {
    id: 'HM091', topic: T.COUNT,
    stem: 'How many three-digit numbers have at least one digit that is a 7?',
    answer: () => range(100, 999).filter(n => String(n).includes('7')).length,
    wrong: [
      { why: 'Counted only the numbers in the 700s', value: () => 100 },
      { why: 'Used 9 choices for the first digit too (900 − 9 × 9 × 9)', value: () => 900 - 729 },
      { why: 'Added 100 + 90 + 90, counting numbers like 777 more than once', value: () => 100 + 90 + 90 },
      { why: 'Gave the numbers with no 7', value: () => 8 * 9 * 9 },
    ],
    solution: 'Count the numbers with no 7: 8 choices for the first digit (not 0 or 7), 9 for the second, 9 for the third: 648. So 900 − 648 = 252 have at least one 7.',
    shortcut: { kind: 'math', note: 'Count what you don’t want: 8 × 9 × 9 = 648 numbers have no 7, so 900 − 648 = 252 have at least one.', check: () => 900 - 8 * 9 * 9 },
  },
  {
    id: 'HM092', topic: T.GEO, figure: FIG_T,
    stem: 'The T-shaped figure has a top bar 10 units wide and 2 units tall, and a stem 2 units wide. The whole figure is 8 units tall. What is the area of the figure?',
    answer: () => { let k = 0; for (let x = 0; x < 10; x++) for (let y = 0; y < 8; y++) if (y < 2 || (x >= 4 && x < 6)) k++; return k; },
    wrong: [
      { why: 'Found only the top bar', value: () => 10 * 2 },
      { why: 'Added the labeled lengths (10 + 2 + 2 + 8)', value: () => 22 },
      { why: 'Used 2 for the stem’s height too', value: () => 20 + 2 * 2 },
      { why: null, value: () => 28 },
    ],
    solution: 'The bar is 10 × 2 = 20. The stem hangs below it, so it is 8 − 2 = 6 tall: 2 × 6 = 12. Total 20 + 12 = 32.',
  },
  {
    id: 'HM093', topic: T.GEO,
    stem: 'The length of a rectangle is doubled and its width is tripled. The new area is how many times the original area?',
    answer: () => { const ratios = new Set([[3, 5], [4, 7], [10, 2]].map(([l, w]) => (2 * l * 3 * w) / (l * w))); if (ratios.size !== 1) throw new Error('depends on the rectangle'); return [...ratios][0]; },
    wrong: [
      { why: 'Doubled only the length', value: () => 2 },
      { why: 'Tripled only the width', value: () => 3 },
      { why: 'Added 2 and 3 instead of multiplying', value: () => 5 },
      { why: 'Squared the 3', value: () => 9 },
    ],
    solution: 'Area is length × width. Doubling one and tripling the other multiplies the area by 2 × 3 = 6.',
    shortcut: { kind: 'math', note: 'Try a 1-by-1 rectangle: it becomes 2-by-3, so the area goes from 1 to 6.', check: () => 2 * 3 },
  },
  {
    id: 'HM094', topic: T.GEO, figure: FIG_QUAD, format: deg,
    stem: 'Three angles of a four-sided figure measure 85°, 100° and 115°. What is the measure of the fourth angle, x?',
    answer: () => 360 - (85 + 100 + 115),
    wrong: [
      { why: 'Assumed each angle is 360° ÷ 4', value: () => 90 },
      { why: 'Left out the 85° angle', value: () => 360 - 100 - 115 },
      { why: 'Used 540°, the sum for a five-sided figure', value: () => 540 - 300 },
      { why: 'Gave the sum of the three known angles', value: () => 300 },
    ],
    solution: 'The angles of any four-sided figure add up to 360°. 85 + 100 + 115 = 300, so x = 360 − 300 = 60.',
  },
  {
    id: 'HM095', topic: T.GEO, format: v => String(v),
    stem: 'On a map, 1 inch stands for 25 miles. Two towns are 2.4 inches apart on the map. How many miles apart are the towns?',
    answer: () => F(25).mul(F(24, 10)).value,
    wrong: [
      { why: 'Rounded 2.4 to 2.5', value: () => 62.5 },
      { why: 'Rounded 2.4 up to 3', value: () => 75 },
      { why: 'Misplaced the decimal point (25 × 24)', value: () => 600 },
      { why: null, value: () => 240 },
    ],
    solution: '2 inches stand for 50 miles and 0.4 inch stands for 10 miles, so 2.4 inches stand for 60 miles.',
  },
  {
    id: 'HM096', topic: T.RATE,
    stem: 'A car uses 3 gallons of gas to travel 84 miles. At the same rate, how many gallons does it use to travel 252 miles?',
    answer: () => F(252).div(F(84, 3)).value,
    wrong: [
      { why: 'Kept the same 3 gallons', value: () => 3 },
      { why: 'Gave the miles per gallon', value: () => 84 / 3 },
      { why: 'Divided 252 by 3', value: () => 84 },
      { why: null, value: () => 12 },
    ],
    solution: 'The car goes 84 ÷ 3 = 28 miles per gallon. 252 ÷ 28 = 9 gallons.',
    shortcut: { kind: 'math', note: '252 is exactly 3 × 84, so the car needs 3 times the gas: 3 × 3 = 9 gallons.', check: () => (252 / 84) * 3 },
  },
  {
    id: 'HM097', topic: T.RATE,
    stem: 'Jen’s average score on 4 tests is 85. What score does she need on her 5th test to raise her average to 87?',
    answer: () => 5 * 87 - 4 * 85,
    wrong: [
      { why: 'Gave the new average itself', value: () => 87 },
      { why: 'Added 2 to the new average', value: () => 89 },
      { why: 'Added 2 points for each of the 4 old tests to 85', value: () => 85 + 4 * 2 },
      { why: 'Added 2 points for each of the 5 tests to 87', value: () => 87 + 5 * 2 },
    ],
    solution: 'Her 4 scores total 4 × 85 = 340. To average 87 on 5 tests she needs 5 × 87 = 435 in all, so she needs 435 − 340 = 95.',
  },
  {
    id: 'HM098', topic: T.RATE,
    stem: 'Pens are sold at 3 for $2. How many pens can you buy with $14?',
    answer: () => (14 / 2) * 3,
    wrong: [
      { why: 'Gave the number of groups (14 ÷ 2)', value: () => 7 },
      { why: 'Flipped the rate (14 ÷ 3 × 2, rounded)', value: () => Math.floor((14 / 3) * 2) },
      { why: 'Assumed $1 per pen', value: () => 14 },
      { why: null, value: () => 18 },
    ],
    solution: '$14 buys 14 ÷ 2 = 7 groups of 3 pens: 7 × 3 = 21 pens.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: the number of pens must be a multiple of 3, and 21 pens = 7 groups × $2 = $14.', test: n => n % 3 === 0 && (n / 3) * 2 === 14 },
  },
  {
    id: 'HM099', topic: T.ALG, order: ['Ann', 'Bo', 'Cy', 'Bo or Cy', 'It cannot be told'],
    stem: 'Ann, Bo and Cy each have one different pet: a cat, a dog or a fish. Ann’s pet is not the dog. Bo is allergic to cats and fish. Cy’s pet does not have fur. Who has the cat?',
    answer: () => {
      const pets = ['cat', 'dog', 'fish'];
      const ok = perms(pets).filter(([a, b, c]) => a !== 'dog' && b !== 'cat' && b !== 'fish' && c === 'fish');
      if (ok.length !== 1) throw new Error(`${ok.length} answers`);
      return ['Ann', 'Bo', 'Cy'][ok[0].indexOf('cat')];
    },
    wrong: [
      { why: 'Misread the allergy clue as Bo liking cats', value: () => 'Bo' },
      { why: 'Missed that “no fur” means Cy has the fish', value: () => 'Cy' },
      { why: 'Used only the first clue (Ann does not have the dog)', value: () => 'Bo or Cy' },
      { why: 'Thought more clues were needed', value: () => 'It cannot be told' },
    ],
    solution: 'Bo can’t have the cat or fish, so Bo has the dog. Cy’s pet has no fur, so Cy has the fish. That leaves the cat for Ann.',
  },
  {
    id: 'HM100', topic: T.ALG,
    stem: 'Which whole number n makes both of these true: 4n − 3 > 25 and n < 9?',
    answer: () => { const hits = range(0, 20).filter(n => 4 * n - 3 > 25 && n < 9); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Treated > as ≥ (4 × 7 − 3 = 25 exactly)', value: () => 7 },
      { why: 'Treated < 9 as ≤ 9', value: () => 9 },
      { why: 'Checked only the first statement', value: () => 10 },
      { why: null, value: () => 11 },
    ],
    solution: '4n − 3 > 25 means 4n > 28, so n > 7. Together with n < 9, the only whole number is n = 8.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: 4 × 8 − 3 = 29 is greater than 25 and 8 is less than 9. 7 gives exactly 25, and the others are not less than 9.', test: n => 4 * n - 3 > 25 && n < 9 },
  },
];
