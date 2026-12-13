// New SHSAT-style problems, part 1: numbers and operations, percents, rates.
// answer(): works out the right answer independently. wrong[].value(): makes the named mistake.
import { F, TOPICS as T, n, frac, mixed, money, pct } from './helpers.mjs';

const rep = (digits) => [...digits].map(d => d + '̅').join(''); // digits with a bar over them (repeating)
function repeatingDecimal(num, den) { // exact decimal text of num/den with the repeating part barred
  const neg = num * den < 0; num = Math.abs(num); den = Math.abs(den);
  let out = String(Math.floor(num / den)) + '.', r = num % den; const seen = new Map(), digits = [];
  while (r && !seen.has(r)) { seen.set(r, digits.length); r *= 10; digits.push(Math.floor(r / den)); r %= den; }
  const start = r ? seen.get(r) : digits.length;
  out += digits.slice(0, start).join('') + rep(digits.slice(start).join(''));
  return (neg ? '−' : '') + out;
}

export const problems = [
  {
    id: 'SH045', topic: T.NUM, type: 'fill',
    stem: 'Simplify: −4.6 + 1.9 − (−2.2)',
    answer: () => F(-46, 10).add(F(19, 10)).sub(F(-22, 10)),
    wrong: [
      { why: 'Treated − (−2.2) as − 2.2 instead of + 2.2', value: () => F(-46, 10).add(F(19, 10)).sub(F(22, 10)) },
      { why: 'Subtracted 1.9 instead of adding it', value: () => F(-46, 10).sub(F(19, 10)).add(F(22, 10)) },
      { why: 'Dropped the negative sign on 4.6', value: () => F(46, 10).add(F(19, 10)).add(F(22, 10)) },
    ],
    solution: 'Subtracting a negative is the same as adding: −4.6 + 1.9 + 2.2. First −4.6 + 1.9 = −2.7, then −2.7 + 2.2 = −0.5.',
  },
  {
    id: 'SH046', topic: T.NUM,
    stem: 'Evaluate: |(−6) − 9 + (−14) − (−20)| − |−15|',
    answer: () => Math.abs(-6 - 9 + -14 - -20) - Math.abs(-15),
    wrong: [
      { why: 'Treated − |−15| as + 15', value: () => Math.abs(-6 - 9 + -14 - -20) + 15 },
      { why: 'Ignored the first absolute value bars, so −9 stayed negative', value: () => (-6 - 9 + -14 - -20) - 15 },
      { why: 'Treated − (−20) as − 20', value: () => Math.abs(-6 - 9 + -14 - 20) - 15 },
    ],
    solution: 'Inside the first bars: −6 − 9 − 14 + 20 = −9, and |−9| = 9. Then 9 − |−15| = 9 − 15 = −6.',
  },
  {
    id: 'SH047', topic: T.NUM, format: mixed,
    stem: '5 1/4 ÷ 1 3/4 =',
    answer: () => F(21, 4).div(F(7, 4)),
    wrong: [
      { why: 'Divided the whole numbers and the fractions separately (5 ÷ 1 and 1/4 ÷ 3/4)', value: () => F(5).add(F(1, 4).div(F(3, 4))) },
      { why: 'Multiplied instead of dividing', value: () => F(21, 4).mul(F(7, 4)) },
      { why: 'Flipped the first number instead of the second', value: () => F(4, 21).mul(F(7, 4)) },
    ],
    solution: 'Write both as fractions: 21/4 ÷ 7/4 = 21/4 × 4/7 = 21/7 = 3.',
    shortcut: { kind: 'math', note: 'Both numbers are in fourths, so just divide the numerators: 21 fourths ÷ 7 fourths = 21 ÷ 7 = 3.', check: () => 21 / 7 },
  },
  {
    id: 'SH048', topic: T.NUM, format: frac,
    stem: 'Which number is the greatest? −1/6, −6, −2/3, −1',
    answer: () => [F(-1, 6), F(-6), F(-2, 3), F(-1)].reduce((a, b) => (a.cmp(b) > 0 ? a : b)),
    wrong: [
      { why: 'Ignored the negative signs and picked the number with the biggest size', value: () => F(-6) },
      { why: 'Thought −2/3 is greater than −1/6 because 2/3 is greater than 1/6', value: () => F(-2, 3) },
      { why: null, value: () => F(-1) },
    ],
    solution: 'For negative numbers, the one closest to 0 is the greatest. −1/6 is closest to 0, so it is the greatest.',
  },
  {
    id: 'SH049', topic: T.NUM,
    stem: 'What decimal is equivalent to −5/11?',
    answer: () => repeatingDecimal(-5, 11),
    wrong: [
      { why: 'Stopped after two decimal places, but the digits keep repeating', value: () => '−0.45' },
      { why: 'Divided 11 by 5 instead of 5 by 11', value: () => '−2.2' },
      { why: null, value: () => '−0.' + rep('54') },
    ],
    order: ['−0.45', '−0.' + rep('45'), '−0.' + rep('54'), '−2.2'],
    solution: '5 ÷ 11 = 0.454545…, with 45 repeating forever, so −5/11 = −0.45 with a bar over the 45.',
  },
  {
    id: 'SH050', topic: T.NUM,
    stem: '3(0.02) − 3(0.2) =',
    answer: () => F(3).mul(F(2, 100)).sub(F(3).mul(F(2, 10))),
    wrong: [
      { why: 'Subtracted in the wrong order (0.6 − 0.06)', value: () => F(6, 10).sub(F(6, 100)) },
      { why: 'Multiplied only the first number by 3', value: () => F(6, 100).sub(F(2, 10)) },
      { why: 'Treated 0.02 and 0.2 as the same number', value: () => 0 },
    ],
    solution: '3(0.02) = 0.06 and 3(0.2) = 0.6. Then 0.06 − 0.6 = −0.54.',
    shortcut: { kind: 'math', note: 'Factor out the 3: 3(0.02 − 0.2) = 3(−0.18) = −0.54.', check: () => 3 * (0.02 - 0.2) },
  },
  {
    id: 'SH051', topic: T.NUM, format: frac,
    stem: 'The reciprocal of 2/5 is added to the reciprocal of 4. What is the reciprocal of this sum?',
    answer: () => F(1).div(F(5, 2).add(F(1, 4))),
    wrong: [
      { why: 'Gave the sum, not its reciprocal', value: () => F(5, 2).add(F(1, 4)) },
      { why: 'Added 2/5 + 4 first, then took the reciprocal', value: () => F(1).div(F(2, 5).add(4)) },
      { why: 'Added the fractions by adding tops and bottoms (5/2 + 1/4 = 6/6)', value: () => F(1) },
    ],
    solution: 'The reciprocals are 5/2 and 1/4. Their sum is 10/4 + 1/4 = 11/4. The reciprocal of 11/4 is 4/11.',
  },
  {
    id: 'SH052', topic: T.NUM, format: mixed,
    stem: 'Jamal biked 4 1/2 miles from home to the park and then 1 2/3 miles farther to the lake. Riding home by the same route, he stopped to rest after 2 3/4 miles. How many more miles does he have to ride to get home?',
    answer: () => F(9, 2).add(F(5, 3)).sub(F(11, 4)),
    wrong: [
      { why: 'Left out the 1 2/3 miles from the park to the lake', value: () => F(9, 2).sub(F(11, 4)) },
      { why: 'Added all three distances', value: () => F(9, 2).add(F(5, 3)).add(F(11, 4)) },
      { why: 'Subtracted the whole numbers and then the smaller fraction from the larger (6 − 2 and 3/4 − 1/6)', value: () => F(4).add(F(3, 4).sub(F(1, 6))) },
    ],
    solution: 'The trip out is 4 1/2 + 1 2/3 = 6 1/6 miles. He has ridden 2 3/4 of them back, so 6 1/6 − 2 3/4 = 74/12 − 33/12 = 41/12 = 3 5/12 miles are left.',
  },
  {
    id: 'SH053', topic: T.PCT,
    stem: 'Ms. Ruiz has 660 stamps, which is 20% more than Mr. Lee has. How many more stamps does Ms. Ruiz have than Mr. Lee?',
    answer: () => 660 - 660 / 1.2,
    wrong: [
      { why: 'Took 20% of 660 instead of 20% of Mr. Lee’s amount', value: () => 660 * 0.2 },
      { why: 'Gave Mr. Lee’s number of stamps', value: () => 660 / 1.2 },
      { why: null, value: () => 120 },
    ],
    solution: 'Ms. Ruiz has 120% of Mr. Lee’s amount, so Mr. Lee has 660 ÷ 1.2 = 550 stamps. The difference is 660 − 550 = 110.',
    shortcut: { kind: 'math', note: '120% = 6/5, so Mr. Lee has 5/6 of 660 and the difference is 1/6 of 660 = 110.', check: () => 660 / 6 },
  },
  {
    id: 'SH054', topic: T.PCT, format: money,
    stem: 'In one state, the sales tax rate went up from 6.5% to 8%. How much more sales tax is charged on a $300 item?',
    answer: () => 300 * 0.08 - 300 * 0.065,
    wrong: [
      { why: 'Gave the new tax instead of the increase', value: () => 300 * 0.08 },
      { why: 'Used 15% for the change, since 8 − 6.5 was read as 15', value: () => 300 * 0.15 },
      { why: 'Gave the old tax', value: () => 300 * 0.065 },
    ],
    solution: 'The rate went up by 8% − 6.5% = 1.5%. 1.5% of $300 is 0.015 × 300 = $4.50.',
    shortcut: { kind: 'math', note: '1% of $300 is $3, so 1.5% is $3 + $1.50 = $4.50.', check: () => 3 * 1.5 },
  },
  {
    id: 'SH055', topic: T.PCT, format: pct,
    stem: 'The price of a smoothie went up from $1.60 to $2.00. By what percent did the price increase?',
    answer: () => ((2 - 1.6) / 1.6) * 100,
    wrong: [
      { why: 'Divided the increase by the new price instead of the original price', value: () => ((2 - 1.6) / 2) * 100 },
      { why: 'Wrote the 40-cent increase as 40%', value: () => 40 },
      { why: 'Gave the new price as a percent of the old price', value: () => (2 / 1.6) * 100 },
    ],
    solution: 'The increase is $0.40. Compared with the original $1.60: 0.40 ÷ 1.60 = 0.25 = 25%.',
  },
  {
    id: 'SH056', topic: T.PCT, format: money,
    stem: 'A bike that costs $480 is on sale for 15% off. What is the sale price?',
    answer: () => 480 * 0.85,
    wrong: [
      { why: 'Gave the amount saved instead of the sale price', value: () => 480 * 0.15 },
      { why: 'Took $15 off instead of 15%', value: () => 480 - 15 },
      { why: 'Added 15% instead of taking it off', value: () => 480 * 1.15 },
    ],
    solution: '15% of $480 is 0.15 × 480 = $72. The sale price is $480 − $72 = $408.',
    shortcut: { kind: 'math', note: '10% is $48 and 5% is $24, so 15% is $72; $480 − $72 = $408.', check: () => 480 - 48 - 24 },
  },
  {
    id: 'SH057', topic: T.PCT, format: money,
    stem: 'Ana puts $1,200 in a savings account that earns 4% simple interest each year. If she does not add or take out money, how much will be in the account after 3 years?',
    answer: () => 1200 + 1200 * 0.04 * 3,
    wrong: [
      { why: 'Gave only the interest', value: () => 1200 * 0.04 * 3 },
      { why: 'Added only one year of interest', value: () => 1200 + 1200 * 0.04 },
      { why: 'Earned interest on the interest (that is compound, not simple, interest)', value: () => Math.round(1200 * 1.04 ** 3 * 100) / 100 },
    ],
    solution: 'Simple interest is 4% of $1,200 = $48 each year, so $144 over 3 years. The account will hold $1,200 + $144 = $1,344.',
  },
  {
    id: 'SH058', topic: T.PCT,
    stem: 'A club had 80 members. The number of members grew by 25% in the first year. In the second year, it grew by 20% of the number at the end of the first year. How many members were there at the end of the second year?',
    answer: () => 80 * 1.25 * 1.2,
    wrong: [
      { why: 'Added the percents and grew 80 by 45% once', value: () => 80 * 1.45 },
      { why: 'Stopped after the first year', value: () => 80 * 1.25 },
      { why: 'Gave only the number of new members', value: () => 80 * 1.25 * 1.2 - 80 },
    ],
    solution: 'After year 1: 80 × 1.25 = 100. After year 2: 100 × 1.2 = 120.',
  },
  {
    id: 'SH059', topic: T.PCT, type: 'fill',
    stem: 'In a survey, 35% of the students chose soccer as their favorite sport. If 91 students did not choose soccer, how many students were surveyed?',
    answer: () => 91 / 0.65,
    wrong: [
      { why: 'Treated the 91 students as the 35% who chose soccer', value: () => 91 / 0.35 },
      { why: 'Took 65% of 91 instead of dividing by 65%', value: () => 91 * 0.65 },
      { why: 'Added 91 and 35', value: () => 91 + 35 },
    ],
    solution: 'The students who did not choose soccer are 100% − 35% = 65% of the total. So 0.65 × total = 91, and the total is 91 ÷ 0.65 = 140.',
    shortcut: { kind: 'math', note: '65% is 13/20. If 13 parts are 91, one part is 7, and 20 parts are 140.', check: () => (91 / 13) * 20 },
  },
  {
    id: 'SH060', topic: T.RATIO, format: frac,
    stem: 'A recipe uses 3/4 cup of sugar for every 2 1/2 cups of flour. How many cups of sugar are used per cup of flour?',
    answer: () => F(3, 4).div(F(5, 2)),
    wrong: [
      { why: 'Divided flour by sugar, which gives cups of flour per cup of sugar', value: () => F(5, 2).div(F(3, 4)) },
      { why: 'Multiplied the amounts instead of dividing', value: () => F(3, 4).mul(F(5, 2)) },
      { why: null, value: () => F(5, 2).sub(F(3, 4)) },
    ],
    solution: 'Sugar per cup of flour = 3/4 ÷ 2 1/2 = 3/4 ÷ 5/2 = 3/4 × 2/5 = 6/20 = 3/10 cup.',
  },
  {
    id: 'SH061', topic: T.RATIO, format: money,
    stem: 'A store sells 12 notebooks for $30 and 5 notebooks for $12.50. The cost is proportional to the number of notebooks. What is the constant of proportionality, in dollars per notebook?',
    answer: () => 30 / 12,
    wrong: [
      { why: 'Divided notebooks by dollars, which gives notebooks per dollar', value: () => 12 / 30 },
      { why: 'Gave the price of 5 notebooks', value: () => 12.5 },
      { why: 'Divided the $30 by 5 notebooks, mixing up the two deals', value: () => 30 / 5 },
    ],
    solution: 'Cost per notebook: $30 ÷ 12 = $2.50, and $12.50 ÷ 5 = $2.50 too. The constant is $2.50 per notebook.',
  },
  {
    id: 'SH062', topic: T.RATIO, format: v => `${n(v)} in.`,
    stem: 'A rectangular room has a floor area of 1,200 square feet. In a scale drawing, 1 inch = 10 feet. If the length of the room in the drawing is 4 inches, what is the width of the room in the drawing?',
    answer: () => (1200 / (4 * 10)) / 10,
    wrong: [
      { why: 'Gave the actual width in feet (30) instead of the width in the drawing', value: () => 1200 / (4 * 10) },
      { why: 'Divided the area by the drawing length (1,200 ÷ 4)', value: () => 1200 / 4 },
      { why: null, value: () => (1200 / (4 * 10)) / 100 },
    ],
    solution: 'The real length is 4 × 10 = 40 feet, so the real width is 1,200 ÷ 40 = 30 feet. In the drawing, 30 feet is 30 ÷ 10 = 3 inches.',
    shortcut: { kind: 'math', note: 'Work in drawing units: the drawing area stands for 1,200 ÷ (10 × 10) = 12 square inches, so the width is 12 ÷ 4 = 3 inches.', check: () => 1200 / 100 / 4 },
  },
  {
    id: 'SH063', topic: T.RATIO, format: v => Number(v).toFixed(2),
    stem: 'If 1 brin = 0.6 tolk, how many brins are equivalent to 9 tolks? (Round to the nearest hundredth.)',
    answer: () => 9 / 0.6,
    wrong: [
      { why: 'Multiplied 9 × 0.6 instead of dividing', value: () => 9 * 0.6 },
      { why: 'Divided 0.6 by 9', value: () => Math.round((0.6 / 9) * 100) / 100 },
      { why: null, value: () => 9.6 },
    ],
    solution: 'Each brin is only 0.6 tolk, so it takes more brins than tolks: 9 ÷ 0.6 = 15 brins.',
    shortcut: { kind: 'test-choices', note: 'A brin is smaller than a tolk, so the answer must be more than 9. Only 15.00 is.', test: v => v > 9.6 },
  },
];
