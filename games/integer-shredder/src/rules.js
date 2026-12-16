// Integer Shredder math rules. No page code here, so the checks can run in Node.
// Level 1: the pipe seen end-on is a number line from −10 (left lip) to +10 (right lip).
// Level 2 and the race: the pipe seen from the bottom, looking uphill, is a coordinate grid. x goes across
// the pipe and up the walls; y goes along it, plus up the screen (uphill). Riders drop in at the top (y = 20)
// and ride down to the finish (y = −20). Past each lip the grid carries on into the air, where tricks happen.

export const PIPE_MAX = 10;
export const LIP_X = 6;      // |x| 3–6 is wall, up to the lip
export const GRID_X = 10;    // |x| 7–10 is air
export const GRID_Y = 20;
export const zone = p => (Math.abs(p.x) <= 2 ? 'floor' : Math.abs(p.x) <= LIP_X ? 'wall' : 'air');
export const ROUNDS = 10;

const MINUS = '−';
const num = n => (n < 0 ? MINUS + -n : String(n));          // plain number: −6, 0, 4
export const formatInt = n => (n > 0 ? '+' + n : num(n));    // signed number: −6, 0, +4
export const formatPoint = p => `(${num(p.x)}, ${num(p.y)})`;

// A move written plainly (+10, −4) or in the double-sign form (−(−6) means +6, +(−3) means −3).
export function formatMove(v, tricky = false) {
  if (!tricky) return formatInt(v);
  return v > 0 ? `${MINUS}(${MINUS}${v})` : `+(${MINUS}${-v})`;
}

export function moveValue(label) {
  const s = label.replace(/−/g, '-').replace(/\s/g, '');
  const m = s.match(/^([+-])\((-?)(\d+)\)$/);
  if (m) return (m[1] === '-' ? -1 : 1) * (m[2] ? -1 : 1) * Number(m[3]);
  return Number(s);
}

export const landing = (start, move) => start + move;
export const isOverLip = x => Math.abs(x) > PIPE_MAX;

export function explainMove(start, v, tricky = false) {
  const end = num(start + v);
  const plain = v > 0 ? `${num(start)} + ${v}` : `${num(start)} ${MINUS} ${-v}`;
  if (!tricky) return `${plain} = ${end}`;
  const written = v > 0 ? `${num(start)} ${MINUS} (${MINUS}${v})` : `${num(start)} + (${MINUS}${-v})`;
  return `${written} = ${plain} = ${end}`;
}

// Stage by round number (0-based): 3 warm-up rounds, 4 full-pipe rounds, 3 double-sign rounds.
const stageOf = i => (i < 3 ? 0 : i < 7 ? 1 : 2);
export const moveStage = stageOf;
export const gridStage = stageOf;

