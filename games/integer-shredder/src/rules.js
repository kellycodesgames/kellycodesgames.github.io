// Integer Shredder math rules. No page code here, so the checks can run in Node.
// Level 1: the pipe seen end-on is a number line from −10 (left lip) to +10 (right lip).
// Level 2: the pipe seen from behind is a coordinate grid: x across the pipe and up the walls, y along it
// (plus = uphill). Past each lip the grid carries on into the air, where tricks happen.

export const PIPE_MAX = 10;
export const LIP_X = 8;      // |x| 4–8 is wall, up to the lip
export const GRID_X = 12;    // |x| 9–12 is air
export const GRID_Y = 8;
export const zone = p => (Math.abs(p.x) <= 3 ? 'floor' : Math.abs(p.x) <= LIP_X ? 'wall' : 'air');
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

function gridPoint(rng, stage) {
  if (stage === 0) return { x: int(rng, 1, 5), y: int(rng, 1, 5) };
  if (stage === 2 && rng() < 0.35) return { x: side(rng) * int(rng, LIP_X + 1, GRID_X), y: side(rng) * int(rng, 1, GRID_Y) }; // in the air
  const lim = stage === 1 ? 5 : LIP_X;
  return { x: side(rng) * int(rng, 1, lim), y: side(rng) * int(rng, 1, lim) };
}

export function makeNameRound(rng, stage) {
  let point;
  do point = gridPoint(rng, stage); while (Math.abs(point.x) === Math.abs(point.y));
  const { x, y } = point;
  const choices = [point];
  const seen = new Set([key(point)]);
  const offer = list => {
    for (const p of shuffle(rng, list)) {
      if (choices.length === 4) return;
      if (Math.abs(p.x) > GRID_X || Math.abs(p.y) > GRID_Y) continue;
      if (!seen.has(key(p))) { seen.add(key(p)); choices.push(p); }
    }
  };
  const signSlips = [{ x: -x, y }, { x, y: -y }, { x: -x, y: -y }];
  offer([{ x: y, y: x }]);                         // swapped, when it fits on the grid
  if (stage > 0) {
    offer([pick(rng, signSlips)]);                 // one sign slip
    offer([{ x: -y, y: -x }, { x: -y, y: x }, { x: y, y: -x }, ...signSlips]); // one more slip
  } else {
    offer([{ x: x + 1, y }, { x, y: y + 1 }, { x: x - 1, y }, { x, y: y - 1 }].filter(p => p.x > 0 && p.y > 0));
  }
  const order = shuffle(rng, choices);
  return { point, choices: order, answer: order.indexOf(point) };
}

// A run down the pipe: carve on the floor, take off from a wall, trick in the air, land on the same wall.
const RUN_KINDS = ['carve', 'takeoff', 'trick', 'land'];
const RUN_KINDS_LONG = ['takeoff', 'trick', 'land', 'carve', 'takeoff', 'trick', 'land'];
export function makeRunRound(rng, stage) {
  const kinds = stage < 2 ? RUN_KINDS : RUN_KINDS_LONG;
  const yPool = stage === 0 ? Array.from({ length: GRID_Y }, (_, i) => i + 1) : Array.from({ length: 2 * GRID_Y + 1 }, (_, i) => i - GRID_Y);
  const ys = shuffle(rng, yPool).slice(0, kinds.length).sort((a, b) => b - a);
  let s = stage === 0 ? 1 : side(rng);
  const points = kinds.map((kind, i) => {
    if (kind === 'carve' && i > 0) s = -s;          // the carve between two tricks crosses to the other wall
    const x = kind === 'carve' ? (stage === 0 ? int(rng, 1, 3) : int(rng, -3, 3))
      : kind === 'trick' ? s * int(rng, LIP_X + 1, GRID_X)
      : s * int(rng, 5, LIP_X);
    return { x, y: ys[i], kind };
  });
  return { points };
}

export const RUN_NAMES = { carve: 'Carve', takeoff: 'Take off', trick: 'Trick', land: 'Land' };

// Which slip put a gate at `got` instead of `want`? null when it is right.
export function plotMistake(want, got) {
  if (got.x === want.x && got.y === want.y) return null;
  if (got.x === want.y && got.y === want.x) return 'swap';
  if (got.x === -want.x && got.y === want.y) return 'x-sign';
  if (got.x === want.x && got.y === -want.y) return 'y-sign';
  if (got.x === -want.x && got.y === -want.y) return 'both-signs';
  return 'other';
}

// Like plotMistake, but also catches a trick put on the snow, or a snow point put in the air.
export function runMistake(want, got) {
  const m = plotMistake(want, got);
  if (m !== 'other') return m;
  if (want.kind === 'trick' && zone(got) !== 'air') return 'not-air';
  if (want.kind && want.kind !== 'trick' && zone(got) === 'air') return 'in-air';
  return m;
}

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
  'not-air': 'Tricks happen in the air, past the lip: x is bigger than 8 or smaller than −8.',
  'in-air': "That's in the air, past the lip. This point is on the snow.",
  swap: 'x and y are swapped. Go across first (x), then along the pipe (y).',
  'x-sign': 'Check the sign of x. Minus is the left wall, plus is the right wall.',
  'y-sign': 'Check the sign of y. Plus is uphill (toward you), minus is downhill.',
  'both-signs': 'Both signs are flipped. Left is minus x, downhill is minus y.',
  other: 'Not quite. Count across for x, then along the pipe for y.',
};
