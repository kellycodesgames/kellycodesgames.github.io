// Problems 1–20 of the Hunter-style math bank. Every problem is original.
// answer(): works out the right answer independently (often by trying every case).
// wrong[].value(): works out each wrong choice by actually making the named mistake.
// why: null marks a plain wrong choice that is not tied to a named mistake.
import { F, Frac } from './frac.mjs';

const money = v => `$${Number(v).toFixed(Number.isInteger(Number(v)) ? 0 : 2)}`;
const deg = v => `${v}°`;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const digitSum = n => String(n).split('').reduce((s, d) => s + Number(d), 0);

// ---------- figures (simple SVG, drawn to scale where it matters) ----------
const svgWrap = (w, h, body, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" font-family="Georgia, serif" font-size="16">${body}</svg>`;

const FIG_L_SHAPE = svgWrap(300, 220, `
  <path d="M30 30 H190 V90 H270 V190 H30 Z" fill="#eef4f8" stroke="#1d2a35" stroke-width="2"/>
  <text x="150" y="212" text-anchor="middle">12</text>
  <text x="14" y="115" text-anchor="middle">8</text>
  <text x="230" y="82" text-anchor="middle">4</text>
  <text x="203" y="65" text-anchor="middle">3</text>`, 'An L-shaped figure: a 12 by 8 rectangle with a 4 by 3 rectangle removed from the top right corner. All corners are right angles.');

const FIG_TRIANGLE = svgWrap(340, 200, `
  <path d="M30 170 H230 L120 40 Z" fill="#eef4f8" stroke="#1d2a35" stroke-width="2"/>
  <line x1="230" y1="170" x2="320" y2="170" stroke="#1d2a35" stroke-width="2" stroke-dasharray="6 4"/>
  <text x="62" y="162">48°</text>
  <text x="252" y="160">115°</text>
  <text x="114" y="78">x°</text>
  <text x="16" y="188">A</text><text x="226" y="192">B</text><text x="114" y="32">C</text>`, 'Triangle ABC with angle A equal to 48 degrees. Side AB is extended past B, and the exterior angle at B is 115 degrees. Angle C is marked x.');

function isoCube(n = 5, s = 26) {
  // Isometric drawing of an n x n x n cube built from small cubes (three visible faces with grid lines).
  const cx = 160, cy = 150, dx = s * Math.cos(Math.PI / 6), dy = s * Math.sin(Math.PI / 6);
  const P = (x, y, z) => [cx + (x - y) * dx, cy + (x + y) * dy - z * s];
  const line = (a, b) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#1d2a35" stroke-width="1.2"/>`;
  let out = '';
  const face = (pts, fill) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="#1d2a35" stroke-width="2"/>`;
  out += face([P(0, 0, n), P(n, 0, n), P(n, n, n), P(0, n, n)], '#dbe9f3');
  out += face([P(n, 0, 0), P(n, n, 0), P(n, n, n), P(n, 0, n)], '#c3d8e8');
  out += face([P(0, n, 0), P(n, n, 0), P(n, n, n), P(0, n, n)], '#eef4f8');
  for (let i = 1; i < n; i++) {
    out += line(P(i, 0, n), P(i, n, n)) + line(P(0, i, n), P(n, i, n));          // top
    out += line(P(n, i, 0), P(n, i, n)) + line(P(n, 0, i), P(n, n, i));          // right
    out += line(P(i, n, 0), P(i, n, n)) + line(P(0, n, i), P(n, n, i));          // left
  }
  return svgWrap(320, 300, out, `A large cube built from ${n ** 3} small cubes, ${n} along each edge.`);
}

function dotGrid(cols, rows, tri) {
  const s = 34, m = 20, P = ([x, y]) => [m + x * s, m + (rows - 1 - y) * s];
  let body = '';
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) { const [px, py] = P([x, y]); body += `<circle cx="${px}" cy="${py}" r="3" fill="#5d6b75"/>`; }
  body = `<polygon points="${tri.map(P).map(p => p.join(',')).join(' ')}" fill="#dbe9f3" stroke="#1d2a35" stroke-width="2.5"/>` + body;
  return svgWrap(m * 2 + (cols - 1) * s, m * 2 + (rows - 1) * s, body, 'A triangle drawn on a dot grid where neighboring dots are 1 unit apart.');
}
const GRID_TRI = [[1, 1], [7, 1], [4, 5]];
const FIG_GRID = dotGrid(9, 7, GRID_TRI);

// ---------- the problems ----------
export const problems = [
  {
    id: 'HM001', topic: 'Fractions and percents',
    stem: 'Maya spent 1/3 of her money on a book. Then she spent 1/4 of the money she had left on lunch. She had $15 left. How much money did Maya start with?',
    format: money,
    answer: () => range(1, 500).find(m => F(m).mul(F(2, 3)).mul(F(3, 4)).eq(15)),
    wrong: [
      { why: 'Took 1/3 and 1/4 of the starting amount (1 − 1/3 − 1/4 = 5/12 left)', value: () => F(15).div(F(5, 12)) },
      { why: 'Undid only the lunch step (15 ÷ 3/4)', value: () => F(15).div(F(3, 4)) },
      { why: 'Added the fractions wrongly as 1/3 + 1/4 = 2/7, leaving 5/7', value: () => F(15).div(F(5, 7)) },
      { why: 'Answered with the amount spent on the book', value: () => F(30).mul(F(1, 3)) },
    ],
    solution: 'After the book, 2/3 of the money is left. Lunch uses 1/4 of that, so 3/4 of 2/3 = 1/2 of the money is left. Half of the money is $15, so she started with $30.',
  },
  {
    id: 'HM002', topic: 'Fractions and percents',
    stem: 'A jacket cost $60. The store raised the price by 50%. Later, it lowered the new price by 40%. What was the final price?',
    format: money,
    answer: () => F(60).mul(F(150, 100)).mul(F(60, 100)),
    wrong: [
      { why: 'Combined the changes as +50% − 40% = +10% of the original', value: () => F(60).mul(F(110, 100)) },
      { why: 'Gave the amount taken off (40% of $90)', value: () => F(90).mul(F(40, 100)) },
      { why: 'Stopped after the price increase', value: () => F(60).mul(F(150, 100)) },
      { why: 'Treated 40% off as $40 off', value: () => F(90).sub(40) },
    ],
    solution: 'Raised 50%: $60 + $30 = $90. Lowered 40%: 40% of $90 is $36, so $90 − $36 = $54.',
  },
  {
    id: 'HM003', topic: 'Decimals and order of operations',
    stem: 'What is the value of 0.6 × 0.4 + 0.2 ÷ 0.5?',
    format: v => Frac.of(v).value.toString(),
    answer: () => F(6, 10).mul(F(4, 10)).add(F(2, 10).div(F(5, 10))),
    wrong: [
      { why: 'Worked left to right: (0.6 × 0.4 + 0.2) ÷ 0.5', value: () => F(6, 10).mul(F(4, 10)).add(F(2, 10)).div(F(5, 10)) },
      { why: 'Misplaced the decimal point: 0.6 × 0.4 = 2.4', value: () => F(24, 10).add(F(2, 10).div(F(5, 10))) },
      { why: 'Divided the wrong way: 0.5 ÷ 0.2 = 2.5', value: () => F(6, 10).mul(F(4, 10)).add(F(5, 10).div(F(2, 10))) },
      { why: 'Multiplied instead of dividing: 0.2 × 0.5', value: () => F(6, 10).mul(F(4, 10)).add(F(2, 10).mul(F(5, 10))) },
    ],
    solution: 'Multiply and divide first: 0.6 × 0.4 = 0.24 and 0.2 ÷ 0.5 = 0.4. Then add: 0.24 + 0.4 = 0.64.',
  },
  {
    id: 'HM004', topic: 'Fractions and percents',
    stem: 'What is the value of 1/2 + 1/6 + 1/12 + 1/20 + 1/30?',
    format: v => String(v),
    answer: () => [2, 6, 12, 20, 30].reduce((s, d) => s.add(F(1, d)), F(0)),
    wrong: [
      { why: 'Added numerators and added denominators: 5/70', value: () => F(5, 2 + 6 + 12 + 20 + 30) },
      { why: 'Left out the last fraction', value: () => [2, 6, 12, 20].reduce((s, d) => s.add(F(1, d)), F(0)) },
      { why: 'Used the pattern 1 − 1/n but was off by one (1 − 1/7)', value: () => F(1).sub(F(1, 7)) },
      { why: 'Subtracted the last fraction from 1 (1 − 1/30)', value: () => F(1).sub(F(1, 30)) },
    ],
    solution: 'Each fraction splits into a difference: 1/2 = 1 − 1/2, 1/6 = 1/2 − 1/3, 1/12 = 1/3 − 1/4, 1/20 = 1/4 − 1/5, 1/30 = 1/5 − 1/6. Almost everything cancels, leaving 1 − 1/6 = 5/6.',
  },
  {
    id: 'HM005', topic: 'Fractions and percents',
    stem: '3/4 of 2/5 of a number is 18. What is 5/6 of the number?',
    format: v => (Frac.of(v).d === 1 ? String(v) : String(Frac.of(v).value)),
    answer: () => { const n = range(1, 1000).find(x => F(x).mul(F(2, 5)).mul(F(3, 4)).eq(18)); return F(n).mul(F(5, 6)); },
    wrong: [
      { why: 'Gave the number itself instead of 5/6 of it', value: () => F(18).div(F(3, 10)) },
      { why: 'Undid only the 3/4 step', value: () => F(18).div(F(3, 4)).mul(F(5, 6)) },
      { why: 'Undid only the 2/5 step', value: () => F(18).div(F(2, 5)).mul(F(5, 6)) },
      { why: 'Took 5/6 of 18', value: () => F(18).mul(F(5, 6)) },
    ],
    solution: '3/4 of 2/5 is 3/10, so 3/10 of the number is 18 and the number is 60. Then 5/6 of 60 is 50.',
  },
  {
    id: 'HM006', topic: 'Number theory',
    stem: 'What is the smallest positive whole number that can be divided evenly by 2, 3, 4, 5 and 6 and leaves a remainder of 1 when divided by 7?',
    answer: () => range(1, 5000).find(n => [2, 3, 4, 5, 6].every(d => n % d === 0) && n % 7 === 1),
    wrong: [
      { why: 'Stopped at the least common multiple of 2, 3, 4, 5, 6 without checking the remainder', value: () => 60 },
      { why: 'Multiplied all five numbers together', value: () => 2 * 3 * 4 * 5 * 6 },
      { why: 'Added 1 to the least common multiple', value: () => 61 },
      { why: 'Made it divisible by 7 too (remainder 0, not 1)', value: () => 420 },
    ],
    solution: 'A number divisible by 2, 3, 4, 5 and 6 is a multiple of 60. Check multiples: 60 ÷ 7 leaves 4, 120 ÷ 7 = 17 remainder 1. The answer is 120.',
  },
  {
    id: 'HM007', topic: 'Number theory',
    stem: 'How many positive whole numbers divide evenly into 72?',
    answer: () => range(1, 72).filter(d => 72 % d === 0).length,
    wrong: [
      { why: 'Counted factor pairs instead of factors', value: () => range(1, 72).filter(d => 72 % d === 0).length / 2 },
      { why: 'Counted the prime factors 2, 2, 2, 3, 3', value: () => 5 },
      { why: 'Left out 1 and 72', value: () => range(2, 71).filter(d => 72 % d === 0).length },
      { why: 'Counted only the different primes, 2 and 3', value: () => 2 },
    ],
    solution: 'List factor pairs: 1×72, 2×36, 3×24, 4×18, 6×12, 8×9. That is 6 pairs, so 12 factors.',
  },
  {
    id: 'HM008', topic: 'Number theory',
    stem: 'What is the ones digit of 9¹¹ (9 multiplied by itself 11 times)?',
    answer: () => { let d = 1; for (let i = 0; i < 11; i++) d = (d * 9) % 10; return d; },
    wrong: [
      { why: 'Mixed up odd and even powers (even powers of 9 end in 1)', value: () => 1 },
      { why: 'Added instead of multiplying: 9 + 11 = 20', value: () => (9 + 11) % 10 },
      { why: null, value: () => 3 },
      { why: null, value: () => 7 },
    ],
    solution: 'Powers of 9 end in 9, 1, 9, 1, … : odd powers end in 9 and even powers end in 1. Since 11 is odd, 9¹¹ ends in 9.',
  },
  {
    id: 'HM009', topic: 'Counting and probability',
    stem: 'In a soccer league, each of 7 teams plays every other team exactly twice. How many games are played in all?',
    answer: () => { let g = 0; for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) if (a !== b) g++; return g; },
    wrong: [
      { why: 'Counted each pair of teams only once', value: () => (7 * 6) / 2 },
      { why: 'Counted each game twice (once for each team)', value: () => 7 * 6 * 2 },
      { why: 'Multiplied 7 × 7, letting a team play itself', value: () => 49 },
      { why: 'Multiplied the number of teams by 2', value: () => 14 },
    ],
    solution: 'There are 7 × 6 ÷ 2 = 21 pairs of teams. Each pair plays twice, so 42 games.',
  },
  {
    id: 'HM010', topic: 'Counting and probability',
    stem: 'A bag holds 3 red, 5 blue and 4 green marbles. Two marbles are taken out at random, one after the other, without putting the first one back. What is the probability that both are blue?',
    format: v => String(v),
    answer: () => {
      const bag = [...Array(3).fill('r'), ...Array(5).fill('b'), ...Array(4).fill('g')];
      let both = 0, all = 0;
      for (let i = 0; i < bag.length; i++) for (let j = 0; j < bag.length; j++) if (i !== j) { all++; if (bag[i] === 'b' && bag[j] === 'b') both++; }
      return F(both, all);
    },
    wrong: [
      { why: 'Put the first marble back (5/12 × 5/12)', value: () => F(5, 12).mul(F(5, 12)) },
      { why: 'Found only the chance the first marble is blue', value: () => F(5, 12) },
      { why: 'Lowered the total but not the number of blue marbles (5/12 × 5/11)', value: () => F(5, 12).mul(F(5, 11)) },
      { why: 'Lowered the blue marbles but not the total (5/12 × 4/12)', value: () => F(5, 12).mul(F(4, 12)) },
    ],
    solution: 'First marble blue: 5/12. Then 4 blue are left out of 11: 4/11. Multiply: 5/12 × 4/11 = 20/132 = 5/33.',
  },
  {
    id: 'HM011', topic: 'Counting and probability',
    stem: 'How many three-digit numbers have digits that add up to 5? (For example, 140 is one of them.)',
    answer: () => range(100, 999).filter(n => digitSum(n) === 5).length,
    wrong: [
      { why: 'Allowed a first digit of 0 (counted 005, 014, …)', value: () => range(0, 999).filter(n => digitSum(n) === 5).length },
      { why: 'Did not allow any 0 digits', value: () => range(100, 999).filter(n => digitSum(n) === 5 && !String(n).includes('0')).length },
      { why: 'Listed groups of digits (like 1, 4, 0) instead of numbers', value: () => 5 },
      { why: 'Counted only numbers whose digits are all different', value: () => range(100, 999).filter(n => digitSum(n) === 5 && new Set(String(n)).size === 3).length },
    ],
    solution: 'Go by first digit. First digit 1: the other two add to 4, which gives 5 numbers (104, 113, 122, 131, 140). First digit 2: 4 numbers. 3: 3. 4: 2. 5: 1 (500). Total 5 + 4 + 3 + 2 + 1 = 15.',
  },
  {
    id: 'HM012', topic: 'Geometry and measurement', figure: FIG_L_SHAPE,
    stem: 'The figure is a 12-by-8 rectangle with a 4-by-3 rectangle cut out of one corner. All corners are right angles. What is the perimeter of the figure?',
    answer: () => { const pts = [[0, 0], [8, 0], [8, 3], [12, 3], [12, 8], [0, 8]]; return pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); }, 0); },
    wrong: [
      { why: 'Subtracted the two cut sides from the rectangle’s perimeter', value: () => 40 - 4 - 3 },
      { why: 'Found the area instead of the perimeter', value: () => 12 * 8 - 4 * 3 },
      { why: 'Added the small rectangle’s whole perimeter', value: () => 40 + 14 },
      { why: 'Added only the two labeled sides 12 and 8', value: () => 20 },
    ],
    solution: 'Cutting a corner out moves two sides inward without changing their lengths, so the perimeter is the same as the full rectangle: 2 × (12 + 8) = 40.',
  },
  {
    id: 'HM013', topic: 'Geometry and measurement', figure: FIG_TRIANGLE,
    stem: 'In triangle ABC, angle A measures 48°. Side AB is extended past B, making an outside angle of 115° at B. What is the value of x?',
    format: deg,
    answer: () => 180 - 48 - (180 - 115),
    wrong: [
      { why: 'Used 115° as the angle inside the triangle', value: () => 180 - 48 - 115 },
      { why: 'Gave the inside angle at B instead of angle C', value: () => 180 - 115 },
      { why: 'Subtracted only angle A from 180°', value: () => 180 - 48 },
      { why: 'Added the two marked angles', value: () => 48 + 115 },
    ],
    solution: 'The inside angle at B is 180° − 115° = 65°. The angles of a triangle add to 180°, so x = 180 − 48 − 65 = 67.',
  },
  {
    id: 'HM014', topic: 'Geometry and measurement', figure: isoCube(5),
    stem: 'A large cube is built from 125 small cubes, 5 along each edge. The outside of the large cube is painted. How many small cubes have paint on exactly two faces?',
    answer: () => { let c = 0; for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) { const faces = [x, y, z].filter(v => v === 0 || v === 4).length; if (faces === 2) c++; } return c; },
    wrong: [
      { why: 'Counted cubes with exactly one painted face', value: () => 6 * 3 * 3 },
      { why: 'Counted the corner cubes (they have three painted faces)', value: () => 8 },
      { why: 'Counted all 5 cubes along each of the 12 edges', value: () => 12 * 5 },
      { why: 'Counted every cube with any paint', value: () => 125 - 27 },
    ],
    solution: 'Cubes with exactly two painted faces lie along an edge but not at a corner. Each of the 12 edges has 5 − 2 = 3 such cubes, so 12 × 3 = 36.',
  },
  {
    id: 'HM015', topic: 'Geometry and measurement', figure: FIG_GRID,
    stem: 'The triangle is drawn on a dot grid. Neighboring dots are 1 unit apart, across and up and down. What is the area of the triangle, in square units?',
    answer: () => { const [[a, b], [c, d], [e, f]] = GRID_TRI; return Math.abs(a * (d - f) + c * (f - b) + e * (b - d)) / 2; },
    wrong: [
      { why: 'Forgot to take half of base × height', value: () => 6 * 4 },
      { why: 'Used a slanted side (length 5) as the height', value: () => (6 * 5) / 2 },
      { why: 'Added the base and height', value: () => 6 + 4 },
      { why: 'Found the perimeter (6 + 5 + 5)', value: () => 16 },
    ],
    solution: 'The base runs along the bottom for 6 units. The top point is 4 units above it, so the height is 4. Area = ½ × 6 × 4 = 12.',
  },
  {
    id: 'HM016', topic: 'Rates, ratios and averages',
    stem: 'The average of five numbers is 18. When one of the numbers is removed, the average of the other four is 16. What number was removed?',
    answer: () => 5 * 18 - 4 * 16,
    wrong: [
      { why: 'Subtracted the two averages', value: () => 18 - 16 },
      { why: 'Used 5 numbers for both totals (5 × 18 − 5 × 16)', value: () => 5 * 18 - 5 * 16 },
      { why: 'Added the two averages', value: () => 18 + 16 },
      { why: 'Averaged the two averages', value: () => (18 + 16) / 2 },
    ],
    solution: 'The five numbers add to 5 × 18 = 90. The four that remain add to 4 × 16 = 64. The removed number is 90 − 64 = 26.',
  },
  {
    id: 'HM017', topic: 'Rates, ratios and averages',
    stem: 'In a chess club, the ratio of boys to girls is 3 : 5. After 6 more boys join, there are equal numbers of boys and girls. How many students were in the club before the new boys joined?',
    answer: () => { const k = range(1, 100).find(k => 3 * k + 6 === 5 * k); return 8 * k; },
    wrong: [
      { why: 'Gave the total after the new boys joined', value: () => 30 },
      { why: 'Gave only the number of girls', value: () => 15 },
      { why: 'Gave only the original number of boys', value: () => 9 },
      { why: 'Added the ratio parts 3 + 5', value: () => 8 },
    ],
    solution: 'Say there were 3k boys and 5k girls. Then 3k + 6 = 5k, so k = 3: 9 boys and 15 girls, 24 students in all.',
  },
  {
    id: 'HM018', topic: 'Rates, ratios and averages',
    stem: 'Pipe A alone fills a tank in 6 hours. Pipe B alone fills the same tank in 3 hours. How many hours does it take both pipes together to fill the empty tank?',
    format: v => String(Frac.of(v).value),
    answer: () => F(1).div(F(1, 6).add(F(1, 3))),
    wrong: [
      { why: 'Averaged the two times', value: () => F(6 + 3, 2) },
      { why: 'Added the two times', value: () => F(9) },
      { why: 'Subtracted the two times', value: () => F(3) },
      { why: 'Gave the part filled in one hour (1/6 + 1/3) as the time', value: () => F(1, 6).add(F(1, 3)) },
    ],
    solution: 'In one hour, A fills 1/6 of the tank and B fills 1/3 = 2/6. Together they fill 3/6 = 1/2 of the tank each hour, so the tank fills in 2 hours.',
  },
  {
    id: 'HM019', topic: 'Patterns and algebra',
    stem: 'The pattern 1, 4, 9, 16, 25, … continues. What is the 20th number minus the 19th number?',
    answer: () => { const seq = range(1, 20).map(n => n * n); return seq[19] - seq[18]; },
    wrong: [
      { why: 'Gave the 20th number itself', value: () => 400 },
      { why: 'Used 2 × 20 for the jump', value: () => 40 },
      { why: 'Used the jump into the 19th number (2 × 19 − 1)', value: () => 37 },
      { why: 'Used 2 × 20 + 1 for the jump', value: () => 41 },
    ],
    solution: 'The numbers are 1², 2², 3², …, so the 20th is 400 and the 19th is 361. 400 − 361 = 39. (The jumps are the odd numbers 3, 5, 7, …; the jump into the 20th number is 2 × 20 − 1 = 39.)',
  },
  {
    id: 'HM020', topic: 'Patterns and algebra',
    stem: 'In 5 years, Ana will be twice as old as she was 7 years ago. How old is Ana now?',
    answer: () => range(1, 120).find(a => a + 5 === 2 * (a - 7)),
    wrong: [
      { why: 'Did not multiply the 7 by 2 (a + 5 = 2a − 7)', value: () => range(1, 120).find(a => a + 5 === 2 * a - 7) },
      { why: 'Gave her age in 5 years', value: () => 24 },
      { why: 'Left out the “in 5 years” part (a = 2(a − 7))', value: () => range(1, 120).find(a => a === 2 * (a - 7)) },
      { why: 'Mixed up future and past (a − 5 = 2(a − 7))', value: () => range(1, 120).find(a => a - 5 === 2 * (a - 7)) },
    ],
    solution: 'If Ana is a now, then a + 5 = 2(a − 7) = 2a − 14. So a = 19. Check: in 5 years she is 24, and 7 years ago she was 12; 24 is twice 12.',
  },
];

// ---------- shortcuts and shared topic names (added after the first review) ----------
export const TOPICS = {
  ARITH: 'Arithmetic, fractions and percents', NT: 'Number theory', COUNT: 'Counting and probability',
  GEO: 'Geometry and measurement', RATE: 'Rates, ratios and averages', ALG: 'Patterns, algebra and logic',
};
const TOPIC_RENAME = { 'Fractions and percents': TOPICS.ARITH, 'Decimals and order of operations': TOPICS.ARITH, 'Patterns and algebra': TOPICS.ALG };
const SHORTCUTS = {
  HM001: { kind: 'math', note: 'Work backwards: before lunch she had $15 ÷ 3/4 = $20, and before the book she had $20 ÷ 2/3 = $30.', check: () => F(15).div(F(3, 4)).div(F(2, 3)) },
  HM004: { kind: 'math', note: 'Each fraction is a difference (1/6 = 1/2 − 1/3, and so on), so the sum collapses to 1 − 1/6.', check: () => F(1).sub(F(1, 6)) },
  HM006: { kind: 'math', note: 'The number must be a multiple of 60, so just test 60, 120, 180, … for a remainder of 1 when divided by 7.', check: () => [60, 120, 180, 240].find(m => m % 7 === 1) },
  HM012: { kind: 'math', note: 'Cutting out a corner moves two sides inward without changing their lengths, so the perimeter equals the full rectangle’s: 2 × (12 + 8).', check: () => 2 * (12 + 8) },
  HM014: { kind: 'math', note: 'Two-face cubes sit on the edges but not the corners: 12 edges × 3 cubes each.', check: () => 12 * (5 - 2) },
  HM017: { kind: 'test-choices', note: 'Test the choices: the total must split 3 : 5, so it must be a multiple of 8. Only 24 works (9 boys + 6 = 15 girls).', test: v => Number.isInteger(v / 8) && (3 * v) / 8 + 6 === (5 * v) / 8 },
  HM019: { kind: 'math', note: 'Difference of squares: 20² − 19² = (20 + 19) × (20 − 19) = 39.', check: () => (20 + 19) * (20 - 19) },
  HM020: { kind: 'test-choices', note: 'Test the choices: only 19 works, since 19 + 5 = 24 and 19 − 7 = 12.', test: a => a + 5 === 2 * (a - 7) },
};
for (const p of problems) {
  p.topic = TOPIC_RENAME[p.topic] || p.topic;
  if (SHORTCUTS[p.id]) p.shortcut = SHORTCUTS[p.id];
}
