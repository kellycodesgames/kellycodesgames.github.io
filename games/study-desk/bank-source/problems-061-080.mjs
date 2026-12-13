// Problems 61–80. Same rules as the other problem files.
import { F, Frac } from './frac.mjs';
import { TOPICS as T } from './problems-01-20.mjs';
import { svgWrap, text, poly, line, SHADE, FILL } from './figures.mjs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const comma = v => Number(Frac.of(v).value).toLocaleString('en-US');
const money = v => `$${Number(v)}`;
const deg = v => `${v}°`;
const factorCount = n => range(1, n).filter(d => n % d === 0).length;

// ---------- figures ----------
function pathGrid(w, h) {
  const s = 60, m = 30;
  let b = '';
  for (let i = 0; i <= w; i++) b += line([m + i * s, m], [m + i * s, m + h * s]);
  for (let j = 0; j <= h; j++) b += line([m, m + j * s], [m + w * s, m + j * s]);
  b += `<circle cx="${m}" cy="${m + h * s}" r="6" fill="#a5361f"/><circle cx="${m + w * s}" cy="${m}" r="6" fill="#a5361f"/>`;
  b += text(m - 12, m + h * s + 20, 'A') + text(m + w * s + 14, m - 8, 'B');
  return svgWrap(2 * m + w * s, 2 * m + h * s, b, `A grid of streets ${w} blocks wide and ${h} blocks tall. Point A is at the bottom left corner and point B is at the top right corner.`);
}
const FIG_PATHS = pathGrid(3, 2);

const FIG_RECT_TRI = svgWrap(300, 240, `
  ${poly([[30, 30], [270, 30], [270, 210], [30, 210]])}
  ${poly([[30, 30], [30, 210], [120, 150]], SHADE)}${poly([[270, 30], [270, 210], [120, 150]], SHADE)}
  ${line([30, 30], [120, 150])}${line([270, 30], [120, 150])}${line([30, 210], [120, 150])}${line([270, 210], [120, 150])}
  <circle cx="120" cy="150" r="3.5" fill="#1d2a35"/>${text(132, 146, 'P', 'start', 14)}
  ${text(150, 24, '8')}${text(16, 124, '6')}`, 'An 8 by 6 rectangle. Point P inside it is joined to all four corners, making four triangles. The left and right triangles are shaded.');

