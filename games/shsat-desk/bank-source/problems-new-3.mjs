// New SHSAT-style problems, part 3: geometry and measurement; statistics and probability.
import { F, TOPICS as T, n, frac, mixed, pct, table, numberLine, boxPlot, grid, svgWrap, text, poly, line, STROKE, FILL, SHADE } from './helpers.mjs';

const sq = u => v => `${n(v)} ${u}`;
const piFmt = v => { const f = F(0).add(v); return `${f.n === 1 ? '' : f.n}π${f.d > 1 ? '/' + f.d : ''}`; };

const FIG_SHADED = grid({ xMax: 28, yMax: 28, step: 4, unitPx: 9, shade: [[0, 12], [0, 24], [24, 0], [16, 0]], label: 'A coordinate grid with lines every 4 units. The shaded region has corners at (0, 12), (0, 24), (24, 0) and (16, 0).' });

const FIG_FACE = svgWrap(300, 200, `
  ${poly([[60, 170], [240, 170], [150, 50]])}
  <line x1="150" y1="50" x2="150" y2="170" stroke="#1d2a35" stroke-width="1.5" stroke-dasharray="6 4"/>
  <path d="M150 158 h12 v12" fill="none" stroke="#1d2a35" stroke-width="1.4"/>
  ${text(150, 192, '6 in.')}${text(92, 105, '5 in.', 'end')}${text(208, 105, '5 in.', 'start')}${text(158, 125, '4 in.', 'start')}`,
  'A triangle with a 6-inch base and two 5-inch sides. A dashed line from the top to the base, at a right angle, is 4 inches.');

const FIG_BOX = svgWrap(370, 190, `<g transform="translate(30 0)">
  ${poly([[40, 70], [230, 70], [230, 160], [40, 160]], FILL)}
  ${poly([[40, 70], [100, 30], [290, 30], [230, 70]], '#dbe9f3')}
  ${poly([[230, 70], [290, 30], [290, 120], [230, 160]], '#c3d8e8')}
  ${text(135, 182, '30 cm')}${text(28, 120, '10 cm', 'end')}${text(275, 160, '20 cm', 'start')}</g>`,
  'A closed rectangular box 30 centimeters long, 20 centimeters wide and 10 centimeters tall.');

const FIG_PRISM = svgWrap(340, 200, `
  ${poly([[40, 160], [40, 70], [120, 160]], '#dbe9f3')}
  ${poly([[40, 70], [220, 30], [300, 120], [120, 160]], FILL)}
  ${poly([[120, 160], [300, 120], [220, 30]], 'none', 'stroke-opacity="0"')}
  ${line([40, 160], [220, 120], 'stroke-dasharray="6 5" stroke-width="1.4"')}${line([220, 120], [220, 30], 'stroke-dasharray="6 5" stroke-width="1.4"')}${line([220, 120], [300, 120], 'stroke-dasharray="6 5" stroke-width="1.4"')}
  <path d="M40 148 h12 v12" fill="none" stroke="#1d2a35" stroke-width="1.4"/>
  ${text(30, 120, '4 ft', 'end')}${text(80, 182, '3 ft')}${text(222, 158, '10 ft', 'start')}`,
  'A triangular prism. Each triangular end is a right triangle with legs of 3 feet and 4 feet. The prism is 10 feet long.');

const FIG_PLATES = svgWrap(360, 200, `
  <circle cx="110" cy="100" r="90" fill="${FILL}" ${STROKE}/>
  <circle cx="280" cy="100" r="54" fill="${FILL}" ${STROKE}/>
  <line x1="20" y1="100" x2="200" y2="100" stroke="#1d2a35" stroke-width="1.5" stroke-dasharray="6 4"/>
  <line x1="226" y1="100" x2="334" y2="100" stroke="#1d2a35" stroke-width="1.5" stroke-dasharray="6 4"/>
  <rect x="82" y="88" width="56" height="22" fill="${FILL}"/><rect x="256" y="88" width="48" height="22" fill="${FILL}"/>
  ${text(110, 105, '20 in.')}${text(280, 105, '12 in.')}`,
  'Two circular tablecloths. The larger one is 20 inches across through its center, and the smaller one is 12 inches across through its center.');

