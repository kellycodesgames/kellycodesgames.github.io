// Problems 41–60. Same rules as the other problem files.
import { F, Frac } from './frac.mjs';
import { TOPICS as T } from './problems-01-20.mjs';
import { svgWrap, text, poly, line, SHADE, FILL } from './figures.mjs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mixed = v => { const f = Frac.of(v); if (f.d === 1) return String(f.n); const w = Math.floor(f.n / f.d), r = f.n - w * f.d; return w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
const pct = v => `${mixed(v)}%`;
const deg = v => `${v}°`;
const comma = v => Number(v).toLocaleString('en-US');

// ---------- figures ----------
const FIG_RUG = svgWrap(300, 230, `
  ${poly([[30, 30], [270, 30], [270, 210], [30, 210]], SHADE)}
  ${poly([[70, 70], [230, 70], [230, 170], [70, 170]], '#ffffff')}
  ${text(150, 24, '12 ft')}${text(16, 124, '9 ft', 'middle')}
  ${line([150, 30], [150, 70], 'stroke-dasharray="4 3"')}${text(162, 56, '2 ft', 'start', 14)}`, 'A 12 foot by 9 foot rectangular rug. A shaded border 2 feet wide runs all the way around a white center.');

const FIG_ISO = svgWrap(280, 220, `
  ${poly([[140, 25], [40, 195], [240, 195]])}
  ${line([84, 104], [96, 112])}${line([196, 104], [184, 112])}
  ${text(140, 62, '40°')}${text(140, 16, 'A')}${text(28, 210, 'B')}${text(252, 210, 'C')}`, 'Triangle ABC with AB equal to AC, shown by tick marks. Angle A is 40 degrees.');

const STAIR = [[0, 0], [10, 0], [10, 2], [7, 2], [7, 4], [4, 4], [4, 6], [0, 6]];
const FIG_STAIR = svgWrap(300, 220, `
  ${poly(STAIR.map(([x, y]) => [30 + x * 24, 190 - y * 26]))}
  ${text(150, 212, '10')}${text(16, 116, '6')}`, 'A staircase-shaped figure 10 units wide along the bottom and 6 units tall on the left side. The other edges step down to the right. All corners are right angles.');

const stick = (a, b) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#a5361f" stroke-width="5" stroke-linecap="round"/>`;
function toothpicks(n) { let b = ''; const s = 40, x0 = 20, y0 = 20; for (let i = 0; i <= n; i++) b += stick([x0 + i * s, y0 + 3], [x0 + i * s, y0 + s - 3]); for (let i = 0; i < n; i++) b += stick([x0 + i * s + 4, y0], [x0 + i * s + s - 4, y0]) + stick([x0 + i * s + 4, y0 + s], [x0 + i * s + s - 4, y0 + s]); return b; }
const FIG_TOOTH = svgWrap(420, 90, `<g>${toothpicks(1)}</g><g transform="translate(90 0)">${toothpicks(2)}</g><g transform="translate(220 0)">${toothpicks(3)}</g>
  ${text(40, 80, '1 square', 'middle', 13)}${text(150, 80, '2 squares', 'middle', 13)}${text(300, 80, '3 squares', 'middle', 13)}`, 'Squares made of toothpicks in a row: 1 square uses 4 toothpicks, 2 squares use 7, and 3 squares use 10.');

