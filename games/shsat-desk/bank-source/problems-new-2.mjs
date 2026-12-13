// New SHSAT-style problems, part 2: expressions, equations and inequalities; ratios and rates; first geometry.
import { F, TOPICS as T, n, frac, money, table, svgWrap, text, poly, line, STROKE, SHADE } from './helpers.mjs';

// Writes a·x + b neatly: "5.5x + 2", "23x − 3", "k + 9".
const lin = (a, b, v = 'x') => `${a === 1 ? '' : n(a)}${v}${b === 0 ? '' : b > 0 ? ` + ${n(b)}` : ` − ${n(-b)}`}`;
const coeffs = f => { const b = f(0); return [f(1) - b, b]; }; // reads a and b from any linear expression

const FIG_PARALLELOGRAM = svgWrap(360, 190, `
  ${poly([[40, 160], [100, 30], [330, 30], [270, 160]])}
  <line x1="230" y1="30" x2="230" y2="160" stroke="#1d2a35" stroke-width="1.6" stroke-dasharray="6 4"/>
  <path d="M230 148 h12 v12" fill="none" stroke="#1d2a35" stroke-width="1.5"/>
  ${text(215, 24, '24 cm')}${text(48, 95, '15 cm', 'end')}${text(240, 100, '12 cm', 'start')}`,
  'A parallelogram. The top side is 24 centimeters, a slanted side is 15 centimeters, and the height, drawn as a dashed line at a right angle to the base, is 12 centimeters.');

const FIG_QUARTER = svgWrap(300, 280, `<g transform="translate(0 22)">
  <circle cx="150" cy="110" r="100" fill="none" ${STROKE}/>
  <path d="M50 110 A100 100 0 0 1 150 10 L150 110 Z" fill="${SHADE}" ${STROKE}/>
  <rect x="50" y="10" width="100" height="100" fill="none" ${STROKE}/>
  <path d="M138 110 v-12 h12" fill="none" stroke="#1d2a35" stroke-width="1.5"/><circle cx="150" cy="110" r="3" fill="#1d2a35"/>
  ${text(42, 10, 'J', 'end')}${text(158, 8, 'K', 'start')}${text(42, 120, 'M', 'end')}${text(158, 128, 'L', 'start')}</g>`,
  'Square JKLM. Its corner L is the center of a circle, and corners K and M are on the circle. The quarter of the circle inside the square is shaded.');

