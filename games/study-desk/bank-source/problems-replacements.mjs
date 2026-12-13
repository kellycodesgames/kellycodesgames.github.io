// 24 harder replacement problems, written after comparing the bank with Hunter's Sample Exam #2.
// Each keeps the ID of the routine problem it replaces. Same rules as the other problem files.
import { F, Frac } from './frac.mjs';
import { TOPICS as T } from './problems-01-20.mjs';
import { svgWrap, text, poly, line, SHADE, FILL } from './figures.mjs';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mixed = v => { const f = Frac.of(v); if (f.d === 1) return String(f.n); const w = Math.floor(f.n / f.d), r = f.n - w * f.d; return w ? `${w} ${r}/${f.d}` : `${r}/${f.d}`; };
const dec = v => String(v instanceof Frac ? v.value : Number(v));
const pct = v => `${dec(v)}%`;
const shoelace = pts => Math.abs(pts.reduce((s, [a, b], i) => { const [c, d] = pts[(i + 1) % pts.length]; return s + a * d - b * c; }, 0)) / 2;

// ---------- figures ----------
const BOOKS = [[0, 2], [1, 4], [2, 6], [3, 5], [4, 2], [5, 1]];
const FIG_DOTPLOT = svgWrap(340, 210, (() => {
  let b = line([30, 170], [320, 170]);
  BOOKS.forEach(([v, n], i) => { const x = 50 + i * 52; b += text(x, 192, v, 'middle', 15); for (let k = 0; k < n; k++) b += `<circle cx="${x}" cy="${158 - k * 22}" r="8" fill="#1d3346"/>`; });
  return b + text(175, 208, 'Books read last month', 'middle', 13);
})(), 'Dot plot of books read last month. 0 books: 2 dots. 1 book: 4 dots. 2 books: 6 dots. 3 books: 5 dots. 4 books: 2 dots. 5 books: 1 dot.');

const FIG_OCTAGON = svgWrap(220, 220, poly(range(0, 7).map(i => { const a = Math.PI / 8 + (i * Math.PI) / 4; return [110 + 90 * Math.cos(a), 110 + 90 * Math.sin(a)].map(v => v.toFixed(1)); })), 'A regular octagon: a shape with 8 equal sides.');

const FIG_CUT_CUBE = svgWrap(260, 250, `
  ${poly([[40, 90], [140, 40], [220, 80], [156, 112], [92, 112]], '#dbe9f3')}
  ${poly([[40, 90], [92, 112], [120, 160], [120, 230], [40, 190]], '#eef4f8')}
  ${poly([[156, 112], [220, 80], [220, 180], [120, 230], [120, 160]], '#c3d8e8')}
  ${poly([[92, 112], [156, 112], [120, 160]], SHADE)}
  ${text(196, 150, '', 'start', 13)}`, 'A cube with its front top corner sliced off by a flat cut, leaving a small triangular face where the corner was.');

const TRI4 = [[0, 0], [4, 2], [2, 4]];
const FIG_GRID_TRI = svgWrap(240, 240, (() => {
  const s = 50, m = 20, P = ([x, y]) => [m + x * s, m + (4 - y) * s];
  let b = poly([[m, m], [m + 4 * s, m], [m + 4 * s, m + 4 * s], [m, m + 4 * s]]);
  b += poly(TRI4.map(P), SHADE);
  for (let i = 1; i < 4; i++) b += `<line x1="${m + i * s}" y1="${m}" x2="${m + i * s}" y2="${m + 4 * s}" stroke="#8a9aa6" stroke-width="1"/><line x1="${m}" y1="${m + i * s}" x2="${m + 4 * s}" y2="${m + i * s}" stroke="#8a9aa6" stroke-width="1"/>`;
  return b + poly(TRI4.map(P), 'none');
})(), 'A square divided into a 4 by 4 grid of small squares. A shaded triangle joins the bottom-left corner, the middle of the right side and the middle of the top side.');