const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
function shuffle(rng, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function makeMoveRound(rng, stage) {
  const lim = stage === 0 ? 5 : PIPE_MAX;
  let start, target;
  do {
    // Once the full pipe opens, start up on a wall half the time.
    start = stage > 0 && rng() < 0.5 ? pick(rng, [-1, 1]) * int(rng, 5, PIPE_MAX) : int(rng, -lim, lim);
    target = int(rng, -lim, lim);
  } while (start === target);
  const d = target - start;
  const used = new Set([d, -d, 0]);
  // Third choice: a common slip. "Move to the number you want" (the target itself),
  // or a counting slip of 1 or 2.
  const slips = [target, target, d + 1, d - 1, d + 2, d - 2].filter(v => !used.has(v));
  const third = pick(rng, slips);
  const tricky = stage === 2;
  const values = shuffle(rng, [d, -d, third]);
  return {
    start, target, tricky,
    choices: values.map(value => ({ value, label: formatMove(value, tricky) })),
    answer: values.indexOf(d),
  };
}

const key = p => `${p.x},${p.y}`;
const side = rng => pick(rng, [-1, 1]);
const fits = p => Math.abs(p.x) <= GRID_X && Math.abs(p.y) <= GRID_Y;

// Four answer choices for any point: the point, the swapped point (when it fits), sign slips, and near misses.
export function makeChoices(rng, point) {
  const { x, y } = point;
  const choices = [point];
  const seen = new Set([key(point)]);
  const offer = list => {
    for (const p of shuffle(rng, list)) {
      if (choices.length === 4) return;
      if (fits(p) && !seen.has(key(p))) { seen.add(key(p)); choices.push(p); }
    }
  };
  const signSlips = [{ x: -x, y }, { x, y: -y }, { x: -x, y: -y }];
  offer([{ x: y, y: x }]);
  offer([pick(rng, signSlips)]);                   // always one sign slip
  offer([...signSlips, { x: -y, y: -x }, { x: y, y: -x }, { x: -y, y: x }]);
  offer([{ x: x + 1, y }, { x, y: y + 1 }, { x: x - 1, y }, { x, y: y - 1 }, { x: x + 2, y }, { x, y: y - 2 }]);
  const order = shuffle(rng, choices);
  return { choices: order, answer: order.indexOf(point) };
}

function gridPoint(rng, stage) {
  if (stage === 0) return { x: int(rng, 1, 5), y: int(rng, 1, 5) };
  if (stage === 1) return { x: side(rng) * int(rng, 1, LIP_X), y: side(rng) * int(rng, 1, 10) };
  if (rng() < 0.35) return { x: side(rng) * int(rng, LIP_X + 1, GRID_X), y: side(rng) * int(rng, 1, GRID_Y) }; // in the air
  return { x: side(rng) * int(rng, 1, LIP_X), y: side(rng) * int(rng, 1, GRID_Y) };
}

export function makeNameRound(rng, stage) {
  let point;
  do point = gridPoint(rng, stage); while (Math.abs(point.x) === Math.abs(point.y));
  if (stage === 0) {
    // small positive numbers: the swap plus near misses, no negatives yet
    const { x, y } = point;
    const near = shuffle(rng, [{ x: x + 1, y }, { x, y: y + 1 }, { x: x - 1, y }, { x, y: y - 1 }].filter(p => p.x > 0 && p.y > 0));
    const list = [point, { x: y, y: x }, ...near.filter(p => key(p) !== `${y},${x}`)].slice(0, 4);
    const order = shuffle(rng, list);
    return { point, choices: order, answer: order.indexOf(point) };
  }
  return { point, ...makeChoices(rng, point) };
}

// The race: drop in from the deck at the top of one wall, then ride wall to wall down to the finish.
// Between tricks there is a carve on the floor; tricks alternate walls, starting with the far wall.
export const RACE_SPOTS = 12;
export function makeRace(rng) {
  const s0 = side(rng);
  const spots = [{ x: s0 * LIP_X, y: GRID_Y, kind: 'dropin' }];
  // y drops 2–5 each spot and must reach −20 at the finish
  const n = RACE_SPOTS - 1, drops = Array.from({ length: n }, () => 2);
  let left = 2 * GRID_Y - 2 * n;
  while (left > 0) { const k = int(rng, 0, n - 1); if (drops[k] < 5) { drops[k]++; left--; } }
  let y = GRID_Y, wall = -s0;
  for (let i = 1; i <= n; i++) {
    y -= drops[i - 1];
    if (i === n) { spots.push({ x: int(rng, -2, 2), y: -GRID_Y, kind: 'finish' }); break; }
    if (i % 2 === 0) { spots.push({ x: wall * int(rng, LIP_X + 1, GRID_X), y, kind: 'trick' }); wall = -wall; }
    else spots.push({ x: int(rng, -2, 2), y, kind: 'carve' });
  }
  return { spots };
}
export const answerMode = i => (i < RACE_SPOTS / 2 ? 'choice' : 'type');

export function readInt(text) {
  const t = String(text).trim().replace(/−/g, '-');
  return /^[+-]?\d+$/.test(t) ? Number(t) : null;
}

// Speed: quick right answers speed you up, steady ones hold, slow or wrong ones slow you down.
export const SPEEDS = ['Cruising', 'Quick', 'Fast', 'Flying', 'Shredding'];
export function nextSpeed(speed, seconds, right) {
  const change = !right ? -2 : seconds <= 4 ? 1 : seconds <= 10 ? 0 : -1;
  return Math.max(1, Math.min(SPEEDS.length, speed + change));
}
export const rideSeconds = speed => 2.4 - 0.35 * (speed - 1);

// Which slip put a gate at `got` instead of `want`? null when it is right.
export function plotMistake(want, got) {
  if (got.x === want.x && got.y === want.y) return null;
  if (got.x === want.y && got.y === want.x) return 'swap';
  if (got.x === -want.x && got.y === want.y) return 'x-sign';
  if (got.x === want.x && got.y === -want.y) return 'y-sign';
  if (got.x === -want.x && got.y === -want.y) return 'both-signs';
  return 'other';
}

export const pointTip = (want, got) => MISTAKE_TIPS[plotMistake(want, got) || 'other'];

// Tricks are rewards: the longer the streak of first-try answers, the bigger the trick.
const TRICKS = [
  { name: 'Straight air', spin: 0, grab: false },
  { name: 'Indy grab', spin: 0, grab: true },
  { name: 'Frontside 180', spin: 180, grab: false },
  { name: 'Frontside 360', spin: 360, grab: true },
  { name: 'Backside 540', spin: 540, grab: true },
  { name: 'Frontside 720', spin: 720, grab: true },
  { name: 'Frontside 900', spin: 900, grab: true },
];
export const trickFor = streak => (streak < 1 ? null : TRICKS[Math.min(streak, TRICKS.length) - 1]);

export const MISTAKE_TIPS = {
  swap: 'x and y are swapped. Go across first (x), then up or down (y).',
  'x-sign': 'Check the sign of x. Minus is to the left, plus is to the right.',
  'y-sign': 'Check the sign of y. Plus is up the screen (uphill), minus is down.',
  'both-signs': 'Both signs are flipped. Left is minus x, down is minus y.',
  other: 'Not quite. Count across for x, then up or down for y.',
};

// What the rider shouts after an answer. Never the same phrase twice in a row.
export const CHEERS = {
  right: ['Gnarly!', 'Stoked!', 'Rad!', 'Sick!', 'Shredded it!', 'Stomped it!'],
  wrong: ['Biffed!', 'Bailed!', 'Wipeout!', 'Oof!', 'Yard sale!'],
};
export function cheerFor(rng, right, last = null) {
  const list = CHEERS[right ? 'right' : 'wrong'].filter(p => p !== last);
  return list[Math.floor(rng() * list.length)];
}