export const problems = [
  {
    id: 'SH064', topic: T.ALG, type: 'fill',
    stem: 'The expression (2/5)(3x + 10) − x is simplified. What is the coefficient of x, written as a decimal?',
    answer: () => F(2, 5).mul(3).sub(1),
    wrong: [
      { why: 'Multiplied only the 10 by 2/5, so the x term stayed 3x', value: () => 3 - 1 },
      { why: 'Added x instead of subtracting it', value: () => F(6, 5).add(1) },
    ],
    solution: '2/5 × 3x = 6/5 x = 1.2x. Then 1.2x − x = 0.2x, so the coefficient is 0.2.',
  },
  {
    id: 'SH065', topic: T.ALG,
    stem: 'If 4/(3x) = 2y/9, where x ≠ 0 and y ≠ 0, what is the product of x and y?',
    answer: () => { for (let x = 1; x <= 50; x++) { const y = F(36).div(F(6 * x)); if (F(4).div(3 * x).eq(y.mul(2).div(9))) return F(x).mul(y); } },
    wrong: [
      { why: 'Cross-multiplied to get 36 and stopped there', value: () => 36 },
      { why: 'Divided 36 by 3 but forgot the 2 (36 = 3x · 2y)', value: () => 36 / 3 },
      { why: 'Divided 36 by 2 but forgot the 3', value: () => 36 / 2 },
    ],
    solution: 'Cross-multiply: 4 × 9 = 3x × 2y, so 36 = 6xy. Divide by 6: xy = 6.',
    shortcut: { kind: 'math', note: 'You never need x or y alone: cross-multiplying gives 6xy = 36, so xy = 6.', check: () => 36 / 6 },
  },
  {
    id: 'SH066', topic: T.ALG,
    stem: 'Simplify: 9x − (4 + 3.5x) + 6',
    answer: () => lin(...coeffs(x => 9 * x - (4 + 3.5 * x) + 6)),
    wrong: [
      { why: 'Did not subtract the 4 (only the 3.5x was subtracted)', value: () => lin(...coeffs(x => 9 * x + 4 - 3.5 * x + 6)) },
      { why: 'Did not subtract the 3.5x (only the 4 was subtracted)', value: () => lin(...coeffs(x => 9 * x - 4 + 3.5 * x + 6)) },
      { why: null, value: () => lin(...coeffs(x => 9 * x + 4 + 3.5 * x + 6)) },
    ],
    order: ['5.5x + 2', '5.5x + 10', '12.5x + 2', '12.5x + 10'],
    solution: 'The minus sign applies to both terms in the parentheses: 9x − 4 − 3.5x + 6 = 5.5x + 2.',
  },
  {
    id: 'SH067', topic: T.ALG,
    stem: 'If y = 3x, what is the value of 2y + 3(2y − 1) − x in terms of x?',
    answer: () => lin(...coeffs(x => { const y = 3 * x; return 2 * y + 3 * (2 * y - 1) - x; })),
    wrong: [
      { why: 'Multiplied only the 2y by 3, not the −1', value: () => lin(...coeffs(x => { const y = 3 * x; return 2 * y + 3 * 2 * y - 1 - x; })) },
      { why: 'Forgot to subtract the x', value: () => lin(...coeffs(x => { const y = 3 * x; return 2 * y + 3 * (2 * y - 1); })) },
      { why: 'Added the x instead of subtracting it', value: () => lin(...coeffs(x => { const y = 3 * x; return 2 * y + 3 * (2 * y - 1) + x; })) },
    ],
    order: ['23x − 3', '23x − 1', '24x − 3', '25x − 3'],
    solution: '2y + 6y − 3 − x = 8y − x − 3. With y = 3x: 24x − x − 3 = 23x − 3.',
  },
  {
    id: 'SH068', topic: T.ALG,
    stem: 'Which inequality is equivalent to 5x − 12 < 3x − 2(4 − 2x)?',
    answer: () => {
      const d = x => (5 * x - 12) - (3 * x - 2 * (4 - 2 * x)); // negative where the inequality is true
      const root = -d(0) / (d(1) - d(0));
      return `x ${d(root + 1) < 0 ? '>' : '<'} ${n(root)}`;
    },
    wrong: [
      { why: 'Divided by −2 without flipping the inequality sign', value: () => 'x < −2' },
      { why: 'Multiplied −2 by −2x and got −4x instead of +4x', value: () => 'x < 2/3' },
      { why: null, value: () => 'x > 2' },
    ],
    order: ['x < −2', 'x < 2/3', 'x > −2', 'x > 2'],
    solution: 'The right side is 3x − 8 + 4x = 7x − 8. So 5x − 12 < 7x − 8. Subtract 5x and add 8: −4 < 2x, so x > −2.',
  },
  {
    id: 'SH069', topic: T.ALG,
    stem: 'Which graph on a number line shows the solution to x + 5 ≥ 2?',
    answer: () => { const b = 2 - 5; return `A closed (filled-in) dot at ${n(b)}, shaded to the right`; },
    wrong: [
      { why: 'Used an open dot, but ≥ includes −3 itself', value: () => 'An open dot at −3, shaded to the right' },
      { why: 'Shaded the wrong way: x ≥ −3 means −3 and everything greater', value: () => 'A closed (filled-in) dot at −3, shaded to the left' },
      { why: 'Added 5 to 2 instead of subtracting', value: () => 'A closed (filled-in) dot at 7, shaded to the right' },
    ],
    order: ['A closed (filled-in) dot at −3, shaded to the left', 'A closed (filled-in) dot at −3, shaded to the right', 'An open dot at −3, shaded to the right', 'A closed (filled-in) dot at 7, shaded to the right'],
    solution: 'Subtract 5 from both sides: x ≥ −3. "Or equal to" means a closed dot at −3, and "greater" means shading to the right.',
  },
  {
    id: 'SH070', topic: T.ALG,
    stem: 'Which values of x make −10 ≤ 2 − 3x ≤ 8 true?',
    answer: () => { const xs = []; for (let x = -10; x <= 10; x += 0.5) if (-10 <= 2 - 3 * x && 2 - 3 * x <= 8) xs.push(x); return `${n(xs[0])} ≤ x ≤ ${n(xs.at(-1))}`; },
    wrong: [
      { why: 'Used open dots: ≤ includes the endpoints', value: () => '−2 < x < 4' },
      { why: 'Divided by 3 instead of −3, which dropped the signs', value: () => '−4 ≤ x ≤ 2' },
      { why: 'Flipped the signs and then took the outside of the two numbers', value: () => 'x ≤ −2 or x ≥ 4' },
    ],
    order: ['−2 < x < 4', '−2 ≤ x ≤ 4', '−4 ≤ x ≤ 2', 'x ≤ −2 or x ≥ 4'],
    solution: 'Subtract 2 from every part: −12 ≤ −3x ≤ 6. Divide every part by −3 and flip the signs: 4 ≥ x ≥ −2, which is −2 ≤ x ≤ 4.',
  },
  {
    id: 'SH071', topic: T.ALG,
    stem: 'In the equation p + 2r = r(p − 1) + 7, if r = 3, what is the value of p?',
    answer: () => [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].find(p => p + 2 * 3 === 3 * (p - 1) + 7),
    wrong: [
      { why: 'Multiplied only the p by 3: wrote 3(p − 1) as 3p − 1', value: () => [-5, -4, -3, -2, -1, 0, 1, 2, 3].find(p => p + 6 === 3 * p - 1 + 7) },
      { why: 'Lost a sign when moving terms (2 = −2p)', value: () => -1 },
      { why: null, value: () => 2 },
    ],
    solution: 'With r = 3: p + 6 = 3(p − 1) + 7 = 3p + 4. Subtract p and 4: 2 = 2p, so p = 1.',
    shortcut: { kind: 'test-choices', note: 'Test the choices in p + 6 = 3(p − 1) + 7. Only p = 1 works: 7 = 7.', test: p => p + 6 === 3 * (p - 1) + 7 },
  },
  {
    id: 'SH072', topic: T.SENSE,
    stem: 'A list of consecutive even integers begins with 18 and ends with 76. How many integers are in the list?',
    answer: () => { let c = 0; for (let k = 18; k <= 76; k += 2) c++; return c; },
    wrong: [
      { why: 'Found (76 − 18) ÷ 2 but forgot to count the first number', value: () => (76 - 18) / 2 },
      { why: 'Subtracted 76 − 18 and stopped', value: () => 76 - 18 },
      { why: 'Counted every integer from 18 to 76, not just the even ones', value: () => 76 - 18 + 1 },
    ],
    solution: 'From 18 to 76 is 58, which is 29 steps of 2. Counting the starting number too gives 29 + 1 = 30 numbers.',
    shortcut: { kind: 'math', note: 'Halve everything: 18 to 76 by 2s is like 9 to 38 by 1s, which is 38 − 9 + 1 = 30 numbers.', check: () => 38 - 9 + 1 },
  },
  {
    id: 'SH073', topic: T.ALG,
    stem: 'Let k be a multiple of 3. In terms of k, what is the sum of the next two multiples of 3 after k?',
    answer: () => lin(...coeffs(k => (k + 3) + (k + 6)), 'k').replace(/^2k/, '2k'),
    wrong: [
      { why: 'Used the next two whole numbers, k + 1 and k + 2', value: () => '2k + 3' },
      { why: 'Added 3 to k and doubled it, using k + 3 twice', value: () => '2k + 6' },
      { why: 'Added 3 and 6 but used k only once', value: () => 'k + 9' },
    ],
    order: ['k + 9', '2k + 3', '2k + 6', '2k + 9'],
    solution: 'The next two multiples of 3 are k + 3 and k + 6. Their sum is 2k + 9.',
  },
  {
    id: 'SH074', topic: T.RATIO,
    figure: table('YELLOW AND BLUE PAINT', ['Cups of Yellow Paint', 'Cups of Blue Paint'], [['2', '5'], ['6', '15'], ['9', 'y']]),
    stem: 'The table shows the cups of yellow paint and blue paint used to make a green paint mixture. Based on the relationship in the table, what is the value of y?',
    answer: () => F(9).mul(F(5, 2)),
    wrong: [
      { why: 'Added 3 to the yellow amount, as in 2 + 3 = 5', value: () => 9 + 3 },
      { why: 'Added 3 to 15, since 9 is 3 more than 6', value: () => 15 + 3 },
      { why: 'Multiplied 9 by 3, the jump from 2 to 6', value: () => 9 * 3 },
    ],
    solution: 'Blue is always 5/2 = 2.5 times yellow (5 ÷ 2 and 15 ÷ 6). So y = 9 × 2.5 = 22.5.',
  },
  {
    id: 'SH075', topic: T.RATIO,
    stem: 'Pump A drains water at 40 gallons per minute. Pump B drains water 25% faster than Pump A. If each pump drains its own 1,000-gallon pool, how many minutes sooner will Pump B finish than Pump A?',
    answer: () => 1000 / 40 - 1000 / (40 * 1.25),
    wrong: [
      { why: 'Took 25% of Pump A’s time', value: () => (1000 / 40) * 0.25 },
      { why: 'Gave Pump B’s time instead of the difference', value: () => 1000 / 50 },
      { why: 'Gave Pump A’s time instead of the difference', value: () => 1000 / 40 },
    ],
    solution: 'Pump A takes 1,000 ÷ 40 = 25 minutes. Pump B drains 40 × 1.25 = 50 gallons per minute, so it takes 1,000 ÷ 50 = 20 minutes. It finishes 25 − 20 = 5 minutes sooner.',
  },
  {
    id: 'SH076', topic: T.RATIO, format: money,
    stem: 'Lucia bought 3 bags of apples with 6 apples in each bag. The total cost was $9.36. At that rate, how much would 25 apples cost?',
    answer: () => (9.36 / 18) * 25,
    wrong: [
      { why: 'Used the cost of a bag as the cost of one apple', value: () => (9.36 / 3) * 25 },
      { why: 'Divided by 6 apples instead of all 18', value: () => (9.36 / 6) * 25 },
      { why: 'Bought only 4 full bags (24 apples)', value: () => (9.36 / 3) * 4 },
    ],
    solution: '3 bags hold 18 apples, so one apple costs $9.36 ÷ 18 = $0.52. Then 25 × $0.52 = $13.',
  },
  {
    id: 'SH077', topic: T.RATIO, format: frac,
    stem: 'A school band has 48 students and 3 teachers. There are also some student helpers. The ratio of helpers to students is 1 : 12. What is the ratio of teachers to helpers?',
    answer: () => F(3).div(F(48, 12)),
    wrong: [
      { why: 'Compared helpers to teachers, the reverse order', value: () => F(48, 12).div(3) },
      { why: 'Gave the helpers-to-students ratio from the question', value: () => F(1, 12) },
      { why: 'Compared teachers to students', value: () => F(3, 48) },
    ],
    solution: 'Helpers = 48 ÷ 12 = 4. Teachers to helpers = 3 : 4, or 3/4.',
  },
  {
    id: 'SH078', topic: T.RATIO, format: v => n(Math.round(v * 100) / 100),
    stem: 'A cyclist rides at 30 miles per hour. What is this speed in feet per second? (1 mile = 5,280 feet. Round to the nearest hundredth if needed.)',
    answer: () => (30 * 5280) / 3600,
    wrong: [
      { why: 'Divided by 60 instead of 3,600 (that gives feet per minute)', value: () => (30 * 5280) / 60 },
      { why: 'Used 1,760 yards in a mile instead of 5,280 feet', value: () => (30 * 1760) / 3600 },
      { why: null, value: () => 88 },
    ],
    solution: '30 miles per hour = 30 × 5,280 = 158,400 feet per hour. An hour has 3,600 seconds, so 158,400 ÷ 3,600 = 44 feet per second.',
    shortcut: { kind: 'math', note: '60 mph is exactly 88 feet per second (5,280 ÷ 60), so 30 mph is half of that: 44.', check: () => 88 / 2 },
  },
  {
    id: 'SH079', topic: T.RATIO, format: v => `${n(v)} sq m`,
    stem: 'On a scale drawing, 1 centimeter represents 2.5 meters. A garden is drawn as a rectangle 6 centimeters long and 4 centimeters wide. What is the area of the actual garden?',
    answer: () => (6 * 2.5) * (4 * 2.5),
    wrong: [
      { why: 'Found the drawing area and multiplied by 2.5 only once', value: () => 6 * 4 * 2.5 },
      { why: 'Found the perimeter of the actual garden', value: () => 2 * (6 * 2.5 + 4 * 2.5) },
      { why: 'Found the area of the drawing and forgot the scale', value: () => 6 * 4 },
    ],
    solution: 'The actual garden is 6 × 2.5 = 15 meters by 4 × 2.5 = 10 meters, so its area is 15 × 10 = 150 square meters.',
  },
  {
    id: 'SH080', topic: T.RATIO, type: 'fill',
    stem: 'A car uses 3 gallons of gas to travel 87 miles. At that rate, how many gallons will it use to travel 145 miles?',
    answer: () => F(3, 87).mul(145),
    wrong: [
      { why: 'Gave the miles per gallon instead', value: () => 87 / 3 },
      { why: 'Multiplied 145 by 3', value: () => 145 * 3 },
    ],
    solution: 'The car goes 87 ÷ 3 = 29 miles per gallon. For 145 miles it needs 145 ÷ 29 = 5 gallons.',
  },
  {
    id: 'SH081', topic: T.GEO, figure: FIG_PARALLELOGRAM, format: v => `${n(v)} sq cm`,
    stem: 'What is the area of the parallelogram shown?',
    answer: () => 24 * 12,
    wrong: [
      { why: 'Multiplied the base by the slanted side instead of the height', value: () => 24 * 15 },
      { why: 'Took half of base × height, which is the rule for a triangle', value: () => (24 * 12) / 2 },
      { why: 'Found the perimeter', value: () => 2 * (24 + 15) },
    ],
    solution: 'The area of a parallelogram is base × height, where the height meets the base at a right angle: 24 × 12 = 288 square centimeters.',
  },
  {
    id: 'SH082', topic: T.GEO, figure: FIG_QUARTER, format: v => `${v.n === 1 ? '' : v.n}π${v.d > 1 ? '/' + v.d : ''}`,
    stem: 'In the figure, JKLM is a square. Point L is the center of the circle, and points K and M are on the circle. If the area of the square is 9 square inches, what is the area, in square inches, of the shaded quarter of the circle?',
    answer: () => F(3 * 3, 4), // the radius equals the side of the square, √9 = 3
    wrong: [
      { why: 'Found the area of the whole circle', value: () => F(9) },
      { why: 'Used the side of the square as the diameter instead of the radius', value: () => F(3, 2).mul(F(3, 2)).div(4) },
      { why: 'Used the square’s area, 9, as the radius', value: () => F(81, 4) },
    ],
    solution: 'The square’s side is √9 = 3, and that side is the circle’s radius. The circle’s area is π × 3² = 9π, and a quarter of it is 9π/4.',
  },
];