const FIG_LINE_PQR = numberLine(-6, 12, { every: 2, points: [{ x: -4, label: 'P' }, { x: 2, label: 'Q' }, { x: 10, label: 'R' }], label: 'A number line from −6 to 12. Point P is at −4, point Q is at 2 and point R is at 10.' });

const FIG_L_GARDEN = svgWrap(360, 210, `
  ${poly([[40, 40], [280, 40], [280, 80], [180, 80], [180, 160], [40, 160]])}
  ${text(160, 30, '12 cm')}${text(32, 105, '6 cm', 'end')}${text(110, 182, '7 cm')}${text(290, 66, '2 cm', 'start')}`,
  'A scale drawing of a garden shaped like a rectangle with a corner cut out. The top side is 12 centimeters, the left side is 6 centimeters, the bottom side is 7 centimeters, and the short right side is 2 centimeters. All corners are right angles.');

const SCORES = [[70, 4], [80, 6], [90, 8], [100, 2]];
const PETS = [[0, 18], [1, 15], [2, 9], [3, 5], [4, 3]];
const JUDGES = [9.1, 8.4, 8.8, 9.4, 8.6, 9.0, 8.9];
const FIVE = [4, 10, 14, 20, 30];

export const problems = [
  {
    id: 'SH083', topic: T.GEO, type: 'fill',
    stem: 'Two angles are complementary. One angle measures 6° more than twice the other. What is the measure, in degrees, of the larger angle?',
    answer: () => { for (let a = 1; a < 90; a++) if (a + (2 * a + 6) === 90) return 2 * a + 6; },
    wrong: [
      { why: 'Used 180° (that is for supplementary angles)', value: () => 2 * ((180 - 6) / 3) + 6 },
      { why: 'Gave the smaller angle', value: () => (90 - 6) / 3 },
      { why: 'Left out the extra 6°', value: () => 2 * (90 / 3) },
    ],
    solution: 'Call the smaller angle a. Then a + (2a + 6) = 90, so 3a = 84 and a = 28. The larger angle is 2(28) + 6 = 62°.',
  },
  {
    id: 'SH084', topic: T.GEO, figure: FIG_SHADED,
    stem: 'What is the area, in square units, of the shaded region shown?',
    answer: () => { const shoelace = pts => Math.abs(pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2; return shoelace([[0, 12], [0, 24], [24, 0], [16, 0]]); },
    wrong: [
      { why: 'Found the area of the large triangle only', value: () => (24 * 24) / 2 },
      { why: 'Found the area of the small unshaded triangle', value: () => (12 * 16) / 2 },
      { why: 'Forgot to take half for each triangle', value: () => 24 * 24 - 12 * 16 },
    ],
    solution: 'The large triangle has legs 24 and 24: area 288. The unshaded small triangle has legs 16 and 12: area 96. The shaded region is 288 − 96 = 192 square units.',
  },
  {
    id: 'SH085', topic: T.GEO, figure: FIG_FACE,
    stem: 'Nia is making a pyramid out of cardboard. It has a square base with 6-inch sides and four identical triangles for its sides. The figure shows one triangle. What is the total surface area of the pyramid, in square inches, including the base?',
    answer: () => 6 * 6 + 4 * ((6 * 4) / 2),
    wrong: [
      { why: 'Left out the square base', value: () => 4 * ((6 * 4) / 2) },
      { why: 'Used the 5-inch side as the height of each triangle', value: () => 36 + 4 * ((6 * 5) / 2) },
      { why: 'Forgot to take half for each triangle', value: () => 36 + 4 * (6 * 4) },
    ],
    solution: 'Each triangle has base 6 and height 4, so its area is 1/2 × 6 × 4 = 12. Four triangles make 48, and the base is 6 × 6 = 36. The total is 84 square inches.',
  },
  {
    id: 'SH086', topic: T.GEO, figure: FIG_BOX, format: sq('sq cm'),
    stem: 'What is the total surface area of the closed box shown?',
    answer: () => 2 * (30 * 20 + 30 * 10 + 20 * 10),
    wrong: [
      { why: 'Found the volume instead', value: () => 30 * 20 * 10 },
      { why: 'Counted only the three faces you can see', value: () => 30 * 20 + 30 * 10 + 20 * 10 },
      { why: 'Left out the top and bottom', value: () => 2 * (30 * 10 + 20 * 10) },
    ],
    solution: 'A box has 3 pairs of matching faces: 30 × 20 = 600, 30 × 10 = 300 and 20 × 10 = 200. The total is 2 × (600 + 300 + 200) = 2,200 square centimeters.',
  },
  {
    id: 'SH087', topic: T.GEO, type: 'fill', figure: FIG_PRISM,
    stem: 'The figure is a triangular prism. Its sides are rectangles. What is the volume of the prism, in cubic feet?',
    answer: () => ((3 * 4) / 2) * 10,
    wrong: [
      { why: 'Forgot to take half of 3 × 4 for the triangle', value: () => 3 * 4 * 10 },
      { why: 'Added the lengths', value: () => 3 + 4 + 10 },
    ],
    solution: 'The triangle has area 1/2 × 3 × 4 = 6 square feet. The volume is the triangle’s area times the length: 6 × 10 = 60 cubic feet.',
  },
  {
    id: 'SH088', topic: T.GEO, figure: FIG_PLATES, format: piFmt,
    stem: 'Two round tablecloths have the sizes shown. What is the difference between their areas, in square inches?',
    answer: () => F(10 * 10 - 6 * 6),
    wrong: [
      { why: 'Used the distances across (diameters) as the radii', value: () => F(20 * 20 - 12 * 12) },
      { why: 'Subtracted the diameters first and used half of 8 as a radius', value: () => F(4 * 4) },
      { why: 'Found the difference of the distances around (circumferences)', value: () => F(20 - 12) },
    ],
    solution: 'The radii are 10 and 6 inches. The areas are 100π and 36π, so the difference is 64π square inches.',
  },
  {
    id: 'SH089', topic: T.GEO, format: mixed,
    stem: 'The volume of a cube is 343 cubic centimeters. What is the length, in centimeters, of one edge of the cube?',
    answer: () => [...Array(20).keys()].find(e => e ** 3 === 343),
    wrong: [
      { why: 'Divided the volume by 3', value: () => F(343, 3) },
      { why: 'Divided the volume by 6 faces', value: () => F(343, 6) },
      { why: 'Divided the volume by 12 edges', value: () => F(343, 12) },
    ],
    solution: 'The edge e satisfies e × e × e = 343. Since 7 × 7 × 7 = 343, the edge is 7 centimeters.',
    shortcut: { kind: 'test-choices', note: 'Only a whole-number edge can cube to the whole number 343 here: 7 × 7 × 7 = 343.', test: v => Number.isInteger(Number(v)) && Number(v) ** 3 === 343 },
  },
  {
    id: 'SH090', topic: T.GEO, format: v => `${mixed(v)} cm`,
    stem: 'Triangle ABC is similar to triangle DEF. In triangle DEF, DE = DF = 10 cm and EF = 8 cm. In triangle ABC, side BC matches side EF and is 12 cm long. What is the perimeter of triangle ABC?',
    answer: () => F(10 + 10 + 8).mul(F(12, 8)),
    wrong: [
      { why: 'Added 4 cm to every side instead of multiplying', value: () => F(14 + 14 + 12) },
      { why: 'Gave the perimeter of triangle DEF', value: () => F(28) },
      { why: 'Used the scale factor upside down (8/12)', value: () => F(28).mul(F(8, 12)) },
    ],
    solution: 'The scale factor is 12 ÷ 8 = 1.5. Every side of ABC is 1.5 times its match, so the perimeter is 1.5 × (10 + 10 + 8) = 1.5 × 28 = 42 cm.',
    shortcut: { kind: 'math', note: 'Perimeters scale by the same factor as sides, so just multiply 28 by 12/8.', check: () => (28 * 12) / 8 },
  },
  {
    id: 'SH091', topic: T.GEO, figure: FIG_LINE_PQR,
    stem: 'On the number line shown, what is the distance, in units, between the midpoint of segment PQ and the midpoint of segment QR?',
    answer: () => Math.abs((2 + 10) / 2 - (-4 + 2) / 2),
    wrong: [
      { why: 'Subtracted the lengths of PQ and QR (8 − 6)', value: () => (10 - 2) - (2 - -4) },
      { why: 'Treated the midpoint −1 as 1', value: () => 6 - 1 },
      { why: 'Found the distance from P to R', value: () => 10 - -4 },
    ],
    solution: 'The midpoint of PQ is (−4 + 2) ÷ 2 = −1. The midpoint of QR is (2 + 10) ÷ 2 = 6. The distance between them is 6 − (−1) = 7.',
    shortcut: { kind: 'math', note: 'The distance between the two midpoints is always half the distance from P to R: 14 ÷ 2 = 7.', check: () => (10 - -4) / 2 },
  },
  {
    id: 'SH092', topic: T.GEO,
    stem: 'A rectangular floor is 15 feet long and 9 feet wide. It will be covered completely with square tiles that are 0.75 foot on each side. How many tiles are needed?',
    answer: () => (15 / 0.75) * (9 / 0.75),
    wrong: [
      { why: 'Divided the area by 0.75 instead of by the tile’s area', value: () => (15 * 9) / 0.75 },
      { why: 'Divided the perimeter by 0.75', value: () => (2 * (15 + 9)) / 0.75 },
      { why: 'Added the tiles along the length and the width instead of multiplying', value: () => 15 / 0.75 + 9 / 0.75 },
    ],
    solution: '20 tiles fit along the length (15 ÷ 0.75) and 12 along the width (9 ÷ 0.75). That is 20 × 12 = 240 tiles.',
    shortcut: { kind: 'math', note: '0.75 foot is 9 inches. The floor is 180 by 108 inches: 20 × 12 = 240 tiles.', check: () => (180 / 9) * (108 / 9) },
  },
  {
    id: 'SH093', topic: T.GEO, figure: FIG_L_GARDEN, format: v => `${n(v)} m`,
    stem: 'The figure is a scale drawing of a garden. In the drawing, 1 centimeter represents 2.5 meters. What is the perimeter of the actual garden?',
    answer: () => { const sides = [12, 2, 12 - 7, 6 - 2, 7, 6]; return sides.reduce((a, b) => a + b) * 2.5; },
    wrong: [
      { why: 'Added only the four labeled sides', value: () => (12 + 6 + 7 + 2) * 2.5 },
      { why: 'Forgot to use the scale', value: () => 12 + 2 + 5 + 4 + 7 + 6 },
      { why: 'Multiplied by 2.5 twice, as you would for an area', value: () => (12 + 2 + 5 + 4 + 7 + 6) * 6.25 },
    ],
    solution: 'The unlabeled sides are 12 − 7 = 5 cm and 6 − 2 = 4 cm. The drawing’s perimeter is 12 + 2 + 5 + 4 + 7 + 6 = 36 cm, so the garden’s perimeter is 36 × 2.5 = 90 meters.',
    shortcut: { kind: 'math', note: 'A shape with only right-angle corners has the same perimeter as its outer rectangle: 2 × (12 + 6) = 36 cm, then × 2.5 = 90 m.', check: () => 2 * (12 + 6) * 2.5 },
  },
  {
    id: 'SH094', topic: T.STAT, figure: table('QUIZ SCORES', ['Quiz Score', 'Number of Students'], SCORES.map(([s, c]) => [String(s), String(c)])),
    stem: 'The table shows the quiz scores of the students in a class. What is the mean quiz score?',
    answer: () => SCORES.reduce((t, [s, c]) => t + s * c, 0) / SCORES.reduce((t, [, c]) => t + c, 0),
    wrong: [
      { why: 'Averaged the four scores without counting how many students got each one', value: () => (70 + 80 + 90 + 100) / 4 },
      { why: 'Gave the most common score (the mode)', value: () => 90 },
      { why: 'Divided the total by the 4 rows instead of the 20 students', value: () => SCORES.reduce((t, [s, c]) => t + s * c, 0) / 4 },
    ],
    solution: 'Total points: 70 × 4 + 80 × 6 + 90 × 8 + 100 × 2 = 280 + 480 + 720 + 200 = 1,680. There are 20 students, so the mean is 1,680 ÷ 20 = 84.',
  },
  {
    id: 'SH095', topic: T.STAT, type: 'fill', figure: table('PETS IN 50 HOMES', ['Number of Pets', 'Number of Homes'], PETS.map(([p, c]) => [String(p), String(c)])),
    stem: 'The table shows how many pets live in each of 50 homes. What is the median number of pets?',
    answer: () => { const list = PETS.flatMap(([p, c]) => Array(c).fill(p)); return (list[24] + list[25]) / 2; },
    wrong: [
      { why: 'Found the median of the numbers of homes (18, 15, 9, 5, 3)', value: () => 9 },
      { why: 'Picked the middle row of the table', value: () => 2 },
      { why: 'Found the mean instead of the median', value: () => PETS.reduce((t, [p, c]) => t + p * c, 0) / 50 },
    ],
    solution: 'List the 50 values in order. The median is the average of the 25th and 26th values. The first 18 values are 0, and values 19 through 33 are 1, so both the 25th and 26th values are 1. The median is 1.',
  },
  {
    id: 'SH096', topic: T.STAT, format: v => Number(v).toFixed(2),
    stem: `At a diving contest, seven judges score each dive. The highest and lowest scores are thrown out, and the mean of the other scores is the final score. A diver received these scores: ${JUDGES.join(', ')}. What is the diver’s final score?`,
    answer: () => { const s = [...JUDGES].sort((a, b) => a - b).slice(1, -1); return Math.round((s.reduce((a, b) => a + b) / s.length) * 100) / 100; },
    wrong: [
      { why: 'Kept all seven scores', value: () => Math.round((JUDGES.reduce((a, b) => a + b) / 7) * 100) / 100 },
      { why: 'Threw out only the highest score', value: () => Math.round(((JUDGES.reduce((a, b) => a + b) - 9.4) / 6) * 100) / 100 },
      { why: 'Threw out two scores but still divided by 7', value: () => Math.round(((JUDGES.reduce((a, b) => a + b) - 9.4 - 8.4) / 7) * 100) / 100 },
    ],
    solution: 'Throw out 9.4 and 8.4. The other five scores add up to 9.1 + 8.8 + 8.6 + 9.0 + 8.9 = 44.4, and 44.4 ÷ 5 = 8.88.',
  },
  {
    id: 'SH097', topic: T.STAT, figure: boxPlot([{ five: FIVE }], { lo: 0, hi: 32, every: 4, title: 'MINUTES SPENT ON HOMEWORK', label: 'A box plot on a scale from 0 to 32. The left whisker starts at 4, the box runs from 10 to 20 with a line at 14, and the right whisker ends at 30.' }),
    stem: 'A teacher recorded how many minutes each student spent on homework. The box plot shows the data. Which statement is a correct interpretation of the data?',
    answer: () => `About 75% of the students spent ${FIVE[1]} minutes or more.`,
    wrong: [
      { why: 'Used the whole spread (30 − 4) as the interquartile range', value: () => 'The interquartile range is 26 minutes.' },
      { why: 'Read the line in the box as the mean; it is the median', value: () => 'The mean is 14 minutes.' },
      { why: 'Thought the box holds 25% of the data; it holds the middle 50%', value: () => 'About 25% of the students spent between 10 and 20 minutes.' },
    ],
    order: ['The interquartile range is 26 minutes.', 'The mean is 14 minutes.', 'About 25% of the students spent between 10 and 20 minutes.', 'About 75% of the students spent 10 minutes or more.'],
    solution: 'The left edge of the box is the first quartile, 10. About 25% of the data is below it, so about 75% is 10 or more. The IQR is 20 − 10 = 10, and the line in the box is the median, not the mean.',
  },
  {
    id: 'SH098', topic: T.STAT,
    stem: 'In a random survey of 300 students at a school, 84 said art is their favorite class. If 2,500 students attend the school, which number is the best estimate of the students whose favorite class is art?',
    answer: () => (84 / 300) * 2500,
    wrong: [
      { why: 'Found 84% of 2,500, treating 84 students as 84%', value: () => 0.84 * 2500 },
      { why: 'Estimated the students who did not choose art', value: () => ((300 - 84) / 300) * 2500 },
      { why: null, value: () => 84 * 10 },
    ],
    solution: '84 out of 300 is 28%. 28% of 2,500 is 700.',
    shortcut: { kind: 'math', note: 'Divide by 3 first: 84 of 300 is 28 of 100, which is 28%; 28% of 2,500 = 28 × 25 = 700.', check: () => 28 * 25 },
  },
  {
    id: 'SH099', topic: T.STAT, format: frac,
    stem: 'A bag holds 30 marbles. The probability of drawing a red marble at random is 2/5. After 6 red marbles are taken out of the bag, what is the probability of drawing a red marble at random?',
    answer: () => F(30 * 2 / 5 - 6, 30 - 6),
    wrong: [
      { why: 'Took out 6 red marbles but kept 30 as the total', value: () => F(12 - 6, 30) },
      { why: 'Subtracted 6 from the total but not from the red marbles', value: () => F(12, 30 - 6) },
      { why: 'Assumed the probability stays the same', value: () => F(2, 5) },
    ],
    solution: 'There are 2/5 × 30 = 12 red marbles. After 6 are removed, 6 red marbles are left out of 24 marbles, so the probability is 6/24 = 1/4.',
  },
  {
    id: 'SH100', topic: T.STAT, format: frac,
    stem: 'Jar 1 holds 15 balls, and the probability of drawing a yellow ball from it is 1/5. Jar 2 holds 12 balls, and the probability of drawing a yellow ball from it is 1/2. All the balls are poured into one empty jar. What is the probability of drawing a yellow ball from that jar?',
    answer: () => F(15 / 5 + 12 / 2, 15 + 12),
    wrong: [
      { why: 'Added the two probabilities', value: () => F(1, 5).add(F(1, 2)) },
      { why: 'Averaged the two probabilities without counting the balls', value: () => F(1, 5).add(F(1, 2)).div(2) },
      { why: 'Added the tops and bottoms of the fractions (1 + 1)/(5 + 2)', value: () => F(2, 7) },
    ],
    solution: 'Jar 1 has 1/5 × 15 = 3 yellow balls. Jar 2 has 1/2 × 12 = 6. Together: 9 yellow out of 27 balls, which is 1/3.',
  },
  {
    id: 'SH101', topic: T.STAT, format: frac,
    stem: 'A drawer holds 2 red, 3 white and 5 black socks. Tom picks a sock at random. Without putting it back, he picks a second sock at random. What is the probability that the first sock is black and the second sock is red?',
    answer: () => { let good = 0, all = 0; const s = [...'RRWWWBBBBB']; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (i !== j) { all++; if (s[i] === 'B' && s[j] === 'R') good++; } return F(good, all); },
    wrong: [
      { why: 'Put the first sock back (5/10 × 2/10)', value: () => F(5, 10).mul(F(2, 10)) },
      { why: 'Added the two probabilities instead of multiplying', value: () => F(5, 10).add(F(2, 9)) },
      { why: 'Found only the chance that the second sock is red', value: () => F(2, 9) },
    ],
    solution: 'The first sock is black with probability 5/10 = 1/2. Then 9 socks are left, and 2 are red, so the chance of red next is 2/9. Multiply: 1/2 × 2/9 = 1/9.',
  },
];
