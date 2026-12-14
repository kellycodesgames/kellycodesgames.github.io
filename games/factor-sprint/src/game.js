export const RACE_LAPS = 3;
export const TARGET_NUMBERS = [12, 18, 20, 24, 28, 30, 36, 40, 42, 48, 54, 60];
const PACE_STEP = 0.045;
const MISS_PENALTY = 0.12;
const BOOST_DURATION_MS = 5000;

export function factorList(number) {
  if (!Number.isSafeInteger(number) || number < 1) throw new RangeError('Factor targets must be positive safe integers.');
  const factors = [];
  for (let divisor = 1; divisor <= Math.sqrt(number); divisor++) {
    if (number % divisor !== 0) continue;
    factors.push(divisor);
    if (divisor !== number / divisor) factors.push(number / divisor);
  }
  return factors.sort((a, b) => a - b);
}

function targetIndexFor(random, currentTarget = null) {
  const candidate = Math.min(TARGET_NUMBERS.length - 1, Math.floor(random() * TARGET_NUMBERS.length));
  if (TARGET_NUMBERS[candidate] !== currentTarget) return candidate;
  return (candidate + 1) % TARGET_NUMBERS.length;
}

function dealTarget(race, previousTarget = race.target) {
  race.target = TARGET_NUMBERS[targetIndexFor(race.random, previousTarget)];
  race.allFactors = factorList(race.target);
  race.foundFactors = [];
}

export function createRace({ random = Math.random } = {}) {
  const race = {
    status: 'ready',
    random,
    target: null,
    allFactors: [],
    foundFactors: [],
    speed: 1,
    elapsedMs: 0,
    plan: planPace(random),
    playerProgress: 0,
    opponentProgress: 0,
    boostRemainingMs: 0,
    boostMultiplier: 1,
  };
  dealTarget(race, null);
  return race;
}

export function startRace(race) {
  if (race.status !== 'ready') return false;
  race.status = 'racing';
  return true;
}

function changeTarget(race) {
  const previousTarget = race.target;
  dealTarget(race, previousTarget);
  return previousTarget;
}

export function submitFactor(race, input) {
  if (race.status !== 'racing') return { type: 'ignored' };
  const text = String(input).trim();
  if (/^n$/i.test(text)) {
    const previousTarget = changeTarget(race);
    return { type: 'skipped', previousTarget, target: race.target };
  }
  if (!/^\d+$/.test(text)) return { type: 'invalid' };
  const factor = Number(text);
  if (!Number.isSafeInteger(factor) || !race.allFactors.includes(factor) || race.foundFactors.includes(factor)) {
    race.speed = Math.max(0.45, race.speed - MISS_PENALTY);
    return { type: 'incorrect', factor, target: race.target, speed: race.speed };
  }

  race.foundFactors.push(factor);
  race.speed = Math.min(1.7, race.speed + PACE_STEP);
  const completedFactors = [...race.foundFactors];
  const completedTarget = race.target;
  const complete = race.foundFactors.length === race.allFactors.length;
  if (complete) {
    // More positive factors make a more valuable completion burst.
    race.boostMultiplier = 1 + Math.min(0.8, Math.max(0, race.allFactors.length - 2) * 0.06);
    race.boostRemainingMs = BOOST_DURATION_MS;
    changeTarget(race);
  }
  return {
    type: complete ? 'complete' : 'correct',
    factor,
    target: completedTarget,
    foundFactors: completedFactors,
    factorCount: complete ? completedFactors.length : race.allFactors.length,
    speed: race.speed,
    boostMultiplier: race.boostMultiplier,
  };
}

// Choose the opponent's pace once, independently of the player's lead.
function planPace(random = Math.random) {
  return { strength: 0.93 + 0.14 * random(), phase: 2 * Math.PI * random() };
}

function advance(race, ms) {
  const plan = race.plan;
  if (race.status !== 'racing' || ms <= 0) return;
  const seconds = race.elapsedMs / 1000;
  const base = 1 + Math.min(0.36, seconds * 0.018);
  const surge = race.opponentProgress >= 2 ? 0.14 : 0;
  const cpu = plan.strength * (base + surge + 0.085 * Math.sin(seconds * 0.87 + plan.phase));
  const boost = Math.min(ms, race.boostRemainingMs);
  const playerStep = race.speed * (ms + boost * (race.boostMultiplier - 1)) / 16000;
  const cpuStep = cpu * ms / 16000;
  // Compare the instant each skater crosses, not their clamped finish distances.
  const playerFinish = (RACE_LAPS - race.playerProgress) / playerStep;
  const cpuFinish = (RACE_LAPS - race.opponentProgress) / cpuStep;
  const step = Math.min(1, playerFinish, cpuFinish);
  race.playerProgress += playerStep * step;
  race.opponentProgress += cpuStep * step;
  race.elapsedMs += ms * step;
  race.boostRemainingMs = Math.max(0, race.boostRemainingMs - ms * step);
  if (!race.boostRemainingMs) race.boostMultiplier = 1;
  if (Math.min(playerFinish, cpuFinish) <= 1) {
    race.status = playerFinish === cpuFinish ? 'tie' : playerFinish < cpuFinish ? 'won' : 'lost';
  }
}

export function tick(race, elapsedMs) {
  if (race.status !== 'racing' || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return false;
  // Keep surges and boost expiration accurate even across long frames.
  while (elapsedMs > 0 && race.status === 'racing') {
    const step = Math.min(elapsedMs, 100, race.boostRemainingMs || Infinity);
    advance(race, step);
    elapsedMs -= step;
  }
  return race.status !== 'racing';
}

// ---------- Following the race while typing ----------
const METERS_PER_LAP = 1000;
export const LEAD_SWITCH_METERS = 3; // the lead only changes hands once the other skater is this far ahead

/** Who is ahead right now, and by how many meters. Gaps under 2 m count as even. */
export function standing(race) {
  const meters = Math.round((race.playerProgress - race.opponentProgress) * METERS_PER_LAP);
  const gap = Math.abs(meters);
  if (gap < 2) return { leader: 'even', gap, label: 'Neck and neck' };
  return meters > 0 ? { leader: 'you', gap, label: `YOU +${gap} m` } : { leader: 'cpu', gap, label: `CPU +${gap} m` };
}

export function createMoments() {
  return { leader: 'even', lap: 1 };
}

/** Big race moments since the last call: lead changes and your laps. */
export function nextMoments(memory, race) {
  if (race.status !== 'racing') return [];
  const moments = [];
  const meters = (race.playerProgress - race.opponentProgress) * METERS_PER_LAP;
  if (memory.leader !== 'you' && meters >= LEAD_SWITCH_METERS) {
    memory.leader = 'you';
    moments.push('You took the lead!');
  } else if (memory.leader !== 'cpu' && meters <= -LEAD_SWITCH_METERS) {
    if (memory.leader === 'you') moments.push('The CPU passed you!');
    memory.leader = 'cpu';
  }
  const lap = Math.min(RACE_LAPS, Math.floor(race.playerProgress) + 1);
  if (lap > memory.lap) {
    memory.lap = lap;
    moments.push(lap === RACE_LAPS ? 'Final lap!' : `Lap ${lap} of ${RACE_LAPS}`);
  }
  return moments;
}
