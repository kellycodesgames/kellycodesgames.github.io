// Problems 21–40. Same rules as problems-01-20.mjs: answer() works the answer out independently,
// each wrong value() makes the named mistake, and shortcut checks prove the shortcut works.
import { F, Frac } from './frac.mjs';
import { TOPICS as T } from './problems-01-20.mjs';
import { svgWrap, text, poly, line, squareGrid, SHADE, FILL } from './figures.mjs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const money = v => `$${Number(Frac.of(v).value).toFixed(2)}`;
const mixed = v => { const f = Frac.of(v); if (f.d === 1) return String(f.n); const w = Math.floor(f.n / f.d), r = f.n - w * f.d; return w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
const clock = m => { const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1; return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`; };
const digitSum = n => String(n).split('').reduce((s, d) => s + Number(d), 0);
const perms = a => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));

// ---------- figures ----------
const FIG_SQUARE_TRI = svgWrap(260, 260, `
  ${poly([[30, 30], [230, 30], [230, 230], [30, 230]])}
  ${poly([[30, 230], [230, 230], [90, 30]], SHADE)}
  ${text(60, 22, '3')}${text(160, 22, '7')}${text(130, 252, '10')}${text(15, 135, '10')}
  ${text(90, 22, 'P', 'middle', 14).replace('y="22"', 'y="48"')}`, 'A 10 by 10 square. A shaded triangle has its base along the bottom side and its top corner at point P on the top side, which splits the top side into lengths 3 and 7.');

const FIG_STRAIGHT = svgWrap(320, 170, `
  ${line([20, 140], [300, 140])}
  ${line([160, 140], [300, 64])}${line([160, 140], [100, 20])}
  <circle cx="160" cy="140" r="3" fill="#1d2a35"/>
  ${text(232, 132, 'x°')}${text(176, 86, '3x°')}${text(92, 118, '2x°')}`, 'Three angles meet at a point on a straight line. Reading from right to left they measure x degrees, 3x degrees and 2x degrees.');

export const problems = [
  {
    id: 'HM021', topic: T.ARITH,
    stem: 'What is the value of 37 × 25 + 37 × 75?',
    answer: () => 37 * 25 + 37 * 75,
    wrong: [
      { why: 'Added 37 and 100 instead of multiplying', value: () => 37 + 100 },
      { why: 'Stopped after 37 × 25', value: () => 37 * 25 },
      { why: 'Added 75 to 37 × 25 instead of 37 × 75', value: () => 37 * 25 + 75 },
      { why: 'Slipped in the long multiplication: wrote 37 × 75 as 2,675', value: () => 37 * 25 + 2675 },
    ],
    solution: 'Both parts multiply 37, so 37 × 25 + 37 × 75 = 37 × (25 + 75) = 37 × 100 = 3,700.',
    shortcut: { kind: 'math', note: 'Pull out the common factor: 37 × (25 + 75) = 37 × 100 = 3,700. No long multiplication needed.', check: () => 37 * (25 + 75) },
  },
  {
    id: 'HM022', topic: T.ARITH,
    stem: 'Which of these is closest to 0.48 × 61.2?',
    answer: () => { const exact = 0.48 * 61.2; return [0.3, 3, 30, 300, 3000].reduce((b, c) => (Math.abs(c - exact) < Math.abs(b - exact) ? c : b)); },
    wrong: [
      { why: 'Moved the decimal point one place too far left', value: () => 3 },
      { why: 'Moved the decimal point one place too far right', value: () => 300 },
      { why: 'Ignored the decimal point in 0.48 (48 × 61 is about 3,000)', value: () => 3000 },
      { why: 'Moved the decimal point two places too far left', value: () => 0.3 },
    ],
    solution: '0.48 is about one half and 61.2 is about 60, so the product is about 30. (Exactly, 0.48 × 61.2 = 29.376.)',
    shortcut: { kind: 'estimate', note: 'Estimate: 0.48 is about ½ and 61.2 is about 60, so the answer is about 30. Only one choice is near 30.', estimate: 30 },
  },
  {
    id: 'HM023', topic: T.ARITH,
    stem: 'What is 18% of 50 plus 50% of 18?',
    answer: () => F(18, 100).mul(50).add(F(50, 100).mul(18)),
    wrong: [
      { why: 'Added 18 to 18% of 50 instead of adding 50% of 18', value: () => F(18, 100).mul(50).add(18) },
      { why: 'Added the numbers 18 and 50', value: () => 68 },
      { why: 'Placed the decimal wrongly: 18% of 50 as 90', value: () => 90 + 9 },
      { why: 'Forgot the percents and multiplied 18 × 50', value: () => 18 * 50 },
    ],
    solution: '18% of 50 is 9, and 50% of 18 is also 9. The total is 18.',
    shortcut: { kind: 'math', note: 'x% of y always equals y% of x, so both parts equal 50% of 18 = 9. The total is 18.', check: () => 2 * (18 / 2) },
  },
  {
    id: 'HM024', topic: T.ARITH,
    stem: 'Mia read 2/5 of a book on Monday and 1/3 of the book on Tuesday. She has 48 pages left. How many pages are in the book?',
    answer: () => range(1, 1000).find(n => F(n).mul(F(1).sub(F(2, 5)).sub(F(1, 3))).eq(48)),
    wrong: [
      { why: 'Gave only the pages read on Monday', value: () => F(180).mul(F(2, 5)) },
      { why: 'Took 1/3 of the pages left after Monday, not 1/3 of the book', value: () => F(48).div(F(3, 5).mul(F(2, 3))) },
      { why: 'Gave the number of pages she had read', value: () => 180 - 48 },
      { why: 'Treated the 48 pages as 1/4 of the book', value: () => 48 * 4 },
    ],
    solution: 'She read 2/5 + 1/3 = 6/15 + 5/15 = 11/15 of the book, so 4/15 is left. 4/15 of the book is 48 pages, so 1/15 is 12 pages and the book has 180 pages.',
  },
  {
    id: 'HM025', topic: T.ARITH, format: money,
    stem: 'A pen costs $1.35 and a notebook costs $2.80. Jo buys 3 pens and 2 notebooks and pays with a $20 bill. How much change does Jo get?',
    answer: () => F(2000 - (3 * 135 + 2 * 280), 100),
    wrong: [
      { why: 'Swapped the numbers: 2 pens and 3 notebooks', value: () => F(2000 - (2 * 135 + 3 * 280), 100) },
      { why: 'Gave the total cost instead of the change', value: () => F(3 * 135 + 2 * 280, 100) },
      { why: 'Slipped multiplying 3 × $1.35 (got $3.95)', value: () => F(2000 - (395 + 2 * 280), 100) },
      { why: 'Bought one pen and one notebook', value: () => F(2000 - (135 + 280), 100) },
    ],
    solution: '3 pens cost $4.05 and 2 notebooks cost $5.60, for a total of $9.65. Change: $20.00 − $9.65 = $10.35.',
  },
  {
    id: 'HM026', topic: T.NT,
    stem: 'What is the greatest common factor of 84 and 126?',
    answer: () => Math.max(...range(1, 84).filter(d => 84 % d === 0 && 126 % d === 0)),
    wrong: [
      { why: 'Found a common factor but missed the factor 3 (2 × 7)', value: () => 14 },
      { why: 'Found a common factor but missed the factor 2 (3 × 7)', value: () => 21 },
      { why: 'Found the least common multiple instead', value: () => (84 * 126) / 42 },
      { why: 'Found a common factor but missed the factor 7 (2 × 3)', value: () => 6 },
    ],
    solution: '84 = 2 × 2 × 3 × 7 and 126 = 2 × 3 × 3 × 7. The shared factors are 2, 3 and 7, so the greatest common factor is 2 × 3 × 7 = 42.',
  },
  {
    id: 'HM027', topic: T.NT,
    stem: 'What is the remainder when 2,026 is divided by 9?',
    answer: () => 2026 % 9,
    wrong: [
      { why: 'Used the last digit as the remainder', value: () => 6 },
      { why: 'Gave the digit sum 2 + 0 + 2 + 6 without dividing it by 9', value: () => 10 },
      { why: 'Gave the quotient instead of the remainder', value: () => Math.floor(2026 / 9) },
      { why: 'Subtracted the remainder from 9', value: () => 9 - (2026 % 9) },
    ],
    solution: '9 × 225 = 2,025, so 2,026 = 9 × 225 + 1. The remainder is 1.',
    shortcut: { kind: 'math', note: 'A number leaves the same remainder when divided by 9 as its digit sum does: 2 + 0 + 2 + 6 = 10, and 10 ÷ 9 leaves 1.', check: () => digitSum(2026) % 9 },
  },
  {
    id: 'HM028', topic: T.NT,
    stem: 'How many prime numbers are between 50 and 80?',
    answer: () => range(51, 79).filter(n => range(2, n - 1).every(d => n % d !== 0)).length,
    wrong: [
      { why: 'Counted 57 as prime (57 = 3 × 19)', value: () => 8 },
      { why: 'Counted both 51 and 57 as prime', value: () => 9 },
      { why: 'Left out 79 at the end of the range', value: () => 6 },
      { why: 'Counted all the odd numbers', value: () => range(51, 79).filter(n => n % 2).length },
    ],
    solution: 'The primes are 53, 59, 61, 67, 71, 73 and 79: seven of them. Watch out for 51 = 3 × 17, 57 = 3 × 19 and 77 = 7 × 11.',
  },
  {
    id: 'HM029', topic: T.COUNT, format: v => String(v),
    stem: 'Two fair number cubes, each numbered 1 to 6, are rolled. What is the probability that at least one of them shows a 6?',
    answer: () => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a === 6 || b === 6) k++; return F(k, 36); },
    wrong: [
      { why: 'Found the chance that both show a 6', value: () => F(1, 36) },
      { why: 'Forgot to count the roll where both show a 6', value: () => F(10, 36) },
      { why: 'Added 1/6 + 1/6, counting the double 6 twice', value: () => F(1, 6).add(F(1, 6)) },
      { why: 'Found the chance that neither shows a 6', value: () => F(25, 36) },
    ],
    solution: 'There are 36 equally likely rolls. Rolls with a 6 on the first cube: 6. With a 6 on the second: 6. The roll 6-6 is in both lists, so 6 + 6 − 1 = 11. The probability is 11/36.',
    shortcut: { kind: 'math', note: 'Count what you don’t want: the chance of no 6 is 5/6 × 5/6 = 25/36, so the chance of at least one 6 is 1 − 25/36 = 11/36.', check: () => F(1).sub(F(5, 6).mul(F(5, 6))) },
  },
  {
    id: 'HM030', topic: T.COUNT,
    stem: 'A club with 8 members chooses a president and a vice president. The same person cannot hold both jobs. How many different ways can they be chosen?',
    answer: () => { let k = 0; for (let p = 0; p < 8; p++) for (let v = 0; v < 8; v++) if (p !== v) k++; return k; },
    wrong: [
      { why: 'Treated the two jobs as the same (counted pairs only once)', value: () => 28 },
      { why: 'Let one person hold both jobs (8 × 8)', value: () => 64 },
      { why: 'Added instead of multiplying (8 + 8)', value: () => 16 },
      { why: 'Added instead of multiplying (8 + 7)', value: () => 15 },
    ],
    solution: 'There are 8 choices for president. Then 7 people are left for vice president. 8 × 7 = 56.',
  },
  {
    id: 'HM031', topic: T.COUNT, figure: squareGrid(3),
    stem: 'How many squares of any size can be found in the 3-by-3 grid shown?',
    answer: () => { let k = 0; for (let s = 1; s <= 3; s++) for (let x = 0; x + s <= 3; x++) for (let y = 0; y + s <= 3; y++) k++; return k; },
    wrong: [
      { why: 'Counted only the 9 small squares', value: () => 9 },
      { why: 'Counted the small squares and the whole grid but missed the 2-by-2 squares', value: () => 10 },
      { why: 'Forgot the whole grid itself (9 + 4)', value: () => 13 },
      { why: 'Counted only squares bigger than the small ones (4 + 1)', value: () => 5 },
    ],
    solution: '1-by-1 squares: 9. 2-by-2 squares: 4 (they overlap). 3-by-3: 1. Total 9 + 4 + 1 = 14.',
  },
  {
    id: 'HM032', topic: T.GEO,
    stem: 'A square has the same perimeter as a rectangle that is 10 inches long and 6 inches wide. What is the area of the square, in square inches?',
    answer: () => { const side = (2 * (10 + 6)) / 4; return side * side; },
    wrong: [
      { why: 'Gave the rectangle’s area', value: () => 60 },
      { why: 'Used half the perimeter (16) as the side', value: () => 16 * 16 },
      { why: 'Squared the whole perimeter', value: () => 32 * 32 },
      { why: 'Used the rectangle’s long side as the square’s side', value: () => 100 },
    ],
    solution: 'The rectangle’s perimeter is 2 × (10 + 6) = 32 inches. The square’s side is 32 ÷ 4 = 8 inches, so its area is 8 × 8 = 64 square inches.',
  },
  {
    id: 'HM033', topic: T.GEO, figure: FIG_SQUARE_TRI,
    stem: 'The figure shows a 10-by-10 square. The shaded triangle has its base along the bottom of the square and its top corner at point P on the top side. What is the area of the shaded triangle?',
    answer: () => { const pts = [[0, 0], [10, 0], [3, 10]]; const [[a, b], [c, d], [e, f]] = pts; return Math.abs(a * (d - f) + c * (f - b) + e * (b - d)) / 2; },
    wrong: [
      { why: 'Used 3 as the base: ½ × 3 × 10', value: () => 15 },
      { why: 'Took a quarter of the square', value: () => 25 },
      { why: 'Used 3 as the base and forgot the ½', value: () => 30 },
      { why: 'Used 7 as the base: ½ × 7 × 10', value: () => 35 },
    ],
    solution: 'The triangle’s base is the whole bottom side, 10. Its height is the distance from P down to the bottom, 10. Area = ½ × 10 × 10 = 50.',
    shortcut: { kind: 'math', note: 'Where P sits doesn’t matter: the base is 10 and the height is 10, so the triangle is always half the square, 100 ÷ 2 = 50. The 3 and 7 are not needed.', check: () => (10 * 10) / 2 },
  },
  {
    id: 'HM034', topic: T.GEO, figure: FIG_STRAIGHT, format: v => `${v}`,
    stem: 'Three angles meet at a point on a straight line, as shown. They measure x°, 2x° and 3x°. What is the value of x?',
    answer: () => range(1, 180).find(x => x + 2 * x + 3 * x === 180),
    wrong: [
      { why: 'Used 90° for a straight line (6x = 90)', value: () => 15 },
      { why: 'Gave the 3x° angle instead of x', value: () => 90 },
      { why: 'Gave the 2x° angle instead of x', value: () => 60 },
      { why: 'Counted only four parts (4x = 180)', value: () => 45 },
    ],
    solution: 'Angles on a straight line add to 180°: x + 2x + 3x = 6x = 180, so x = 30.',
  },
  {
    id: 'HM035', topic: T.GEO,
    stem: 'A fish tank shaped like a box is 50 cm long, 30 cm wide and 40 cm tall. How many liters of water does it hold when full? (1 liter = 1,000 cubic centimeters)',
    answer: () => (50 * 30 * 40) / 1000,
    wrong: [
      { why: 'Divided by 100 instead of 1,000', value: () => (50 * 30 * 40) / 100 },
      { why: 'Divided by 10 instead of 1,000', value: () => (50 * 30 * 40) / 10 },
      { why: 'Forgot to change cubic centimeters to liters', value: () => 50 * 30 * 40 },
      { why: 'Added the three measurements', value: () => 50 + 30 + 40 },
    ],
    solution: 'Volume = 50 × 30 × 40 = 60,000 cubic centimeters. Each liter is 1,000 cubic centimeters, so the tank holds 60,000 ÷ 1,000 = 60 liters.',
  },
  {
    id: 'HM036', topic: T.RATE, format: clock,
    stem: 'A train leaves at 9:40 a.m. and travels 210 miles at a steady 60 miles per hour. At what time does it arrive?',
    answer: () => 9 * 60 + 40 + (210 / 60) * 60,
    wrong: [
      { why: 'Read 3.5 hours as 3 hours 50 minutes', value: () => 9 * 60 + 40 + 3 * 60 + 50 },
      { why: 'Dropped the half hour (3 hours)', value: () => 9 * 60 + 40 + 180 },
      { why: 'Rounded the trip up to 4 hours', value: () => 9 * 60 + 40 + 240 },
      { why: 'Divided 210 by 50 instead of 60 (4.2 hours)', value: () => 9 * 60 + 40 + (210 / 50) * 60 },
    ],
    solution: 'The trip takes 210 ÷ 60 = 3.5 hours = 3 hours 30 minutes. 9:40 a.m. + 3 hours = 12:40 p.m., + 30 minutes = 1:10 p.m.',
  },
  {
    id: 'HM037', topic: T.RATE, format: mixed,
    stem: 'A recipe uses 3 cups of flour for every 2 cups of sugar. How many cups of flour are needed with 7 cups of sugar?',
    answer: () => F(7).mul(F(3, 2)),
    wrong: [
      { why: 'Flipped the ratio (7 × 2/3)', value: () => F(7).mul(F(2, 3)) },
      { why: 'Kept the same difference instead of the same ratio (7 + 1)', value: () => F(8) },
      { why: 'Multiplied 7 by 2', value: () => F(14) },
      { why: 'Multiplied 7 by 3', value: () => F(21) },
    ],
    solution: 'Flour is 3/2 of the sugar. 3/2 × 7 = 21/2 = 10 1/2 cups.',
  },
  {
    id: 'HM038', topic: T.RATE,
    stem: 'Museum tickets cost $8 for adults and $5 for children. A group of 12 people paid $75 in all. How many adults were in the group?',
    answer: () => range(0, 12).find(a => 8 * a + 5 * (12 - a) === 75),
    wrong: [
      { why: 'Gave the number of children', value: () => 12 - 5 },
      { why: 'Divided $75 by $8 and rounded', value: () => Math.round(75 / 8) },
      { why: 'Stopped at 3 × (adults) = 15 and gave 15', value: () => 15 },
      { why: 'Assumed half the group were adults', value: () => 6 },
    ],
    solution: 'If all 12 were children, the cost would be $60. Each adult adds $3 more, and $75 − $60 = $15 extra, so there are 15 ÷ 3 = 5 adults.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: 5 adults and 7 children cost $40 + $35 = $75. No other choice works.', test: a => Number.isInteger(a) && a <= 12 && 8 * a + 5 * (12 - a) === 75 },
  },
  {
    id: 'HM039', topic: T.ARITH,
    stem: 'What is the sum 47 + 48 + 49 + 50 + 51 + 52 + 53?',
    answer: () => range(47, 53).reduce((s, n) => s + n, 0),
    wrong: [
      { why: 'Gave the average instead of the sum', value: () => 50 },
      { why: 'Added only the first and last numbers', value: () => 47 + 53 },
      { why: 'Miscounted 6 numbers (6 × 50)', value: () => 6 * 50 },
      { why: 'Used the wrong middle number (7 × 49)', value: () => 7 * 49 },
    ],
    solution: 'Pair the numbers from the outside in: 47 + 53, 48 + 52 and 49 + 51 each make 100, plus the 50 in the middle: 350.',
    shortcut: { kind: 'math', note: 'For evenly spaced numbers, the sum is the middle number times how many there are: 7 × 50 = 350.', check: () => 7 * 50 },
  },
  {
    id: 'HM040', topic: T.ALG, order: ['Ben', 'Ann', 'Cal', 'Dee', 'Eve'],
    stem: 'Five friends ran a race, and there were no ties. Ann finished ahead of Ben. Cal finished right after Dee. Ben finished ahead of Dee. Eve finished last. Who finished second?',
    answer: () => {
      const ok = perms(['Ann', 'Ben', 'Cal', 'Dee', 'Eve']).filter(o => o.indexOf('Ann') < o.indexOf('Ben') && o.indexOf('Cal') === o.indexOf('Dee') + 1 && o.indexOf('Ben') < o.indexOf('Dee') && o[4] === 'Eve');
      if (ok.length !== 1) throw new Error(`${ok.length} possible orders`);
      return ok[0][1];
    },
    wrong: [
      { why: 'Gave the winner instead of second place', value: () => 'Ann' },
      { why: 'Read “Cal right after Dee” as “Cal right before Dee”', value: () => 'Cal' },
      { why: 'Mixed up “Ben ahead of Dee” and put Dee second', value: () => 'Dee' },
      { why: null, value: () => 'Eve' },
    ],
    solution: 'Eve is 5th. Ann is ahead of Ben, and Ben is ahead of Dee, with Cal right after Dee. The only order is Ann, Ben, Dee, Cal, Eve, so Ben is second.',
  },
];
