// Problems 101–120. Same rules as the other problem files.
import { F, Frac } from './frac.mjs';
import { TOPICS as T } from './problems-01-20.mjs';
import { svgWrap, text, poly, line, SHADE, FILL } from './figures.mjs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const comma = v => Number(Frac.of(v).value).toLocaleString('en-US');
const mixed = v => { const f = Frac.of(v); if (f.d === 1) return String(f.n); const w = Math.floor(f.n / f.d), r = f.n - w * f.d; return w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
const deg = v => `${mixed(v)}°`;
const isPrime = n => n > 1 && range(2, Math.floor(Math.sqrt(n))).every(d => n % d !== 0);
const perms = a => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));

// ---------- figures ----------
const FIG_MID_SQUARE = svgWrap(260, 260, `
  ${poly([[30, 30], [230, 30], [230, 230], [30, 230]])}
  ${poly([[130, 30], [230, 130], [130, 230], [30, 130]], SHADE)}
  ${text(130, 22, '8')}${text(16, 135, '8', 'middle')}`, 'A square with sides of length 8. The midpoints of its four sides are joined to form a smaller shaded square tilted inside it.');

const FIG_CROSS = svgWrap(320, 220, `
  ${line([30, 190], [290, 30])}${line([40, 40], [280, 180])}
  <circle cx="160" cy="110" r="3" fill="#1d2a35"/>
  ${text(160, 76, '3x°')}${text(160, 156, '(x + 40)°')}`, 'Two straight lines cross. The angle above the crossing point is marked 3x degrees and the angle directly opposite it, below the crossing, is marked x plus 40 degrees.');

function triDots(n, ox) { let b = ''; for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) b += `<circle cx="${ox + (c - r / 2) * 18}" cy="${20 + r * 16}" r="5" fill="#1d3346"/>`; return b; }
const FIG_TRI_NUM = svgWrap(400, 110, `${triDots(1, 40)}${triDots(2, 120)}${triDots(3, 210)}${triDots(4, 320)}
  ${text(40, 104, '1', 'middle', 14)}${text(120, 104, '3', 'middle', 14)}${text(210, 104, '6', 'middle', 14)}${text(320, 104, '10', 'middle', 14)}`, 'Dots arranged in triangles: 1 dot, then 3 dots, then 6 dots, then 10 dots.');