export const problems = [
  {
    id: 'HM061', topic: T.ARITH, format: v => String(v),
    stem: 'What is 7/8 − 2/3?',
    answer: () => F(7, 8).sub(F(2, 3)),
    wrong: [
      { why: 'Subtracted the numerators and the denominators: (7 − 2)/(8 − 3)', value: () => F(1) },
      { why: 'Subtracted the numerators and added the denominators', value: () => F(5, 11) },
      { why: 'Subtracted the numerators but kept the 8', value: () => F(5, 8) },
      { why: 'Added instead of subtracting', value: () => F(7, 8).add(F(2, 3)) },
    ],
    solution: 'Use 24ths: 7/8 = 21/24 and 2/3 = 16/24. 21/24 − 16/24 = 5/24.',
    shortcut: { kind: 'quick-test', note: 'Check the choices by size: 2/3 is more than ½, so the answer must be less than 7/8 − ½ = 3/8 (and more than 0). Only 5/24 fits.', test: v => Frac.of(v).value > 0 && Frac.of(v).value < 3 / 8 },
  },
  {
    id: 'HM062', topic: T.ARITH, format: v => String(Frac.of(v).value),
    stem: 'When a number is increased by 20%, the result is 72. What is the number?',
    answer: () => range(1, 200).find(n => F(n).mul(F(120, 100)).eq(72)),
    wrong: [
      { why: 'Forgot to undo the increase and gave 72', value: () => F(72) },
      { why: 'Added 20% of 72 instead of undoing the increase', value: () => F(72).mul(F(120, 100)) },
      { why: 'Undid a 20% decrease instead (72 ÷ 0.8)', value: () => F(72).div(F(80, 100)) },
      { why: 'Added 20 instead of working with a percent', value: () => F(92) },
    ],
    solution: 'The number times 1.2 is 72, so the number is 72 ÷ 1.2 = 60. Check: 20% of 60 is 12, and 60 + 12 = 72.',
  },
  {
    id: 'HM063', topic: T.ARITH, format: comma,
    stem: 'Which of these is closest to 3/7 of 2,099?',
    answer: () => { const exact = (3 / 7) * 2099; return [300, 900, 1400, 4900, 6300].reduce((b, c) => (Math.abs(c - exact) < Math.abs(b - exact) ? c : b)); },
    wrong: [
      { why: 'Found only 1/7 of the number', value: () => 300 },
      { why: 'Used 2/3 instead of 3/7', value: () => 1400 },
      { why: 'Divided by 3/7 instead of multiplying', value: () => 4900 },
      { why: 'Multiplied by 3 but forgot to divide by 7', value: () => 6300 },
    ],
    solution: '2,099 is about 2,100, and 2,100 ÷ 7 = 300. Then 3 × 300 = 900.',
    shortcut: { kind: 'estimate', note: 'Round 2,099 to 2,100, which 7 divides evenly: 2,100 ÷ 7 × 3 = 900. Only one choice is near 900.', estimate: 900 },
  },
  {
    id: 'HM064', topic: T.ARITH, format: comma,
    stem: 'What is 999 × 7?',
    answer: () => 999 * 7,
    wrong: [
      { why: 'Multiplied only 9 × 7', value: () => 63 },
      { why: 'Multiplied only the hundreds: 900 × 7', value: () => 900 * 7 },
      { why: 'Made a carrying mistake (wrote 6,393)', value: () => 6393 },
      { why: 'Left out the ones place (990 × 7)', value: () => 990 * 7 },
    ],
    solution: '999 × 7 = 1,000 × 7 − 1 × 7 = 7,000 − 7 = 6,993.',
    shortcut: { kind: 'math', note: '999 is 1 less than 1,000: 999 × 7 = 7,000 − 7 = 6,993.', check: () => 1000 * 7 - 7 },
  },
  {
    id: 'HM065', topic: T.ARITH, format: v => String(v),
    stem: 'Which of these numbers is the greatest?',
    answer: () => Math.max(0.7, 0.68, 0.701, 0.6999, 0.71),
    wrong: [
      { why: 'Picked the number with the most digits', value: () => 0.6999 },
      { why: 'Thought 0.68 is greater because 68 is greater than 7', value: () => 0.68 },
      { why: 'Thought 0.701 is greater because 701 is greater than 71', value: () => 0.701 },
      { why: null, value: () => 0.7 },
    ],
    solution: 'Compare place by place: all start with 0.6 or 0.7. Among those with 7 tenths, 0.71 has 1 hundredth while 0.7 and 0.701 have 0, so 0.71 is greatest.',
  },
  {
    id: 'HM066', topic: T.ARITH,
    stem: 'Of the 360 students at a school, 5/12 walk to school. Of the students who walk, 1/3 are in sixth grade. How many students who walk to school are not in sixth grade?',
    answer: () => { const walkers = (360 * 5) / 12; return walkers - walkers / 3; },
    wrong: [
      { why: 'Gave the sixth graders who walk', value: () => 50 },
      { why: 'Found 1/3 of all 360 students', value: () => 120 },
      { why: 'Gave all the students who walk', value: () => 150 },
      { why: 'Gave the students who do not walk', value: () => 360 - 150 },
    ],
    solution: '5/12 of 360 is 150 walkers. 1/3 of them, 50, are sixth graders, so 150 − 50 = 100 walkers are not.',
  },
  {
    id: 'HM067', topic: T.NT,
    stem: 'Which of these numbers has exactly 3 factors?',
    answer: () => { const hits = [6, 7, 8, 9, 15].filter(n => factorCount(n) === 3); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Thought a prime has 3 factors (7 has only 1 and 7)', value: () => 7 },
      { why: 'Forgot 1 as a factor (counted 2, 4, 8)', value: () => 8 },
      { why: 'Forgot the number itself (counted 1, 3, 5)', value: () => 15 },
      { why: null, value: () => 6 },
    ],
    solution: 'List the factors: 6 has 1, 2, 3, 6; 7 has 1, 7; 8 has 1, 2, 4, 8; 9 has 1, 3, 9; 15 has 1, 3, 5, 15. Only 9 has exactly 3.',
    shortcut: { kind: 'quick-test', note: 'Only a prime times itself (like 4, 9, 25) has exactly 3 factors. Among the choices, only 9 = 3 × 3 is such a number.', test: n => [2, 3, 5, 7, 11, 13].some(p => p * p === n) },
  },
  {
    id: 'HM068', topic: T.NT,
    stem: 'A box holds between 50 and 100 pencils. They can be shared equally among 2, 3 or 7 students with none left over. How many pencils are in the box?',
    answer: () => { const hits = range(51, 99).filter(n => n % 2 === 0 && n % 3 === 0 && n % 7 === 0); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Ignored “between 50 and 100” and gave 2 × 3 × 7', value: () => 42 },
      { why: 'Checked 2 and 3 but not 7', value: () => 60 },
      { why: 'Checked 3 and 7 but not 2', value: () => 63 },
      { why: 'Checked 2 and 7 but not 3', value: () => 70 },
    ],
    solution: 'The number must be a multiple of 2 × 3 × 7 = 42. The multiples are 42, 84, 126, …, and only 84 is between 50 and 100.',
  },
  {
    id: 'HM069', topic: T.NT,
    stem: 'What is the sum of the different prime factors of 210?',
    answer: () => range(2, 210).filter(p => 210 % p === 0 && range(2, p - 1).every(d => p % d !== 0)).reduce((s, p) => s + p, 0),
    wrong: [
      { why: 'Left out the prime 7', value: () => 2 + 3 + 5 },
      { why: 'Left out the prime 2', value: () => 3 + 5 + 7 },
      { why: 'Counted 1 as a prime factor', value: () => 1 + 2 + 3 + 5 + 7 },
      { why: 'Multiplied the prime factors instead of adding', value: () => 2 * 3 * 5 * 7 },
    ],
    solution: '210 = 2 × 3 × 5 × 7, so the sum is 2 + 3 + 5 + 7 = 17.',
  },
  {
    id: 'HM070', topic: T.COUNT, figure: FIG_PATHS,
    stem: 'The grid shows streets 3 blocks wide and 2 blocks tall. Moving only right or up along the streets, how many different paths go from A to B?',
    answer: () => { const ways = (r, u) => (r === 0 || u === 0 ? 1 : ways(r - 1, u) + ways(r, u - 1)); return ways(3, 2); },
    wrong: [
      { why: 'Added the blocks (3 + 2)', value: () => 5 },
      { why: 'Multiplied the blocks (3 × 2)', value: () => 6 },
      { why: 'Used a 3-by-3 grid by mistake', value: () => 20 },
      { why: null, value: () => 9 },
    ],
    solution: 'Every path is 3 moves right and 2 moves up in some order. Count the street corners: each corner’s number of paths is the sum of the corners below it and to its left. That gives 10 at B. (Or: choose which 2 of the 5 moves are “up”: 10 ways.)',
  },
  {
    id: 'HM071', topic: T.COUNT, format: v => String(v),
    stem: 'A spinner has 8 equal sections numbered 1 to 8. It is spun twice. What is the probability that the two numbers add up to 9?',
    answer: () => { let k = 0; for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) if (a + b === 9) k++; return F(k, 64); },
    wrong: [
      { why: 'Counted only one way to make 9', value: () => F(1, 64) },
      { why: 'Counted 1 + 8 and 8 + 1 as the same (4 ways)', value: () => F(4, 64) },
      { why: 'Treated all 15 possible sums (2 to 16) as equally likely', value: () => F(1, 15) },
      { why: null, value: () => F(1, 4) },
    ],
    solution: 'There are 8 × 8 = 64 equally likely results. Sums of 9: 1+8, 2+7, 3+6, 4+5, 5+4, 6+3, 7+2, 8+1, which is 8 ways. 8/64 = 1/8.',
  },
  {
    id: 'HM072', topic: T.GEO, figure: FIG_RECT_TRI,
    stem: 'The figure is an 8-by-6 rectangle. Point P inside it is joined to all four corners. What is the total area of the two shaded triangles?',
    answer: () => { const P = [3, 2], area = pts => { const [[a, b], [c, d], [e, f]] = pts; return Math.abs(a * (d - f) + c * (f - b) + e * (b - d)) / 2; }; return area([[0, 0], [0, 6], P]) + area([[8, 0], [8, 6], P]); },
    wrong: [
      { why: 'Took a quarter of the rectangle', value: () => 12 },
      { why: 'Added the two side lengths', value: () => 8 + 6 },
      { why: 'Found the perimeter', value: () => 2 * (8 + 6) },
      { why: 'Gave the area of the whole rectangle', value: () => 48 },
    ],
    solution: 'Both shaded triangles have a base of 6 (the left and right sides). Their heights are the distances from P to those sides, which add up to the width, 8. Total area = ½ × 6 × 8 = 24.',
    shortcut: { kind: 'math', note: 'Wherever P is, the two shaded triangles together cover exactly half the rectangle: 48 ÷ 2 = 24.', check: () => (8 * 6) / 2 },
  },
  {
    id: 'HM073', topic: T.GEO, format: deg,
    stem: 'What is the measure of the smaller angle between the hour hand and the minute hand of a clock at 3:30?',
    answer: () => { const minute = 30 * 6, hour = 3 * 30 + 30 * 0.5; const d = Math.abs(minute - hour); return Math.min(d, 360 - d); },
    wrong: [
      { why: 'Kept the hour hand exactly on the 3', value: () => 90 },
      { why: 'Moved the hour hand all the way to the 4', value: () => 60 },
      { why: 'Gave the larger angle', value: () => 360 - 75 },
      { why: 'Found only how far the hour hand moved past the 3', value: () => 15 },
    ],
    solution: 'The minute hand points at the 6 (180°). The hour hand is halfway between 3 and 4: 90° + 15° = 105°. The angle between them is 180° − 105° = 75°.',
  },
  {
    id: 'HM074', topic: T.GEO, format: comma,
    stem: 'A cube has a total surface area of 150 square inches. What is its volume, in cubic inches?',
    answer: () => { const side = range(1, 50).find(s => 6 * s * s === 150); return side ** 3; },
    wrong: [
      { why: 'Gave the area of one face (150 ÷ 6)', value: () => 25 },
      { why: 'Multiplied 150 by the side length 5', value: () => 750 },
      { why: 'Used 150 ÷ 10 = 15 as the side length', value: () => 15 ** 3 },
      { why: 'Used 25 as the side length', value: () => 25 ** 3 },
    ],
    solution: 'A cube has 6 equal faces, so each face is 150 ÷ 6 = 25 square inches. Each side is 5 inches (5 × 5 = 25), so the volume is 5 × 5 × 5 = 125 cubic inches.',
  },
  {
    id: 'HM075', topic: T.RATE,
    stem: 'Two numbers add up to 50, and their ratio is 2 : 3. What is the larger number?',
    answer: () => range(1, 50).find(b => 2 * b === 3 * (50 - b)),
    wrong: [
      { why: 'Gave the value of one part (50 ÷ 5)', value: () => 10 },
      { why: 'Gave the smaller number', value: () => 20 },
      { why: 'Split 50 in half', value: () => 25 },
      { why: 'Multiplied 50 by 3/2', value: () => 75 },
    ],
    solution: 'The ratio 2 : 3 splits 50 into 5 equal parts of 10. The larger number is 3 parts: 30.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: if the larger number is 30, the smaller is 20, and 20 : 30 = 2 : 3. No other choice gives 2 : 3.', test: b => b > 0 && b < 50 && 2 * b === 3 * (50 - b) },
  },
  {
    id: 'HM076', topic: T.RATE, format: v => String(v),
    stem: '4 workers can build a fence in 6 days. Working at the same rate, how many days would it take 3 workers?',
    answer: () => (4 * 6) / 3,
    wrong: [
      { why: 'Divided 6 by 3', value: () => 2 },
      { why: 'Took 3/4 of the time, as if fewer workers were faster', value: () => 6 * (3 / 4) },
      { why: 'One fewer worker means one fewer day', value: () => 5 },
      { why: 'One fewer worker means one more day', value: () => 7 },
    ],
    solution: 'The fence takes 4 × 6 = 24 worker-days. With 3 workers, that is 24 ÷ 3 = 8 days.',
  },
  {
    id: 'HM077', topic: T.RATE, format: money,
    stem: 'Shirts cost $12 each, and a store has a deal: buy 2, get the 3rd free. How much do 7 shirts cost with the deal?',
    answer: () => { let paid = 0; for (let i = 1; i <= 7; i++) if (i % 3 !== 0) paid++; return paid * 12; },
    wrong: [
      { why: 'Paid for only 4 shirts', value: () => 4 * 12 },
      { why: 'Took 1/3 off the price of all 7 shirts', value: () => (7 * 12 * 2) / 3 },
      { why: 'Got only one free shirt', value: () => 6 * 12 },
      { why: 'Forgot the deal', value: () => 7 * 12 },
    ],
    solution: 'In each group of 3, you pay for 2. Seven shirts are two groups of 3 (pay for 4) plus 1 more (pay for 1): 5 × $12 = $60.',
  },
  {
    id: 'HM078', topic: T.ALG,
    stem: 'The pattern 3, 7, 11, 15, … continues by adding 4 each time. What is the 50th number in the pattern?',
    answer: () => { let t = 3; for (let n = 2; n <= 50; n++) t += 4; return t; },
    wrong: [
      { why: 'Added 3 and 50', value: () => 53 },
      { why: 'Found 4 × 49 and forgot the starting 3', value: () => 4 * 49 },
      { why: 'Found 4 × 50', value: () => 200 },
      { why: 'Added 4 fifty times to 3 (one step too many)', value: () => 3 + 4 * 50 },
    ],
    solution: 'From the 1st to the 50th number there are 49 steps of 4. So the 50th number is 3 + 49 × 4 = 3 + 196 = 199.',
  },
  {
    id: 'HM079', topic: T.ALG,
    stem: 'I am a two-digit number. My digits add up to 11. When my digits are reversed, the new number is 27 more than me. What number am I?',
    answer: () => { const hits = range(10, 99).filter(n => Math.floor(n / 10) + (n % 10) === 11 && (n % 10) * 10 + Math.floor(n / 10) === n + 27); if (hits.length !== 1) throw new Error('not unique'); return hits[0]; },
    wrong: [
      { why: 'Checked only that the digits add to 11 (65 reversed is 56, smaller)', value: () => 65 },
      { why: 'Gave the reversed number', value: () => 74 },
      { why: 'Checked only that the digits add to 11 (83 reversed is 38, smaller)', value: () => 83 },
      { why: null, value: () => 56 },
    ],
    solution: 'Reversing makes the number bigger, so the ones digit is larger. Try numbers whose digits add to 11: 47 reversed is 74, and 74 − 47 = 27. The number is 47.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: reverse each one and subtract. Only 47 → 74 gives a difference of 27.', test: n => (n % 10) * 10 + Math.floor(n / 10) - n === 27 },
  },
  {
    id: 'HM080', topic: T.ALG, format: v => `$${Number.isInteger(v) ? v : Number(v).toFixed(2)}`,
    stem: 'Maria has $5 more than Jon. Together they have $37. How much money does Jon have?',
    answer: () => range(0, 37).find(j => j + (j + 5) === 37),
    wrong: [
      { why: 'Gave Maria’s amount', value: () => 21 },
      { why: 'Split $37 in half evenly', value: () => 18.5 },
      { why: 'Subtracted 5 from 37 and stopped', value: () => 32 },
      { why: 'Added 5 to 37', value: () => 42 },
    ],
    solution: 'Take away Maria’s extra $5: $37 − $5 = $32 is split equally, so Jon has $16 and Maria has $21.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: if Jon has $16, Maria has $21, and $16 + $21 = $37. No other choice works.', test: j => j + (j + 5) === 37 },
  },
];