export const problems = [
  {
    id: 'HM041', topic: T.ARITH, format: comma,
    stem: 'What is 125 × 36 × 8?',
    answer: () => 125 * 36 * 8,
    wrong: [
      { why: 'Added the numbers instead of multiplying', value: () => 125 + 36 + 8 },
      { why: 'Dropped a zero', value: () => (125 * 36 * 8) / 10 },
      { why: 'Forgot to multiply by 8', value: () => 125 * 36 },
      { why: 'Rounded 125 down to 100', value: () => 100 * 36 * 8 },
    ],
    solution: '125 × 8 = 1,000, so the product is 36 × 1,000 = 36,000.',
    shortcut: { kind: 'math', note: 'Multiply in a friendly order: 125 × 8 = 1,000, then 1,000 × 36 = 36,000.', check: () => 125 * 8 * 36 },
  },
  {
    id: 'HM042', topic: T.ARITH, format: comma,
    stem: 'Which of these is closest to 6,012 ÷ 0.49?',
    answer: () => { const exact = 6012 / 0.49; return [120, 1200, 3000, 12000, 120000].reduce((b, c) => (Math.abs(c - exact) < Math.abs(b - exact) ? c : b)); },
    wrong: [
      { why: 'Multiplied by ½ instead of dividing by ½', value: () => 3000 },
      { why: 'Moved the decimal point one place the wrong way', value: () => 1200 },
      { why: 'Moved the decimal point two places the wrong way', value: () => 120 },
      { why: 'Moved the decimal point one place too far right', value: () => 120000 },
    ],
    solution: 'Dividing by about ½ is the same as doubling, so 6,012 ÷ 0.49 is a bit more than 12,000. (Exactly, it is about 12,269.)',
    shortcut: { kind: 'estimate', note: 'Estimate: dividing by 0.49 is about the same as dividing by ½, which doubles the number: about 12,000.', estimate: 12000 },
  },
  {
    id: 'HM043', topic: T.ARITH, format: pct,
    stem: 'The price of a shirt dropped from $40 to $30. By what percent did the price drop?',
    answer: () => F(40 - 30, 40).mul(100),
    wrong: [
      { why: 'Used the dollar drop, 10, as the percent', value: () => F(10) },
      { why: 'Divided the drop by the new price instead of the old one', value: () => F(10, 30).mul(100) },
      { why: 'Found the new price as a percent of the old price', value: () => F(30, 40).mul(100) },
      { why: 'Divided the old price by the new price', value: () => F(40, 30).mul(100) },
    ],
    solution: 'The price dropped $10. As a fraction of the original $40, that is 10/40 = 1/4 = 25%.',
  },
  {
    id: 'HM044', topic: T.ARITH, format: comma,
    stem: 'What is 102 × 98?',
    answer: () => 102 * 98,
    wrong: [
      { why: 'Assumed it equals 100 × 100', value: () => 10000 },
      { why: 'Subtracted 2 instead of 2 × 2 from 10,000', value: () => 10000 - 2 },
      { why: 'Added 2 × 2 instead of subtracting it', value: () => 10000 + 4 },
      { why: 'Slipped in the long multiplication (wrote 102 × 8 as 776)', value: () => 102 * 90 + 776 },
    ],
    solution: '102 × 98 = (100 + 2) × (100 − 2) = 10,000 − 4 = 9,996.',
    shortcut: { kind: 'math', note: 'Both numbers are 2 away from 100: (100 + 2)(100 − 2) = 100 × 100 − 2 × 2 = 9,996.', check: () => 100 * 100 - 2 * 2 },
  },
  {
    id: 'HM045', topic: T.ARITH, format: comma,
    stem: 'What is the value of 48 ÷ 4 × 3 − 2²?',
    answer: () => (48 / 4) * 3 - 2 ** 2,
    wrong: [
      { why: 'Thought 2² means 2', value: () => (48 / 4) * 3 - 2 },
      { why: 'Left off the 2² part', value: () => (48 / 4) * 3 },
      { why: 'Added 2² instead of subtracting', value: () => (48 / 4) * 3 + 4 },
      { why: 'Subtracted before squaring: (36 − 2)²', value: () => (36 - 2) ** 2 },
    ],
    solution: 'Exponents first: 2² = 4. Then divide and multiply from left to right: 48 ÷ 4 = 12 and 12 × 3 = 36. Finally 36 − 4 = 32.',
  },
  {
    id: 'HM046', topic: T.NT, format: comma,
    stem: 'Which of these numbers is divisible by both 4 and 9?',
    answer: () => { const hits = [1224, 1236, 1240, 1242, 1422].filter(n => n % 4 === 0 && n % 9 === 0); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Checked the digit sum for 3 instead of 9 (1 + 2 + 3 + 6 = 12)', value: () => 1236 },
      { why: 'Checked only the rule for 4', value: () => 1240 },
      { why: 'Passed the rule for 9 but only checked that it is even for 4 (42 is not a multiple of 4)', value: () => 1242 },
      { why: 'Passed the rule for 9 but only checked that it is even for 4 (22 is not a multiple of 4)', value: () => 1422 },
    ],
    solution: 'Divisible by 4: the last two digits form a multiple of 4. Divisible by 9: the digits add to a multiple of 9. 1,224 passes both (24 is a multiple of 4, and 1 + 2 + 2 + 4 = 9).',
    shortcut: { kind: 'quick-test', note: 'Use divisibility rules instead of dividing: last two digits a multiple of 4, and digit sum a multiple of 9. Only 1,224 passes both.', test: n => Number(String(n).slice(-2)) % 4 === 0 && String(n).split('').reduce((s, d) => s + Number(d), 0) % 9 === 0 },
  },
  {
    id: 'HM047', topic: T.NT, format: comma,
    stem: 'What is the least common multiple of 12, 18 and 30?',
    answer: () => range(1, 10000).find(n => n % 12 === 0 && n % 18 === 0 && n % 30 === 0),
    wrong: [
      { why: 'Multiplied 12 × 18', value: () => 12 * 18 },
      { why: 'Multiplied the least common multiple of 12 and 18 (36) by 10', value: () => 360 },
      { why: 'Multiplied the two largest numbers, 18 × 30', value: () => 18 * 30 },
      { why: 'Multiplied all three numbers', value: () => 12 * 18 * 30 },
    ],
    solution: '12 = 2² × 3, 18 = 2 × 3², 30 = 2 × 3 × 5. Take the highest power of each prime: 2² × 3² × 5 = 180.',
  },
  {
    id: 'HM048', topic: T.NT,
    stem: 'When a whole number is divided by 5, the remainder is 3. What is the remainder when 4 times that number is divided by 5?',
    answer: () => { const rs = new Set(range(0, 200).filter(n => n % 5 === 3).map(n => (4 * n) % 5)); if (rs.size !== 1) throw new Error('not unique'); return [...rs][0]; },
    wrong: [
      { why: 'Kept the same remainder', value: () => 3 },
      { why: 'Multiplied the remainder by 4 but did not divide 12 by 5', value: () => 12 },
      { why: 'Used the 4 as the remainder', value: () => 4 },
      { why: null, value: () => 0 },
    ],
    solution: 'Try a number with remainder 3, such as 8. Then 4 × 8 = 32, and 32 ÷ 5 leaves remainder 2. In general, 4 × 3 = 12 leaves remainder 2.',
  },
  {
    id: 'HM049', topic: T.COUNT,
    stem: 'How many two-digit numbers have a tens digit that is greater than the ones digit? (For example, 72 is one of them.)',
    answer: () => range(10, 99).filter(n => Math.floor(n / 10) > n % 10).length,
    wrong: [
      { why: 'Did not allow 0 as the ones digit (left out 10, 20, 30, …)', value: () => range(10, 99).filter(n => Math.floor(n / 10) > n % 10 && n % 10 !== 0).length },
      { why: 'Also counted numbers with equal digits, like 33', value: () => range(10, 99).filter(n => Math.floor(n / 10) >= n % 10).length },
      { why: 'Counted all numbers with two different digits', value: () => range(10, 99).filter(n => Math.floor(n / 10) !== n % 10).length },
      { why: 'Counted all two-digit numbers', value: () => 90 },
    ],
    solution: 'Count by tens digit: tens digit 1 allows ones digit 0 (1 number); tens digit 2 allows 0 or 1 (2 numbers); and so on up to tens digit 9 (9 numbers). 1 + 2 + … + 9 = 45.',
  },
  {
    id: 'HM050', topic: T.COUNT, format: v => String(v),
    stem: 'A fair coin is flipped 4 times. What is the probability of getting at least one head?',
    answer: () => { let k = 0; for (let m = 0; m < 16; m++) if (m > 0) k++; return F(k, 16); },
    wrong: [
      { why: 'Found the chance of no heads at all', value: () => F(1, 16) },
      { why: 'Found the chance of exactly one head', value: () => F(4, 16) },
      { why: 'Used ½ because each flip is 50–50', value: () => F(1, 2) },
      { why: 'Found the chance of at least two heads', value: () => F(11, 16) },
    ],
    solution: 'There are 2 × 2 × 2 × 2 = 16 equally likely outcomes. Only one of them, TTTT, has no heads, so 15 of the 16 have at least one head: 15/16.',
    shortcut: { kind: 'math', note: 'Count what you don’t want: only TTTT has no heads, so the answer is 1 − 1/16 = 15/16.', check: () => F(1).sub(F(1, 16)) },
  },
  {
    id: 'HM051', topic: T.COUNT,
    stem: 'A pizza shop offers 3 kinds of crust and 4 toppings. A pizza has 1 crust and 2 different toppings. How many different pizzas are possible?',
    answer: () => { let k = 0; for (let c = 0; c < 3; c++) for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) k++; return k; },
    wrong: [
      { why: 'Counted the order of the two toppings (3 × 4 × 3)', value: () => 3 * 4 * 3 },
      { why: 'Multiplied 3 × 4 × 2', value: () => 3 * 4 * 2 },
      { why: 'Allowed the same topping twice', value: () => 3 * (6 + 4) },
      { why: 'Added instead of multiplying (3 + 4)', value: () => 7 },
    ],
    solution: 'There are 6 ways to choose 2 of the 4 toppings (AB, AC, AD, BC, BD, CD). Each works with 3 crusts: 3 × 6 = 18.',
  },
  {
    id: 'HM052', topic: T.GEO, figure: FIG_RUG,
    stem: 'A rug is 12 feet long and 9 feet wide. It has a shaded border 2 feet wide all the way around a plain center. What is the area of the border, in square feet?',
    answer: () => { let k = 0; for (let x = 0; x < 12; x++) for (let y = 0; y < 9; y++) if (x < 2 || x >= 10 || y < 2 || y >= 7) k++; return k; },
    wrong: [
      { why: 'Took the border width off only once in each direction (center 10 × 7)', value: () => 12 * 9 - 10 * 7 },
      { why: 'Gave the area of the plain center', value: () => 8 * 5 },
      { why: 'Found the perimeter of the rug', value: () => 2 * (12 + 9) },
      { why: 'Multiplied the perimeter by the border width', value: () => 2 * (12 + 9) * 2 },
    ],
    solution: 'The center is (12 − 4) by (9 − 4) = 8 by 5, an area of 40. The whole rug is 12 × 9 = 108. Border = 108 − 40 = 68 square feet.',
  },
  {
    id: 'HM053', topic: T.GEO, figure: FIG_ISO, format: deg,
    stem: 'In triangle ABC, sides AB and AC are equal, and angle A measures 40°. What is the measure of angle B?',
    answer: () => (180 - 40) / 2,
    wrong: [
      { why: 'Assumed angle B equals angle A', value: () => 40 },
      { why: 'Treated it as a right triangle (90° − 40°)', value: () => 50 },
      { why: 'Assumed all angles are 60°, as in an equilateral triangle', value: () => 60 },
      { why: 'Halved angle A', value: () => 20 },
    ],
    solution: 'Equal sides face equal angles, so angles B and C are equal. Together they make 180° − 40° = 140°, so each is 70°.',
  },
  {
    id: 'HM054', topic: T.GEO, figure: FIG_STAIR,
    stem: 'The staircase figure is 10 units wide along the bottom and 6 units tall on the left. All corners are right angles. What is the perimeter of the figure?',
    answer: () => STAIR.reduce((s, p, i) => { const q = STAIR[(i + 1) % STAIR.length]; return s + Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); }, 0),
    wrong: [
      { why: 'Counted only the vertical edges', value: () => 12 },
      { why: 'Added only the two labeled sides', value: () => 10 + 6 },
      { why: 'Counted only the horizontal edges', value: () => 20 },
      { why: 'Found the area of a 10-by-6 rectangle', value: () => 60 },
    ],
    solution: 'The steps’ horizontal edges add up to 10 (the width of the bottom), and their vertical edges add up to 6. So the perimeter is the same as a 10-by-6 rectangle: 2 × (10 + 6) = 32.',
    shortcut: { kind: 'math', note: 'Slide each step’s edges out to the corner: they make a 10-by-6 rectangle, so the perimeter is 2 × (10 + 6) = 32, without knowing each step.', check: () => 2 * (10 + 6) },
  },
  {
    id: 'HM055', topic: T.GEO,
    stem: 'How many square feet are in 3 square yards? (1 yard = 3 feet)',
    answer: () => 3 * 3 * 3,
    wrong: [
      { why: 'Multiplied by 3 only once', value: () => 3 * 3 },
      { why: 'Used 12 as if converting to inches', value: () => 3 * 12 },
      { why: 'Cubed the 3 feet per yard (3 × 27)', value: () => 3 * 27 },
      { why: 'Divided instead of multiplying', value: () => 1 },
    ],
    solution: 'One square yard is a 3-foot by 3-foot square, which is 9 square feet. So 3 square yards = 3 × 9 = 27 square feet.',
  },
  {
    id: 'HM056', topic: T.RATE,
    stem: 'Ali is 3 times as old as his sister. In 6 years, he will be twice as old as she will be. How old is his sister now?',
    answer: () => range(1, 50).find(s => 3 * s + 6 === 2 * (s + 6)),
    wrong: [
      { why: 'Gave Ali’s age instead of his sister’s', value: () => 18 },
      { why: 'Gave the sister’s age in 6 years', value: () => 12 },
      { why: 'Gave Ali’s age in 6 years', value: () => 24 },
      { why: null, value: () => 36 },
    ],
    solution: 'Let the sister be s, so Ali is 3s. In 6 years: 3s + 6 = 2(s + 6) = 2s + 12, so s = 6. Check: Ali is 18; in 6 years 24 is twice 12.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: if the sister is 6, Ali is 18; in 6 years they are 12 and 24, and 24 is twice 12. No other choice works.', test: s => 3 * s + 6 === 2 * (s + 6) },
  },
  {
    id: 'HM057', topic: T.RATE,
    stem: 'In a class, 60% of the students are girls. There are 8 more girls than boys. How many students are in the class?',
    answer: () => range(1, 500).find(n => Number.isInteger(0.6 * n) && Math.round(0.6 * n) - Math.round(0.4 * n) === 8),
    wrong: [
      { why: 'Gave the number of boys', value: () => 16 },
      { why: 'Treated the 8 as 40% (the boys’ share)', value: () => 8 / 0.4 },
      { why: 'Gave the number of girls', value: () => 24 },
      { why: 'Treated the 8 as 10% of the class', value: () => 80 },
    ],
    solution: 'Girls are 60% and boys 40%, so the difference of 8 students is 20% of the class. 20% is one fifth, so the class has 5 × 8 = 40 students.',
  },
  {
    id: 'HM058', topic: T.RATE,
    stem: 'A car travels 60 miles at 30 miles per hour and then another 60 miles at 60 miles per hour. What is its average speed for the whole trip, in miles per hour?',
    answer: () => (60 + 60) / (60 / 30 + 60 / 60),
    wrong: [
      { why: 'Averaged the two speeds', value: () => (30 + 60) / 2 },
      { why: 'Added the two speeds', value: () => 30 + 60 },
      { why: 'Used only the faster speed', value: () => 60 },
      { why: null, value: () => 50 },
    ],
    solution: 'The first part takes 60 ÷ 30 = 2 hours, and the second takes 1 hour. That is 120 miles in 3 hours, an average of 40 miles per hour.',
  },
  {
    id: 'HM059', topic: T.ALG, figure: FIG_TOOTH,
    stem: 'Squares are made from toothpicks in a row, as shown. 1 square uses 4 toothpicks, 2 squares use 7, and 3 squares use 10. How many toothpicks are needed for 25 squares in a row?',
    answer: () => { let t = 4; for (let n = 2; n <= 25; n++) t += 3; return t; },
    wrong: [
      { why: 'Used 4 toothpicks for every square', value: () => 4 * 25 },
      { why: 'Used 3 per square but forgot the first toothpick', value: () => 3 * 25 },
      { why: 'Was off by one: 3 × 26 + 1', value: () => 3 * 26 + 1 },
      { why: 'Was off by one: 3 × 24 + 1', value: () => 3 * 24 + 1 },
    ],
    solution: 'Each new square adds 3 toothpicks to a starting single toothpick: 3 × 25 + 1 = 76.',
  },
  {
    id: 'HM060', topic: T.ALG,
    stem: 'If 3x + 7 = 31, what is the value of 6x − 5?',
    answer: () => { const x = range(-100, 100).find(x => 3 * x + 7 === 31); return 6 * x - 5; },
    wrong: [
      { why: 'Gave the value of x', value: () => 8 },
      { why: 'Divided 24 by 6 instead of 3, so x = 4', value: () => 6 * 4 - 5 },
      { why: 'Subtracted 5 from 31', value: () => 31 - 5 },
      { why: 'Subtracted 7 instead of 5', value: () => 48 - 7 },
    ],
    solution: '3x + 7 = 31 gives 3x = 24 and x = 8. Then 6x − 5 = 48 − 5 = 43.',
    shortcut: { kind: 'math', note: 'You don’t need x: 3x = 24, so 6x = 2 × 24 = 48, and 6x − 5 = 43.', check: () => 2 * (31 - 7) - 5 },
  },
];