const NET = { top: 1, row: [2, 3, 4, 5], bottom: 6 };
const FIG_NET = svgWrap(300, 200, (() => {
  const s = 56, x0 = 38, y0 = 16; let b = '';
  const sq = (c, r, n) => { b += `<rect x="${x0 + c * s}" y="${y0 + r * s}" width="${s}" height="${s}" fill="${FILL}" stroke="#1d2a35" stroke-width="2"/>` + text(x0 + c * s + s / 2, y0 + r * s + s / 2 + 7, n, 'middle', 22); };
  sq(1, 0, NET.top); NET.row.forEach((n, i) => sq(i, 1, n)); sq(1, 2, NET.bottom);
  return b;
})(), 'A cross-shaped net of six squares: a row of four squares numbered 2, 3, 4, 5, with square 1 above the 3 and square 6 below the 3.');

const PLUS = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
const FIG_PLUS = svgWrap(220, 220, PLUS.map(([c, r]) => `<rect x="${30 + c * 54}" y="${30 + r * 54}" width="54" height="54" fill="${FILL}" stroke="#1d2a35" stroke-width="2"/>`).join('') + text(111, 24, '2 in', 'middle', 13), 'Five equal squares joined edge to edge in a plus-sign shape. Each square has sides of 2 inches.');

const MAGIC = [[8, 'x', 6], ['', 5, ''], [4, '', 2]];
const FIG_MAGIC = svgWrap(220, 220, MAGIC.flatMap((row, r) => row.map((v, c) => `<rect x="${20 + c * 60}" y="${20 + r * 60}" width="60" height="60" fill="${FILL}" stroke="#1d2a35" stroke-width="2"/>` + text(50 + c * 60, 58 + r * 60, v, 'middle', 22))).join(''), 'A 3 by 3 magic square. Top row: 8, x, 6. Middle row: blank, 5, blank. Bottom row: 4, blank, 2.');

const FIG_BORDERS = svgWrap(420, 150, [3, 4, 5].map((n, i) => { const s = 22, x0 = 20 + [0, 100, 222][i], y0 = 20; let b = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) b += `<rect x="${x0 + c * s}" y="${y0 + r * s}" width="${s}" height="${s}" fill="${r === 0 || c === 0 || r === n - 1 || c === n - 1 ? SHADE : '#ffffff'}" stroke="#1d2a35" stroke-width="1.5"/>`; return b + text(x0 + (n * s) / 2, 145, `Figure ${n}`, 'middle', 13); }).join(''), 'Three square figures, 3 by 3, 4 by 4 and 5 by 5 small squares. In each, the squares around the edge are shaded and the inside squares are white.');