export const problems = [
  {
    id: 'HM101', topic: T.ARITH, format: comma,
    stem: 'Which of these is closest to 4,987 + 3,021 − 1,996?',
    answer: () => { const exact = 4987 + 3021 - 1996; return [2000, 4000, 6000, 8000, 10000].reduce((b, c) => (Math.abs(c - exact) < Math.abs(b - exact) ? c : b)); },
    wrong: [
      { why: 'Subtracted the last number twice', value: () => 4000 },
      { why: 'Left out the 1,996', value: () => 8000 },
      { why: 'Added all three numbers', value: () => 10000 },
      { why: null, value: () => 2000 },
    ],
    solution: 'Round each number: 5,000 + 3,000 − 2,000 = 6,000. (Exactly, the answer is 6,012.)',
    shortcut: { kind: 'estimate', note: 'Round to thousands: 5,000 + 3,000 − 2,000 = 6,000. Only one choice is near 6,000.', estimate: 6000 },
  },
  {
    id: 'HM102', topic: T.ARITH,
    stem: 'A water tank is 3/4 full. After 12 liters are used, it is 1/2 full. How many liters does the tank hold when it is full?',
    answer: () => range(1, 500).find(c => F(c).mul(F(3, 4)).sub(12).eq(F(c).mul(F(1, 2)))),
    wrong: [
      { why: 'Gave the amount used', value: () => 12 },
      { why: 'Divided 12 by 3/4', value: () => 16 },
      { why: 'Gave the amount when the tank is half full', value: () => 24 },
      { why: 'Gave the amount when the tank is 3/4 full', value: () => 36 },
    ],
    solution: 'Going from 3/4 full to 1/2 full uses 1/4 of the tank. That 1/4 is 12 liters, so the full tank holds 4 × 12 = 48 liters.',
  },
  {
    id: 'HM103', topic: T.ARITH, format: v => String(Frac.of(v).value),
    stem: 'What is 4% of 75?',
    answer: () => F(4, 100).mul(75),
    wrong: [
      { why: 'Misplaced the decimal point one place too far left', value: () => F(3, 10) },
      { why: 'Confused 4% with one fourth', value: () => F(75, 4) },
      { why: 'Misplaced the decimal point one place too far right', value: () => F(30) },
      { why: 'Forgot the percent and multiplied 4 × 75', value: () => F(300) },
    ],
    solution: '1% of 75 is 0.75, so 4% is 4 × 0.75 = 3.',
    shortcut: { kind: 'math', note: 'Swap the percent: 4% of 75 equals 75% of 4, which is 3.', check: () => F(75, 100).mul(4) },
  },
  {
    id: 'HM104', topic: T.ARITH, format: comma,
    stem: 'What is 47 × 53?',
    answer: () => 47 * 53,
    wrong: [
      { why: 'Added instead of multiplying', value: () => 47 + 53 },
      { why: 'Subtracted 2 × 3 instead of 3 × 3 from 2,500', value: () => 2500 - 6 },
      { why: 'Assumed it equals 50 × 50', value: () => 2500 },
      { why: 'Added 3 × 3 instead of subtracting it', value: () => 2500 + 9 },
    ],
    solution: '47 × 53 = (50 − 3)(50 + 3) = 2,500 − 9 = 2,491.',
    shortcut: { kind: 'math', note: 'Both numbers are 3 away from 50: (50 − 3)(50 + 3) = 50 × 50 − 3 × 3 = 2,491.', check: () => 50 * 50 - 3 * 3 },
  },
  {
    id: 'HM105', topic: T.ARITH,
    stem: 'What is the value of 3 + 3 × 3 − 3 ÷ 3?',
    answer: () => 3 + 3 * 3 - 3 / 3,
    wrong: [
      { why: 'Subtracted before dividing: (3 + 9 − 3) ÷ 3', value: () => (3 + 9 - 3) / 3 },
      { why: 'Worked left to right: ((3 + 3) × 3 − 3) ÷ 3', value: () => ((3 + 3) * 3 - 3) / 3 },
      { why: 'Left off the ÷ 3', value: () => 3 + 9 - 3 },
      { why: 'Added the 3 ÷ 3 instead of subtracting it', value: () => 3 + 9 + 1 },
    ],
    solution: 'Multiply and divide first: 3 × 3 = 9 and 3 ÷ 3 = 1. Then 3 + 9 − 1 = 11.',
  },
  {
    id: 'HM106', topic: T.NT,
    stem: 'Which of these numbers is prime?',
    answer: () => { const hits = [87, 91, 97, 111, 119].filter(isPrime); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Missed that 87 = 3 × 29 (its digits add to 15)', value: () => 87 },
      { why: 'Missed that 91 = 7 × 13', value: () => 91 },
      { why: 'Missed that 111 = 3 × 37 (its digits add to 3)', value: () => 111 },
      { why: 'Missed that 119 = 7 × 17', value: () => 119 },
    ],
    solution: '87, 111 are divisible by 3 (digit sums 15 and 3). 91 = 7 × 13 and 119 = 7 × 17. 97 has no factor among 2, 3, 5, 7, so it is prime.',
    shortcut: { kind: 'quick-test', note: 'For numbers under 121, only test 2, 3, 5 and 7. Digit sums rule out 87 and 111; 91 and 119 are multiples of 7. Only 97 survives.', test: n => [2, 3, 5, 7].every(p => n % p !== 0) },
  },
  {
    id: 'HM107', topic: T.NT, format: comma,
    stem: 'What is the largest prime factor of 2,002?',
    answer: () => Math.max(...range(2, 2002).filter(p => 2002 % p === 0 && isPrime(p))),
    wrong: [
      { why: 'Stopped after finding the prime factor 7', value: () => 7 },
      { why: 'Stopped after finding the prime factor 11', value: () => 11 },
      { why: 'Gave 7 × 11, which is not prime', value: () => 77 },
      { why: 'Divided by 2 and stopped (1,001 is not prime)', value: () => 1001 },
    ],
    solution: '2,002 = 2 × 1,001, and 1,001 = 7 × 11 × 13. So 2,002 = 2 × 7 × 11 × 13, and the largest prime factor is 13.',
  },
  {
    id: 'HM108', topic: T.NT, order: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    stem: 'Today is Tuesday. What day of the week will it be 100 days from today?',
    answer: () => { const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; return days[(2 + 100) % 7]; },
    wrong: [
      { why: 'Thought 100 days is a whole number of weeks', value: () => 'Tuesday' },
      { why: 'Counted today as day 1 (one day short)', value: () => 'Wednesday' },
      { why: 'Counted one day too many', value: () => 'Friday' },
      { why: null, value: () => 'Saturday' },
    ],
    solution: '100 = 7 × 14 + 2. After 14 full weeks it is Tuesday again, and 2 more days makes it Thursday.',
  },
  {
    id: 'HM109', topic: T.COUNT,
    stem: 'Five different books are placed in a row on a shelf. The dictionary and the atlas must be next to each other. How many different orders are possible?',
    answer: () => perms(['D', 'A', 'b1', 'b2', 'b3']).filter(o => Math.abs(o.indexOf('D') - o.indexOf('A')) === 1).length,
    wrong: [
      { why: 'Multiplied 5 × 2', value: () => 10 },
      { why: 'Forgot that the dictionary and atlas can switch places', value: () => 24 },
      { why: 'Counted the orders where they are NOT together', value: () => 120 - 48 },
      { why: 'Ignored the rule and counted every order', value: () => 120 },
    ],
    solution: 'Tape the dictionary and atlas together as one block. Then 4 items can be ordered in 4 × 3 × 2 × 1 = 24 ways, and the two taped books can be in either order: 24 × 2 = 48.',
  },
  {
    id: 'HM110', topic: T.COUNT, format: v => String(v),
    stem: 'A whole number from 1 to 30 is picked at random. What is the probability that it is a multiple of 3 or a multiple of 5?',
    answer: () => F(range(1, 30).filter(n => n % 3 === 0 || n % 5 === 0).length, 30),
    wrong: [
      { why: 'Counted only numbers that are multiples of both (15 and 30)', value: () => F(2, 30) },
      { why: 'Counted only the multiples of 5', value: () => F(6, 30) },
      { why: 'Counted only the multiples of 3', value: () => F(10, 30) },
      { why: 'Counted 15 and 30 twice (10 + 6)', value: () => F(16, 30) },
    ],
    solution: 'Multiples of 3: 10 numbers. Multiples of 5: 6 numbers. 15 and 30 are in both lists, so 10 + 6 − 2 = 14. The probability is 14/30 = 7/15.',
  },
  {
    id: 'HM111', topic: T.GEO, figure: FIG_MID_SQUARE,
    stem: 'A square has sides of length 8. The midpoints of its sides are joined to form the smaller shaded square. What is the area of the shaded square?',
    answer: () => { const pts = [[4, 0], [8, 4], [4, 8], [0, 4]]; let s = 0; for (let i = 0; i < 4; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % 4]; s += a * d - b * c; } return Math.abs(s) / 2; },
    wrong: [
      { why: 'Thought the small square’s side is 4', value: () => 16 },
      { why: 'Subtracted 4 corner triangles but used area 9 for each', value: () => 64 - 4 * 9 },
      { why: 'Subtracted only one corner triangle', value: () => 64 - 8 },
      { why: 'Gave the area of the large square', value: () => 64 },
    ],
    solution: 'Each corner triangle has legs 4 and 4, so its area is ½ × 4 × 4 = 8. The four corners take 32 away from 64, leaving 32.',
    shortcut: { kind: 'math', note: 'Fold the four corner triangles in: they exactly cover the shaded square. So the shaded square is half the big one: 64 ÷ 2 = 32.', check: () => (8 * 8) / 2 },
  },
  {
    id: 'HM112', topic: T.GEO, figure: FIG_CROSS, format: deg,
    stem: 'Two straight lines cross, as shown. The opposite angles are marked 3x° and (x + 40)°. What is the measure of the angle marked 3x°?',
    answer: () => { const x = range(1, 90).find(x => 3 * x === x + 40); return 3 * x; },
    wrong: [
      { why: 'Set 3x = 40, then gave x', value: () => F(40, 3) },
      { why: 'Gave x instead of the angle', value: () => 20 },
      { why: 'Treated the angles as adding to 180° and gave x', value: () => 35 },
      { why: 'Gave the angle next to it (180° − 60°)', value: () => 120 },
    ],
    solution: 'Opposite angles where two lines cross are equal: 3x = x + 40, so 2x = 40 and x = 20. The angle is 3 × 20 = 60°.',
  },
  {
    id: 'HM113', topic: T.GEO,
    stem: 'How many minutes are in 2.25 hours?',
    answer: () => 2.25 * 60,
    wrong: [
      { why: 'Read 2.25 hours as 2 hours 25 minutes', value: () => 145 },
      { why: 'Read 2.25 as 2½ hours', value: () => 150 },
      { why: 'Rounded up to 3 hours', value: () => 180 },
      { why: 'Multiplied by 100 instead of 60', value: () => 225 },
    ],
    solution: '0.25 hour is a quarter of an hour, 15 minutes. So 2.25 hours = 120 + 15 = 135 minutes.',
  },
  {
    id: 'HM114', topic: T.RATE,
    stem: 'Kim is 4 years older than Lee. In 3 years, the sum of their ages will be 30. How old is Kim now?',
    answer: () => range(4, 30).find(k => (k + 3) + (k - 4 + 3) === 30),
    wrong: [
      { why: 'Split 30 in half', value: () => 15 },
      { why: 'Gave Kim’s age in 3 years', value: () => 17 },
      { why: null, value: () => 18 },
      { why: 'Subtracted 6 from 30 and stopped', value: () => 24 },
    ],
    solution: 'Now, their ages add to 30 − 6 = 24. Kim is 4 older, so Kim is (24 + 4) ÷ 2 = 14 and Lee is 10.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: if Kim is 14, Lee is 10; in 3 years they are 17 and 13, which add to 30.', test: k => (k + 3) + (k - 4 + 3) === 30 },
  },
  {
    id: 'HM115', topic: T.RATE, format: v => String(v),
    stem: 'Sam walks at a steady 3 miles per hour. How many minutes does it take him to walk 2 miles?',
    answer: () => (2 / 3) * 60,
    wrong: [
      { why: 'Divided 3 by 2', value: () => 1.5 },
      { why: 'Multiplied 3 × 2', value: () => 6 },
      { why: 'Found the time for 1 mile', value: () => 20 },
      { why: null, value: () => 30 },
    ],
    solution: 'At 3 miles per hour, each mile takes 60 ÷ 3 = 20 minutes. Two miles take 40 minutes.',
  },
  {
    id: 'HM116', topic: T.RATE, format: v => String(v),
    stem: 'A model car is 1/24 the size of the real car. The model is 7.5 inches long. How many feet long is the real car?',
    answer: () => (7.5 * 24) / 12,
    wrong: [
      { why: 'Divided 24 by 7.5', value: () => 24 / 7.5 },
      { why: 'Divided by 10 instead of 12 to change inches to feet', value: () => (7.5 * 24) / 10 },
      { why: 'Multiplied by 12 instead of 24', value: () => 7.5 * 12 },
      { why: 'Forgot to change inches to feet', value: () => 7.5 * 24 },
    ],
    solution: 'The real car is 24 × 7.5 = 180 inches long. 180 ÷ 12 = 15 feet.',
  },
  {
    id: 'HM117', topic: T.ALG, figure: FIG_TRI_NUM,
    stem: 'The dot patterns make triangles with 1, 3, 6 and 10 dots. If the pattern continues, how many dots are in the 10th triangle?',
    answer: () => range(1, 10).reduce((s, n) => s + n, 0),
    wrong: [
      { why: 'Found the 9th triangle', value: () => range(1, 9).reduce((s, n) => s + n, 0) },
      { why: 'Used 10 × 10 ÷ 2', value: () => 50 },
      { why: 'Found the 11th triangle', value: () => range(1, 11).reduce((s, n) => s + n, 0) },
      { why: 'Used 10 × 10', value: () => 100 },
    ],
    solution: 'Each triangle adds a new row with one more dot: 1, 1 + 2, 1 + 2 + 3, … The 10th has 1 + 2 + … + 10 = 55 dots.',
    shortcut: { kind: 'math', note: 'Pair the rows from the ends: (1 + 10) + (2 + 9) + … makes 5 pairs of 11, so 5 × 11 = 55.', check: () => (10 * 11) / 2 },
  },
  {
    id: 'HM118', topic: T.ALG,
    stem: 'For any numbers a and b, a ★ b means 2a + b. What is (3 ★ 4) ★ 5?',
    answer: () => { const star = (a, b) => 2 * a + b; return star(star(3, 4), 5); },
    wrong: [
      { why: 'Just added the numbers', value: () => 3 + 4 + 5 },
      { why: 'Forgot to double the 10 in the second step (10 + 5)', value: () => 15 },
      { why: 'Worked from the right: 3 ★ (4 ★ 5)', value: () => 2 * 3 + (2 * 4 + 5) },
      { why: 'Doubled every number (6 + 8 + 10)', value: () => 24 },
    ],
    solution: 'First 3 ★ 4 = 2 × 3 + 4 = 10. Then 10 ★ 5 = 2 × 10 + 5 = 25.',
  },
  {
    id: 'HM119', topic: T.ALG,
    stem: '3 apples and 2 pears weigh 26 ounces in all. 1 apple and 2 pears weigh 14 ounces. All apples weigh the same, and all pears weigh the same. How many ounces does one pear weigh?',
    answer: () => { for (let a = 1; a < 26; a++) for (let p = 1; p < 26; p++) if (3 * a + 2 * p === 26 && a + 2 * p === 14) return p; },
    wrong: [
      { why: 'Gave the weight of one apple', value: () => 6 },
      { why: 'Split 14 ounces in half', value: () => 7 },
      { why: 'Gave the weight of two apples (the difference)', value: () => 12 },
      { why: 'Split 26 ounces in half', value: () => 13 },
    ],
    solution: 'The two lists differ by 2 apples and 26 − 14 = 12 ounces, so one apple is 6 ounces. Then 6 + 2 pears = 14, so 2 pears are 8 ounces and one pear is 4 ounces.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: if a pear is 4 ounces, the apple in the second list is 14 − 8 = 6 ounces, and 3 × 6 + 2 × 4 = 26. It checks.', test: p => { const a = 14 - 2 * p; return a > 0 && 3 * a + 2 * p === 26; } },
  },
  {
    id: 'HM120', topic: T.ALG, format: v => String(v),
    stem: 'A number machine doubles the number you put in and then subtracts 3. The machine gives out 41. What number was put in?',
    answer: () => range(0, 100).find(x => 2 * x - 3 === 41),
    wrong: [
      { why: 'Undid the steps in the wrong order: 41 ÷ 2 + 3', value: () => 41 / 2 + 3 },
      { why: 'Thought the number goes in and out unchanged', value: () => 41 },
      { why: 'Added 3 back but forgot to halve', value: () => 44 },
      { why: 'Ran the machine forward on 41', value: () => 2 * 41 - 3 },
    ],
    solution: 'Undo the steps in reverse order: add the 3 back (44), then halve (22). Check: 22 × 2 − 3 = 41.',
    shortcut: { kind: 'test-choices', note: 'Test the choices in the machine: 22 × 2 − 3 = 41. No other choice gives 41.', test: x => 2 * x - 3 === 41 },
  },
];