export const problems = [
  {
    id: 'HM007', topic: T.COUNT,
    stem: 'A book has pages numbered 1 to 150. When all the page numbers are printed, how many times is the digit 7 printed?',
    answer: () => range(1, 150).reduce((s, n) => s + String(n).split('').filter(d => d === '7').length, 0),
    wrong: [
      { why: 'Counted only 7s in the ones place', value: () => range(1, 150).filter(n => n % 10 === 7).length },
      { why: 'Counted only 7s in the tens place', value: () => range(1, 150).filter(n => Math.floor(n / 10) % 10 === 7).length },
      { why: 'Counted page 77 only once', value: () => 24 },
      { why: null, value: () => 30 },
    ],
    solution: 'Ones place: 7, 17, 27, …, 147 gives 15 sevens. Tens place: 70 to 79 gives 10 sevens. Total 25 (page 77 has two 7s, one counted in each list).',
  },
  {
    id: 'HM009', topic: T.COUNT, figure: FIG_OCTAGON,
    stem: 'A diagonal joins two corners of a shape that are not next to each other. How many diagonals does an octagon (an 8-sided shape) have?',
    answer: () => { let k = 0; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ((b - a) % 8 !== 1 && (a - b + 8) % 8 !== 1) k++; return k; },
    wrong: [
      { why: null, value: () => 24 },
      { why: 'Counted every pair of corners, including the sides', value: () => (8 * 7) / 2 },
      { why: 'Counted each diagonal twice (8 × 5)', value: () => 8 * 5 },
      { why: 'Counted every pair of corners twice (8 × 7)', value: () => 8 * 7 },
    ],
    solution: 'Each corner joins to 8 − 3 = 5 others by a diagonal (not itself or its two neighbors). 8 × 5 = 40 counts each diagonal from both ends, so there are 40 ÷ 2 = 20.',
    shortcut: { kind: 'math', note: 'Count all pairs of corners and take away the sides: 8 × 7 ÷ 2 = 28 pairs, minus 8 sides = 20.', check: () => (8 * 7) / 2 - 8 },
  },
  {
    id: 'HM024', topic: T.ARITH,
    stem: 'In the last step of a problem, Dev multiplied by 0.5 when he should have divided by 0.5. He got 30. If the rest of his work was correct, what is the correct answer?',
    answer: () => { const before = 30 / 0.5; return before / 0.5; },
    wrong: [
      { why: 'Halved 30 again', value: () => 30 * 0.5 },
      { why: 'Undid the mistake twice in the wrong direction (30 × 0.5 × 0.5)', value: () => 7.5 },
      { why: 'Kept Dev’s answer', value: () => 30 },
      { why: 'Undid the mistake but forgot to do the correct step', value: () => 60 },
    ],
    solution: 'Before the last step, Dev had 30 ÷ 0.5 = 60. The correct step is 60 ÷ 0.5 = 120.',
    shortcut: { kind: 'math', note: 'Multiplying by 0.5 halves a number, and dividing by 0.5 doubles it. The right answer is 4 times Dev’s: 30 × 4 = 120.', check: () => 30 * 4 },
  },
  {
    id: 'HM025', topic: T.ARITH,
    stem: 'How many fractions with a denominator of 20 and a whole-number numerator are between 1/4 and 3/5, not counting the ends?',
    answer: () => range(1, 19).filter(n => F(n, 20).cmp(F(1, 4)) > 0 && F(n, 20).cmp(F(3, 5)) < 0).length,
    wrong: [
      { why: null, value: () => 3 },
      { why: 'Subtracted the numerators 11 − 6 without adding 1', value: () => 5 },
      { why: 'Counted one of the ends', value: () => 7 },
      { why: 'Counted both ends', value: () => 8 },
    ],
    solution: '1/4 = 5/20 and 3/5 = 12/20. The fractions in between are 6/20, 7/20, …, 11/20: six of them.',
  },
  {
    id: 'HM030', topic: T.COUNT, figure: FIG_DOTPLOT, format: mixed,
    stem: 'The dot plot shows how many books each student in a class read last month. Each dot is one student. What is the mean (average) number of books read?',
    answer: () => { const total = BOOKS.reduce((s, [v, n]) => s + v * n, 0), people = BOOKS.reduce((s, [, n]) => s + n, 0); return F(total, people); },
    wrong: [
      { why: 'Gave the median instead of the mean', value: () => F(2) },
      { why: 'Averaged the smallest and largest values', value: () => F(5, 2) },
      { why: 'Gave the number of students in the tallest column', value: () => F(6) },
      { why: 'Divided the total books by the 6 columns instead of the 20 students', value: () => F(44, 6) },
    ],
    solution: 'There are 2 + 4 + 6 + 5 + 2 + 1 = 20 students. They read 0×2 + 1×4 + 2×6 + 3×5 + 4×2 + 5×1 = 44 books. The mean is 44 ÷ 20 = 2.2, or 2 1/5.',
  },
  {
    id: 'HM032', topic: T.GEO,
    stem: 'A 12-inch by 8-inch sheet of paper is folded in half so the 12-inch sides meet, then folded in half the same way again. What is the perimeter of the folded shape, in inches?',
    answer: () => { let [l, w] = [12, 8]; w /= 2; w /= 2; return 2 * (l + w); },
    wrong: [
      { why: 'Quartered the original perimeter', value: () => 40 / 4 },
      { why: 'Halved the original perimeter', value: () => 40 / 2 },
      { why: 'Folded the other way (12 → 6 → 3)', value: () => 2 * (3 + 8) },
      { why: 'Used the perimeter before folding', value: () => 40 },
    ],
    solution: 'Each fold halves the 8-inch width: 8 → 4 → 2. The folded shape is 12 by 2, with perimeter 2 × (12 + 2) = 28 inches.',
  },
  {
    id: 'HM035', topic: T.GEO, format: v => Number(v).toLocaleString('en-US'),
    stem: 'A fish tank is 50 cm long and 20 cm wide, with water 12 cm deep. When a rock is placed in the tank, the water rises to 15 cm. What is the volume of the rock, in cubic centimeters?',
    answer: () => 50 * 20 * (15 - 12),
    wrong: [
      { why: 'Forgot the width (50 × 3)', value: () => 50 * 3 },
      { why: 'Forgot to multiply by the rise of 3 cm', value: () => 50 * 20 },
      { why: 'Gave the volume of the water before the rock', value: () => 50 * 20 * 12 },
      { why: 'Gave the volume of the water and rock together', value: () => 50 * 20 * 15 },
    ],
    solution: 'The rock pushes the water up 3 cm. Its volume equals the extra space filled: 50 × 20 × 3 = 3,000 cubic centimeters.',
  },
  {
    id: 'HM037', topic: T.RATE, format: dec,
    stem: 'A 10-liter jug of drink is 30% orange juice and the rest water. How many liters of orange juice must be added to make the drink 50% orange juice?',
    answer: () => { for (let x = 0; x <= 20; x += 0.5) if ((3 + x) * 2 === 10 + x) return x; },
    wrong: [
      { why: 'Added 20% of 10 liters', value: () => 2 },
      { why: 'Doubled the orange juice (added 3 more)', value: () => 3 },
      { why: 'Made the orange juice half of the water', value: () => 3.5 },
      { why: null, value: () => 1 },
    ],
    solution: 'The jug has 3 liters of juice and 7 of water. For 50%, juice must equal water, so it needs 7 liters of juice: add 4 liters.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: adding 4 liters gives 7 liters of juice in 14 liters, exactly half.', test: x => (3 + x) * 2 === 10 + x },
  },
  {
    id: 'HM043', topic: T.ARITH, format: pct,
    stem: 'A price is raised by 30%. Then the new price is lowered by 30%. The final price is what percent of the original price?',
    answer: () => F(130, 100).mul(F(70, 100)).mul(100),
    wrong: [
      { why: 'Gave the percent lost instead of the percent kept', value: () => F(9) },
      { why: 'Used only the decrease', value: () => F(70) },
      { why: 'Assumed the two changes cancel', value: () => F(100) },
      { why: 'Used only the increase', value: () => F(130) },
    ],
    solution: 'Start with $100. Up 30% gives $130. Down 30% of $130 ($39) gives $91. That is 91% of the original.',
  },
  {
    id: 'HM045', topic: T.ARITH, format: dec,
    stem: 'What is 20% of (2 1/2 + 3/4 × 2)?',
    answer: () => F(20, 100).mul(F(5, 2).add(F(3, 4).mul(2))),
    wrong: [
      { why: 'Misplaced the decimal point', value: () => F(8, 100) },
      { why: 'Added before multiplying: (2 1/2 + 3/4) × 2', value: () => F(20, 100).mul(F(5, 2).add(F(3, 4)).mul(2)) },
      { why: 'Forgot to take 20%', value: () => F(4) },
      { why: 'Multiplied by 20 instead of 20%', value: () => F(80) },
    ],
    solution: 'Inside the parentheses, multiply first: 3/4 × 2 = 1 1/2. Then 2 1/2 + 1 1/2 = 4. 20% of 4 is 0.8.',
  },
  {
    id: 'HM055', topic: T.GEO, format: mixed,
    stem: 'A rug is 5 feet 3 inches long and 4 feet wide. What is its area in square yards? (1 yard = 3 feet, 1 foot = 12 inches)',
    answer: () => F(5 * 12 + 3, 12).mul(4).div(9),
    wrong: [
      { why: 'Gave only the length in yards', value: () => F(63, 36) },
      { why: 'Divided square feet by 3 instead of 9', value: () => F(21, 3) },
      { why: 'Stopped at square feet', value: () => F(21) },
      { why: 'Multiplied by 3 instead of dividing', value: () => F(63) },
    ],
    solution: '5 feet 3 inches = 5 1/4 feet. Area = 5 1/4 × 4 = 21 square feet. A square yard is 3 × 3 = 9 square feet, so 21 ÷ 9 = 2 1/3 square yards.',
  },
  {
    id: 'HM062', topic: T.ARITH, format: v => `$${v}`,
    stem: 'Lin spent 40% of her money on a game and then $12 on lunch. She had 1/3 of her money left. How much money did she start with?',
    answer: () => range(1, 500).find(m => F(m).mul(F(60, 100)).sub(12).eq(F(m, 3))),
    wrong: [
      { why: 'Ignored the 40% spent on the game', value: () => range(1, 500).find(m => m - 12 === m / 3) },
      { why: 'Treated the $12 as 60% of her money', value: () => 12 / 0.6 },
      { why: 'Treated the $12 as 1/3 of her money', value: () => 36 },
      { why: null, value: () => 60 },
    ],
    solution: 'After the game she had 60% = 3/5 of her money. Lunch took $12 and left 1/3, so $12 = 3/5 − 1/3 = 4/15 of her money. Her money was 12 ÷ 4/15 = $45.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: from $45, 40% is $18, leaving $27; minus $12 leaves $15, which is 1/3 of $45.', test: m => Math.abs(m * 0.6 - 12 - m / 3) < 1e-9 },
  },
  {
    id: 'HM066', topic: T.ARITH, format: mixed,
    stem: 'A recipe for 6 muffins uses 1 3/4 cups of flour. How many cups of flour are needed for 15 muffins?',
    answer: () => F(7, 4).mul(F(15, 6)),
    wrong: [
      { why: 'Gave the scale factor 15 ÷ 6', value: () => F(15, 6) },
      { why: 'Scaled only the whole cup: 1 × 2 1/2 + 3/4', value: () => F(5, 2).add(F(3, 4)) },
      { why: 'Multiplied by 3 instead of 2 1/2', value: () => F(7, 4).mul(3) },
      { why: 'Added a cup for each of the 9 extra muffins', value: () => F(7, 4).add(9) },
    ],
    solution: '15 muffins is 15/6 = 2 1/2 batches. 1 3/4 × 2 1/2 = 7/4 × 5/2 = 35/8 = 4 3/8 cups.',
  },
  {
    id: 'HM080', topic: T.ALG,
    stem: 'If 3 girls leave a club, there will be twice as many boys as girls. If instead 8 boys leave, there will be equal numbers of boys and girls. How many members does the club have?',
    answer: () => { for (let g = 3; g < 100; g++) for (let b = 8; b < 200; b++) if (b === 2 * (g - 3) && b - 8 === g) return g + b; },
    wrong: [
      { why: 'Gave only the number of girls', value: () => 14 },
      { why: 'Gave only the number of boys', value: () => 22 },
      { why: 'Gave the total after 8 boys leave', value: () => 28 },
      { why: 'Gave the total after 3 girls leave', value: () => 33 },
    ],
    solution: 'Boys = girls + 8, and boys = 2 × (girls − 3). So girls + 8 = 2 × girls − 6, giving 14 girls and 22 boys: 36 members.',
    shortcut: { kind: 'test-choices', note: 'Test the choices: 36 members as 14 girls and 22 boys works for both clues (22 = 2 × 11, and 22 − 8 = 14).', test: t => range(0, t).some(g => t - g === 2 * (g - 3) && t - g - 8 === g) },
  },
  {
    id: 'HM083', topic: T.ARITH, order: ['n', 'n × n', 'n ÷ 2', 'n − 1/2', '1 ÷ n'],
    stem: 'The number n is between 0 and 1. Which of these expressions has the greatest value?',
    answer: () => {
      const exprs = { n: n => n, 'n × n': n => n * n, 'n ÷ 2': n => n / 2, 'n − 1/2': n => n - 0.5, '1 ÷ n': n => 1 / n };
      const winners = new Set([0.1, 0.25, 0.5, 0.75, 0.9].map(n => Object.entries(exprs).reduce((b, e) => (e[1](n) > b[1](n) ? e : b))[0]));
      if (winners.size !== 1) throw new Error('depends on n'); return [...winners][0];
    },
    wrong: [
      { why: 'Thought multiplying always makes a number bigger', value: () => 'n × n' },
      { why: 'Thought n itself must be the largest', value: () => 'n' },
      { why: 'Mixed up n ÷ 2 with 2 ÷ n', value: () => 'n ÷ 2' },
      { why: null, value: () => 'n − 1/2' },
    ],
    solution: 'For a number between 0 and 1, 1 ÷ n is greater than 1, while all the others are less than 1. For example, with n = 1/2 the values are 1/2, 1/4, 1/4, 0 and 2.',
    shortcut: { kind: 'test-choices', note: 'Try a number: with n = 1/2 the choices are 1/2, 1/4, 1/4, 0 and 2. Only 1 ÷ n comes out largest.', test: v => v === '1 ÷ n' },
  },
  {
    id: 'HM085', topic: T.ARITH,
    stem: '3/7 written as a decimal is 0.428571428571…, with the digits 428571 repeating forever. What is the 41st digit after the decimal point?',
    answer: () => { let r = 3, d; for (let i = 0; i < 41; i++) { r *= 10; d = Math.floor(r / 7); r %= 7; } return d; },
    wrong: [
      { why: 'Counted one place too far in the repeating block', value: () => 1 },
      { why: 'Used the first digit', value: () => 4 },
      { why: 'Counted one place too few in the repeating block', value: () => 5 },
      { why: null, value: () => 8 },
    ],
    solution: 'The block 428571 has 6 digits. 41 = 6 × 6 + 5, so the 41st digit is the 5th digit of the block: 7.',
  },
  {
    id: 'HM087', topic: T.GEO,
    stem: 'A 12-by-30 rectangle is cut into the largest possible equal squares, with nothing left over. How many squares are there?',
    answer: () => { const s = Math.max(...range(1, 12).filter(d => 12 % d === 0 && 30 % d === 0)); return (12 / s) * (30 / s); },
    wrong: [
      { why: 'Gave the number of rows only', value: () => 2 },
      { why: 'Counted only one row of squares', value: () => 5 },
      { why: 'Used 3-by-3 squares', value: () => (12 / 3) * (30 / 3) },
      { why: 'Cut it into 1-by-1 squares', value: () => 360 },
    ],
    solution: 'The largest square side that divides both 12 and 30 is their greatest common factor, 6. That gives 12 ÷ 6 = 2 rows of 30 ÷ 6 = 5 squares: 10 squares.',
  },
  {
    id: 'HM096', topic: T.ALG, figure: FIG_MAGIC,
    stem: 'In a magic square, every row, column and diagonal adds up to the same total. What is the value of x in this magic square?',
    answer: () => { const full = range(1, 9); for (const x of full) { const sum = 8 + 5 + 2; const top = 8 + x + 6; if (top === sum && 4 + 5 + 6 === sum) return x; } },
    wrong: [
      { why: 'Found the missing middle-left number instead', value: () => 15 - 8 - 4 },
      { why: null, value: () => 7 },
      { why: 'Found the missing bottom-middle number instead', value: () => 15 - 4 - 2 },
      { why: 'Gave the magic total instead of x', value: () => 15 },
    ],
    solution: 'The diagonal 8 + 5 + 2 = 15, so every line adds to 15. The top row gives 8 + x + 6 = 15, so x = 1.',
    shortcut: { kind: 'math', note: 'Use the full diagonal first: 8 + 5 + 2 = 15. Then the top row needs 15 − 8 − 6 = 1.', check: () => 8 + 5 + 2 - 8 - 6 },
  },
  {
    id: 'HM098', topic: T.ALG, order: ['Their product is even.', 'Both numbers are odd.', 'Both numbers are even.', 'Their difference is even.', 'One of the numbers is 1.'],
    stem: 'The sum of two whole numbers is odd. Which statement must be true?',
    answer: () => {
      const st = { 'Their product is even.': (a, b) => (a * b) % 2 === 0, 'Both numbers are odd.': (a, b) => a % 2 === 1 && b % 2 === 1, 'Both numbers are even.': (a, b) => a % 2 === 0 && b % 2 === 0, 'Their difference is even.': (a, b) => Math.abs(a - b) % 2 === 0, 'One of the numbers is 1.': (a, b) => a === 1 || b === 1 };
      const pairs = []; for (let a = 0; a < 30; a++) for (let b = 0; b < 30; b++) if ((a + b) % 2 === 1) pairs.push([a, b]);
      const always = Object.keys(st).filter(k => pairs.every(([a, b]) => st[k](a, b)));
      if (always.length !== 1) throw new Error(`${always.length} statements always true`); return always[0];
    },
    wrong: [
      { why: 'Thought odd + odd makes an odd number', value: () => 'Both numbers are odd.' },
      { why: 'Thought even + even makes an odd number', value: () => 'Both numbers are even.' },
      { why: 'Forgot that the difference is odd too', value: () => 'Their difference is even.' },
      { why: null, value: () => 'One of the numbers is 1.' },
    ],
    solution: 'An odd sum needs one even number and one odd number. Any product with an even number is even, so the product must be even. (The difference is odd, and neither number has to be 1: 2 + 3 = 5.)',
  },
  {
    id: 'HM103', topic: T.GEO, figure: FIG_GRID_TRI, format: v => String(v),
    stem: 'A square is divided into 16 equal small squares. The shaded triangle joins the bottom-left corner, the middle of the right side and the middle of the top side. What fraction of the large square is shaded?',
    answer: () => F(shoelace(TRI4), 16),
    wrong: [
      { why: 'Made all three corner triangles the same size (16 − 4 − 4 − 4)', value: () => F(4, 16) },
      { why: 'Used 1 for the small corner triangle instead of 2 (16 − 4 − 4 − 1)', value: () => F(7, 16) },
      { why: 'Assumed the triangle is half the square', value: () => F(1, 2) },
      { why: 'Gave the unshaded fraction instead (10 of 16)', value: () => F(10, 16) },
    ],
    solution: 'Take the three white corner triangles away from the 16 small squares: the bottom-right triangle is ½ × 4 × 2 = 4, the top-left is ½ × 2 × 4 = 4, and the top-right is ½ × 2 × 2 = 2. 16 − 10 = 6, so 6/16 = 3/8 is shaded.',
    shortcut: { kind: 'math', note: 'Don’t measure the slanted triangle. Subtract the three right-angled corner triangles instead: 16 − (4 + 4 + 2) = 6 out of 16 = 3/8.', check: () => F(16 - (4 + 4 + 2), 16) },
  },
  {
    id: 'HM105', topic: T.ALG, figure: FIG_BORDERS,
    stem: 'Each figure is a square of small squares with its outside edge shaded. If the pattern continues, how many white (unshaded) squares are in the 10-by-10 figure?',
    answer: () => { let w = 0; for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if (r > 0 && c > 0 && r < 9 && c < 9) w++; return w; },
    wrong: [
      { why: 'Counted the shaded border squares', value: () => 4 * 10 - 4 },
      { why: 'Took off only two sides (100 − 20)', value: () => 100 - 20 },
      { why: 'Took off only one row and one column (9 × 9)', value: () => 81 },
      { why: 'Counted every square', value: () => 100 },
    ],
    solution: 'Removing the border leaves a square 2 smaller each way: 8 by 8 = 64 white squares.',
    shortcut: { kind: 'math', note: 'The white part is always a square 2 smaller on each side: (10 − 2) × (10 − 2) = 64.', check: () => (10 - 2) ** 2 },
  },
  {
    id: 'HM113', topic: T.GEO, figure: FIG_CUT_CUBE,
    stem: 'One corner of a cube is sliced off with a flat cut, leaving a small triangle where the corner was. How many edges does the new solid have?',
    answer: () => { const V = 8 - 1 + 3, Fc = 6 + 1; return V + Fc - 2; },
    wrong: [
      { why: 'Thought cutting a corner removes its 3 edges', value: () => 12 - 3 },
      { why: 'Kept the cube’s 12 edges and added none', value: () => 12 },
      { why: null, value: () => 14 },
      { why: 'Added 6 new edges instead of 3', value: () => 18 },
    ],
    solution: 'The cube’s 12 edges are all still there (three of them are just shorter). The cut adds a triangle, which has 3 new edges. 12 + 3 = 15.',
  },
  {
    id: 'HM115', topic: T.GEO, figure: FIG_NET,
    stem: 'The net is folded to make a cube. Which number ends up on the face opposite the 3?',
    answer: () => { const i = NET.row.indexOf(3); return NET.row[(i + 2) % 4]; },
    wrong: [
      { why: 'Picked the square just above the 3 (it becomes a side next to the 3)', value: () => 1 },
      { why: 'Picked the square at the end of the row', value: () => 2 },
      { why: 'Picked the square right next to the 3', value: () => 4 },
      { why: 'Picked the square just below the 3', value: () => 6 },
    ],
    solution: 'In a row of four squares that wraps around the cube, squares two apart end up opposite: 2 is opposite 4, and 3 is opposite 5. (The squares above and below the row, 1 and 6, are opposite each other.)',
  },
  {
    id: 'HM116', topic: T.GEO, figure: FIG_PLUS,
    stem: 'Five squares, each with 2-inch sides, are joined edge to edge to make the plus sign shown. What is the perimeter of the plus sign, in inches?',
    answer: () => { const cells = new Set(PLUS.map(p => p.join())); let edges = 0; for (const [c, r] of PLUS) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(`${c + dc},${r + dr}`)) edges++; return edges * 2; },
    wrong: [
      { why: 'Counted the outside edges but forgot each is 2 inches', value: () => 12 },
      { why: 'Found the area instead', value: () => 5 * 4 },
      { why: 'Subtracted each shared edge only once', value: () => 5 * 8 - 4 * 2 },
      { why: 'Added the perimeters of all five squares', value: () => 5 * 8 },
    ],
    solution: 'Walk around the outside: the plus sign has 12 outside edges, each 2 inches long, so the perimeter is 24 inches.',
    shortcut: { kind: 'math', note: 'Each of the 4 arms shows 3 outside edges and the center square shows none: 4 × 3 = 12 edges × 2 inches = 24.', check: () => 4 * 3 * 2 },
  },
];
