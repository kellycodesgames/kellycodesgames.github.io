// Integer Shredder page: draws the pipe from art.js, runs rounds from rules.js, and connects the controls.
import {
  ROUNDS, PIPE_MAX, LIP_X, GRID_Y, formatInt, formatPoint, landing, isOverLip, explainMove, moveStage, makeMoveRound,
  gridStage, makeNameRound, makeChoices, pointTip, trickFor, zone, cheerFor,
  RACE_SPOTS, makeRace, answerMode, readInt, SPEEDS, nextSpeed, rideSeconds,
} from './rules.js';
import {
  svg, drawEndView, endTarget, endX, endY, endTilt, rider, place, pose,
  drawGridView, P, unitPx, view, clampCam, spot, wrongSpot, inView, STAR_LIFT, shadow, lean,
} from './art.js';

const $ = id => document.getElementById(id);
const el = {
  art: $('pipe-art'), banner: $('banner'), bubble: $('bubble'), sound: $('sound'), levelLabel: $('level-label'), status: $('round-status'),
  startPanel: $('start-panel'), playPanel: $('play-panel'), endPanel: $('end-panel'), start: $('start'),
  eyebrow: $('play-eyebrow'), title: $('play-title'), prompt: $('prompt'), answers: $('answers'),
  typed: $('typed'), typeX: $('type-x'), typeY: $('type-y'), typeError: $('type-error'),
  feedback: $('feedback'), streak: $('streak'), next: $('next'), dots: $('dots'), rounds: $('rounds'), keys: $('keys-hint'), quit: $('quit'),
  hud: $('hud'), clock: $('clock'), speed: $('speed'), spots: $('spots'),
  endTitle: $('end-title'), endText: $('end-text'), nextLevel: $('next-level'), again: $('again'), change: $('change'),
};

// ?seed=N makes the rounds repeatable; ?checks also turns animation off (both used by the browser checks).
const params = new URLSearchParams(location.search);
let rng = Math.random;
if (params.has('seed')) {
  let s = Number(params.get('seed')) >>> 0;
  rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const reducedMotion = () => params.has('checks') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = n => (n < 0 ? '−' + -n : String(n));
const same = (a, b) => a.x === b.x && a.y === b.y;
const formatClock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

const game = { level: 1, i: 0, results: [], misses: 0, streak: 0, best: 0, busy: false, round: null, kind: null, race: null };
let scene = {}, bannerTimer = 0, clockTimer = 0, bubbleTimer = 0, lastCheer = null;
window.__shred = game; // lets the browser checks read the current round

/* ---------- Panels and shared pieces ---------- */
function show(panel) { for (const p of [el.startPanel, el.playPanel, el.endPanel]) p.hidden = p !== panel; }
function banner(text, bad = false) {
  clearTimeout(bannerTimer);
  el.banner.textContent = text;
  el.banner.className = bad ? 'banner bad' : 'banner';
  el.banner.hidden = false;
  bannerTimer = setTimeout(() => { el.banner.hidden = true; }, 1500);
}
function feedback(html, tone = '') { el.feedback.innerHTML = html; el.feedback.className = `feedback ${tone}`; }

// Sound cues, made in the browser (no sound files): a rising chime for right, a low thud for wrong.
const audio = { on: true, ctx: null };
try { audio.on = localStorage.getItem('integer-shredder-sound') !== 'off'; } catch { /* storage may be unavailable */ }
function drawSoundButton() { el.sound.textContent = `Sound: ${audio.on ? 'on' : 'off'}`; el.sound.setAttribute('aria-pressed', String(audio.on)); }
function beep(right) {
  if (!audio.on || params.has('checks')) return;
  try {
    audio.ctx ||= new AudioContext();
    const ctx = audio.ctx, t = ctx.currentTime;
    const notes = right ? [[784, 0], [1175, 0.09]] : [[196, 0], [131, 0.1]];
    for (const [f, at] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = right ? 'triangle' : 'square';
      o.frequency.setValueAtTime(f, t + at);
      if (!right) o.frequency.exponentialRampToValueAtTime(f * 0.7, t + at + 0.16);
      g.gain.setValueAtTime(0.0001, t + at);
      g.gain.exponentialRampToValueAtTime(right ? 0.18 : 0.08, t + at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + (right ? 0.22 : 0.2));
      o.connect(g).connect(ctx.destination);
      o.start(t + at);
      o.stop(t + at + 0.25);
    }
  } catch { /* no sound in this browser */ }
}
// A speech bubble from the rider at a point on the picture (in the picture's own 740 × 600 units), plus a sound.
function cheer(right, sx, sy) {
  lastCheer = cheerFor(rng, right, lastCheer);
  clearTimeout(bubbleTimer);
  el.bubble.textContent = lastCheer;
  el.bubble.className = right ? 'bubble' : 'bubble bad';
  el.bubble.style.left = `${Math.max(9, Math.min(91, sx / 7.4))}%`;
  el.bubble.style.top = `${Math.max(12, Math.min(95, sy / 6))}%`;
  el.bubble.hidden = false;
  el.bubble.style.animation = 'none'; void el.bubble.offsetWidth; el.bubble.style.animation = '';
  bubbleTimer = setTimeout(() => { el.bubble.hidden = true; }, 1500);
  beep(right);
}
const riderTop = (x, y, lift = 0) => { const [px, py] = P(x, y, lift); return [px, py - Math.max(0.3, unitPx(y) / 46) * 78]; };
function drawDots() {
  el.dots.replaceChildren(...Array.from({ length: ROUNDS }, (_, i) => {
    const d = document.createElement('i');
    d.className = game.results[i] || (i === game.i ? 'now' : '');
    return d;
  }));
}
// Each right answer adds to the streak and earns a bigger trick; a miss starts it over.
function scored(right) {
  game.streak = right ? game.streak + 1 : 0;
  game.best = Math.max(game.best, game.streak);
  drawStreak();
  return trickFor(game.streak);
}
function drawStreak() {
  const now = trickFor(game.streak), next = trickFor(game.streak + 1);
  el.streak.innerHTML = game.streak
    ? `<span>Streak <strong>${game.streak}</strong></span><span class="trick-name">${now.name}</span>${next !== now ? `<span>Next: ${next.name}</span>` : '<span>Top trick!</span>'}`
    : `<span>Streak <strong>0</strong></span><span>Get one right for a ${trickFor(1).name.toLowerCase()}.</span>`;
}
function finishRound() {
  game.results[game.i] = game.misses === 0 ? 'clean' : 'done';
  drawDots();
  el.next.hidden = false;
  el.next.textContent = game.i + 1 < ROUNDS ? 'Next →' : 'See results →';
  el.next.focus();
}
function answerButtons(choices, labelOf, onPick) {
  el.typed.hidden = true;
  el.answers.className = choices.length === 4 ? 'answers four' : 'answers';
  el.answers.hidden = false;
  el.answers.replaceChildren(...choices.map((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'answer';
    b.textContent = labelOf(c);
    b.setAttribute('aria-keyshortcuts', String(idx + 1));
    b.addEventListener('click', () => onPick(idx));
    return b;
  }));
  scene.onPick = onPick;
}

/* ---------- Animation ---------- */
function animate(ms, step, done) {
  if (reducedMotion()) { step(1); done(); return; }
  const t0 = performance.now();
  const frame = now => {
    const t = Math.min(1, (now - t0) / ms);
    step(t);
    if (t < 1) requestAnimationFrame(frame); else done();
  };
  requestAnimationFrame(frame);
}
const ease = t => t * t * (3 - 2 * t);
const chain = (...steps) => done => steps.reduceRight((next, s) => () => s(next), done)();

/* ---------- Level 1: the number line ---------- */
// The rider slides along the snow. Tricks only happen in the air, above a lip.
function placeEnd(x, lift = 0) { place(scene.rider, endX(x), endY(x) - lift, endTilt(x)); }
const slide = (from, to) => done => {
  if (from === to) { done(); return; }
  animate(300 + 70 * Math.abs(to - from), t => placeEnd(from + (to - from) * ease(t)), done);
};
const air = (side, trick, height) => done => {
  const x = side * PIPE_MAX;
  animate(trick ? 700 + trick.spin * 0.9 : 650, t => {
    // turn smoothly from sideways on the wall to upright at the top of the air, and back again for the landing
    const upright = Math.min(1, Math.sin(Math.PI * t) * 1.5);
    place(scene.rider, endX(x) - side * 14 * Math.sin(Math.PI * t), endY(x) - height * 4 * t * (1 - t), endTilt(x) * (1 - upright));
    pose(scene.rider, trick ? trick.spin * ease(t) : 0, !!trick?.grab && t > 0.25 && t < 0.75, t > 0.05 && t < 0.95);
  }, () => { pose(scene.rider); done(); });
};

// a wobble where a wrong move lands
const wobble = x => done => animate(500, t => place(scene.rider, endX(x), endY(x), endTilt(x) + 18 * Math.sin(t * Math.PI * 6) * (1 - t)), done);
const aboveRider = x => [endX(x), endY(x) - 78];

function startMoveRound() {
  const r = game.round = makeMoveRound(rng, moveStage(game.i));
  game.kind = 'move';
  const layer = drawEndView(el.art);
  endTarget(layer, r.target);
  scene = { rider: rider(layer) };
  placeEnd(r.start);
  el.art.setAttribute('aria-label', `Halfpipe seen from the end, numbered from −${PIPE_MAX} to +${PIPE_MAX}. The rider is at ${num(r.start)}. The target is at ${num(r.target)}.`);
  el.eyebrow.textContent = `LEVEL 1 · ROUND ${game.i + 1} OF ${ROUNDS}`;
  el.title.textContent = 'Slide to the target';
  el.prompt.innerHTML = `You're at <b>${formatInt(r.start)}</b>. Which move takes you to <b>${formatInt(r.target)}</b>?`
    + (r.tricky ? '<br><small class="note">Careful: two signs together. Minus a minus is a plus.</small>' : '');
  answerButtons(r.choices, c => c.label, pick);
  el.keys.innerHTML = 'Tap a move or press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>';
}

function pickMove(idx, button) {
  const r = game.round, choice = r.choices[idx], end = landing(r.start, choice.value), right = idx === r.answer;
  const over = isOverLip(end), stop = Math.max(-PIPE_MAX, Math.min(PIPE_MAX, end));
  game.busy = true;
  const trick = scored(right);
  const sentence = explainMove(r.start, choice.value, r.tricky);
  if (right) {
    // slide to the target, then up the nearer wall for the trick in the air, and back down to the target
    const side = r.target ? Math.sign(r.target) : Math.sign(choice.value);
    chain(slide(r.start, r.target), done => {
      button.classList.add('right');
      cheer(true, ...aboveRider(r.target));
      feedback(`<strong>Right!</strong> ${sentence}. Now up the wall for a trick…`, 'good');
      done();
    }, slide(r.target, side * PIPE_MAX), air(side, trick, 120 + trick.spin / 6), slide(side * PIPE_MAX, r.target))(() => {
      banner(`${trick.name}!`);
      feedback(`<strong>${trick.name}!</strong> ${sentence}`, 'good');
      game.busy = false;
      finishRound();
    });
    return;
  }
  game.misses++;
  button.classList.add('wrong');
  button.disabled = true;
  const steps = [slide(r.start, stop)];
  if (over) steps.push(air(Math.sign(end), null, 40));   // up over the lip and straight back in: no trick
  steps.push(wobble(stop));
  chain(...steps)(() => {
    cheer(false, ...aboveRider(stop));
    banner(over ? 'Over the lip!' : 'Missed the target', true);
    feedback(over
      ? `${sentence}. That's past the lip at ${formatInt(Math.sign(end) * PIPE_MAX)}. Try another move.`
      : `${sentence}. That takes you to ${formatInt(end)}, not ${formatInt(r.target)}. Try another move.`, 'bad');
    setTimeout(() => slide(stop, r.start)(() => { game.busy = false; }), reducedMotion() ? 0 : 600);
  });
}

/* ---------- The pipe from the bottom (Level 2 and the race) ---------- */
// scene.spots: [{x, y, kind, state}], scene.wrongs: [{x, y}], scene.riderAt: {x, y, lift} or null
function renderGrid() {
  const layer = drawGridView(el.art);
  for (const s of scene.spots) if (s.state !== 'hidden' && inView(s)) spot(layer, s.x, s.y, s.kind, s.state);
  for (const w of scene.wrongs) if (inView(w)) wrongSpot(layer, w.x, w.y, formatPoint(w));
  if (scene.riderAt && inView(scene.riderAt)) {
    const { x, y, lift = 0, rot = lean(x) } = scene.riderAt;
    if (lift > 0.05) shadow(layer, x, y);
    const g = rider(layer);
    place(g, ...P(x, y, lift), rot, Math.max(0.3, unitPx(y) / 46));
    pose(g, scene.pose.spin, scene.pose.grab, scene.pose.air);
  }
}
function setPose(spin = 0, grab = false, airborne = false) { scene.pose = { spin, grab, air: airborne }; }

// Ride along a list of points at a steady pace, moving the camera from camFrom to camTo.
// Between a take-off and a landing (points marked air: true) the rider is in the air and does the trick.
function ride(points, seconds, cam, trick, done) {
  const legs = points.slice(1).map((p, i) => ({ a: points[i], b: p, len: Math.hypot(p.x - points[i].x, p.y - points[i].y) || 0.001 }));
  let at = 0;
  for (const l of legs) { l.start = at; at += l.len; }
  const total = at;
  const airFrom = legs.findIndex(l => l.b.air), airTo = legs.findLastIndex(l => l.a.air);
  const j = airFrom >= 0 ? { from: legs[airFrom].start, to: legs[airTo].start + legs[airTo].len } : null;
  animate(seconds * 1000 + (j && trick ? trick.spin * 0.8 : 0), t => {
    const d = ease(t) * total;
    view.camY = cam[0] + (cam[1] - cam[0]) * ease(t);
    if (j && d > j.from && d < j.to) {
      // in the air: a smooth arc from the take-off, up through the floating star, and down to the landing
      const f = (d - j.from) / (j.to - j.from), A = legs[airFrom].a, B = legs[airTo].b, T = legs[airFrom].b;
      const C = { x: 2 * T.x - (A.x + B.x) / 2, y: 2 * T.y - (A.y + B.y) / 2 };
      const u = 1 - f, x = u * u * A.x + 2 * u * f * C.x + f * f * B.x, y = u * u * A.y + 2 * u * f * C.y + f * f * B.y;
      const rise = Math.sin(Math.PI * f);
      scene.riderAt = { x, y, lift: STAR_LIFT * rise, rot: lean(A.x) * (1 - rise) };
      setPose(trick ? trick.spin * f : 0, !!trick?.grab && f > 0.3 && f < 0.7, true);
    } else {
      const l = legs.find(leg => d <= leg.start + leg.len) || legs[legs.length - 1];
      const k = Math.min(1, (d - l.start) / l.len);
      scene.riderAt = { x: l.a.x + (l.b.x - l.a.x) * k, y: l.a.y + (l.b.y - l.a.y) * k };
      setPose();
    }
    renderGrid();
  }, () => { setPose(); renderGrid(); done(); });
}

/* ---------- Level 2: name the point ---------- */
const where = p => (zone(p) === 'air' ? ' (in the air)' : zone(p) === 'wall' ? ' (up the wall)' : '');
const describe = p => `${Math.abs(p.x)} to the ${p.x < 0 ? 'left' : 'right'}${where(p)}, ${Math.abs(p.y)} ${p.y < 0 ? 'down' : 'up'}`;

function startNameRound() {
  const r = game.round = makeNameRound(rng, gridStage(game.i));
  game.kind = 'name';
  const air = zone(r.point) === 'air';
  view.camY = clampCam(r.point.y - 2);
  scene = { spots: [{ ...r.point, kind: air ? 'trick' : 'spot', state: 'next' }], wrongs: [], riderAt: null };
  setPose();
  renderGrid();
  el.eyebrow.textContent = `LEVEL 2 · ROUND ${game.i + 1} OF ${ROUNDS}`;
  el.title.textContent = air ? "Where's the trick spot?" : "Where's the flag?";
  el.prompt.innerHTML = `Pick the coordinates of the glowing ${air ? 'star' : 'flag'}. <strong>x</strong> goes across (minus is left), <strong>y</strong> goes up or down the screen (plus is up, uphill).`;
  answerButtons(r.choices, formatPoint, pick);
  el.keys.innerHTML = 'Tap an answer or press <kbd>1</kbd> to <kbd>4</kbd>';
  el.art.setAttribute('aria-label', 'Halfpipe seen from the bottom, with a coordinate grid on the snow and in the air past each lip. A spot is glowing.');
}

function pickName(idx, button) {
  const r = game.round, choice = r.choices[idx];
  if (idx !== r.answer) {
    game.misses++;
    scored(false);
    button.classList.add('wrong');
    button.disabled = true;
    scene.wrongs.push(choice);
    renderGrid();
    const [wx, wy] = inView(choice) ? P(choice.x, choice.y) : [370, 300];
    cheer(false, wx, wy - 30);
    feedback(`${formatPoint(choice)} is ${inView(choice) ? 'marked with an ✕' : 'off the screen'}. ${pointTip(r.point, choice)}`, 'bad');
    return;
  }
  button.classList.add('right');
  const trick = scored(true);
  const done = () => {
    scene.spots[0].state = 'done';
    renderGrid();
    game.busy = false;
    finishRound();
  };
  if (zone(r.point) !== 'air') {
    const [fx, fy] = P(r.point.x, r.point.y);
    cheer(true, fx, fy - 50);
    banner('Spot on!');
    feedback(`<strong>Spot on!</strong> ${formatPoint(r.point)} is ${describe(r.point)}.`, 'good');
    done();
    return;
  }
  // a trick spot: the rider comes up the wall, flies through the spot, and lands back on the wall
  game.busy = true;
  const side = Math.sign(r.point.x);
  const path = [{ x: side * 3, y: r.point.y + 3 }, { x: side * LIP_X, y: r.point.y + 1.2 }, { ...r.point, air: true }, { x: side * 5, y: r.point.y - 1.2, air: true }, { x: side * 3, y: r.point.y - 2.5 }];
  ride(path, 1.6, [view.camY, view.camY], trick, () => {
    cheer(true, ...riderTop(scene.riderAt.x, scene.riderAt.y));
    banner(`${trick.name}!`);
    feedback(`<strong>${trick.name}!</strong> ${formatPoint(r.point)} is ${describe(r.point)}.`, 'good');
    done();
  });
}

/* ---------- Level 3: the race ---------- */
const RACE_TEXT = {
  dropin: ['Where do you drop in?', 'The drop-in spot is glowing at the top of the pipe. Name it to start the clock.'],
  carve: ['Carve to the next flag', 'Name the glowing flag to carve there.'],
  trick: ['Trick spot ahead!', 'Name the star to launch off the wall. Get it on the first try for a <strong>{trick}</strong>.'],
  finish: ['Finish line!', 'Name the finish flag to cross the line.'],
};

function startRace() {
  const race = game.race = { ...makeRace(rng), i: 0, speed: 1, topSpeed: 1, firstTry: true, clean: 0, started: false, elapsed: 0, finished: false };
  game.kind = 'race';
  view.camY = clampCam(GRID_Y - 4);
  scene = { spots: race.spots.map((s, k) => ({ ...s, state: k === 0 ? 'next' : 'hidden' })), wrongs: [], riderAt: { x: race.spots[0].x, y: race.spots[0].y } };
  setPose();
  el.art.setAttribute('aria-label', 'Halfpipe seen from the bottom, with a coordinate grid on the snow and in the air past each lip. The next spot is glowing.');
  promptRace();
  tickClock();
}

function promptRace() {
  const race = game.race, s = race.spots[race.i];
  scene.spots.forEach((p, k) => { p.state = k < race.i ? 'done' : k === race.i ? 'next' : 'hidden'; });
  scene.wrongs = [];
  renderGrid();
  race.firstTry = true;
  race.asked = performance.now();
  const [title, text] = RACE_TEXT[s.kind];
  el.eyebrow.textContent = `RACE · SPOT ${race.i + 1} OF ${RACE_SPOTS}`;
  el.status.textContent = `SPOT ${race.i + 1} OF ${RACE_SPOTS}`;
  el.title.textContent = title;
  el.prompt.innerHTML = text.replace('{trick}', trickFor(game.streak + 1).name);
  feedback('');
  drawHud();
  if (answerMode(race.i) === 'choice') {
    const { choices, answer } = makeChoices(rng, s);
    game.round = { point: s, choices, answer };
    answerButtons(choices, formatPoint, idx => answerRace(choices[idx], el.answers.children[idx]));
    el.keys.innerHTML = 'Tap an answer or press <kbd>1</kbd> to <kbd>4</kbd>';
  } else {
    game.round = { point: s };
    el.answers.hidden = true;
    el.typed.hidden = false;
    el.typeX.value = el.typeY.value = '';
    el.typeError.textContent = '';
    el.keys.innerHTML = 'Type x and y, then press <kbd>Enter</kbd>';
    el.typeX.focus();
  }
}

function drawHud() {
  const race = game.race;
  el.clock.textContent = formatClock(race.elapsed);
  el.speed.textContent = race.started ? SPEEDS[race.speed - 1] : '—';
  el.spots.textContent = `${race.i} / ${RACE_SPOTS}`;
}
function tickClock() {
  cancelAnimationFrame(clockTimer);
  let last = performance.now();
  const tick = now => {
    const race = game.race;
    if (!race || game.kind !== 'race' || race.finished) return;
    if (race.started) race.elapsed += (now - last) / 1000;
    last = now;
    el.clock.textContent = formatClock(race.elapsed);
    clockTimer = requestAnimationFrame(tick);
  };
  clockTimer = requestAnimationFrame(tick);
}

function answerRace(p, button) {
  const race = game.race, s = race.spots[race.i];
  if (game.busy || race.finished) return;
  const seconds = (performance.now() - race.asked) / 1000;
  if (!same(p, s)) {
    race.firstTry = false;
    race.speed = nextSpeed(race.speed, seconds, false);
    scored(false);
    if (button) { button.classList.add('wrong'); button.disabled = true; }
    scene.wrongs.push(p);
    renderGrid();
    cheer(false, ...riderTop(scene.riderAt.x, scene.riderAt.y));
    feedback(`${formatPoint(p)} is ${inView(p) ? 'marked with an ✕' : 'off the screen'}. ${pointTip(s, p)}${s.kind === 'trick' ? ' No trick this time.' : ''}`, 'bad');
    drawHud();
    if (!button) el.typeX.select();
    return;
  }
  if (button) button.classList.add('right');
  if (race.firstTry) { race.clean++; race.speed = nextSpeed(race.speed, seconds, true); }
  race.topSpeed = Math.max(race.topSpeed, race.speed);
  const trick = race.firstTry ? scored(true) : null;
  drawHud();
  if (s.kind === 'dropin') {
    race.started = true;
    cheer(true, ...riderTop(scene.riderAt.x, scene.riderAt.y));
    banner('Drop in!');
    race.i++;
    promptRace();
    return;
  }
  // ride from where the rider is to this spot; the camera moves ahead so the next spot is in view
  game.busy = true;
  const from = scene.riderAt, nextSpot = race.spots[race.i + 1] || s;
  const camTo = clampCam(nextSpot.y - 1);
  let path;
  const side = Math.sign(s.x);
  if (s.kind === 'trick' && trick) path = [from, { x: side * LIP_X, y: s.y + 1.2 }, { ...s, air: true }, { x: side * 5, y: s.y - 1.2, air: true }];
  else if (s.kind === 'trick') path = [from, { x: side * 5, y: s.y }];   // missed: ride the wall, no air
  else path = [from, s];
  ride(path, rideSeconds(race.speed), [view.camY, camTo], trick, () => {
    if (s.kind === 'trick') banner(trick ? `${trick.name}!` : 'No trick', !trick);
    else if (s.kind === 'finish') banner('Finish!');
    cheer(true, ...riderTop(scene.riderAt.x, scene.riderAt.y));
    game.busy = false;
    race.i++;
    if (race.i >= RACE_SPOTS) finishRace(); else promptRace();
  });
}

function finishRace() {
  const race = game.race;
  race.finished = true;
  drawHud();
  el.endTitle.textContent = `Finished in ${formatClock(race.elapsed)}`;
  el.endText.textContent = `Right on the first try: ${race.clean} of ${RACE_SPOTS} spots. Top speed: ${SPEEDS[race.topSpeed - 1]}.`
    + (game.best ? ` Best streak: ${game.best}, good for a ${trickFor(game.best).name}.` : '');
  el.nextLevel.hidden = true;
  el.status.textContent = 'FINISHED';
  show(el.endPanel);
  el.again.focus();
}

el.typed.addEventListener('submit', e => {
  e.preventDefault();
  if (game.kind !== 'race' || game.busy) return;
  const x = readInt(el.typeX.value), y = readInt(el.typeY.value);
  if (x === null || y === null) {
    el.typeError.textContent = 'Type a whole number in each box, like 7 or −3.';
    (x === null ? el.typeX : el.typeY).focus();
    return;
  }
  el.typeError.textContent = '';
  answerRace({ x, y }, null);
});
for (const input of [el.typeX, el.typeY]) input.addEventListener('input', () => { el.typeError.textContent = ''; });

/* ---------- Flow ---------- */
function pick(idx) {
  if (game.busy || !game.round || el.playPanel.hidden) return;
  const button = el.answers.children[idx];
  if (!button || button.disabled || button.classList.contains('right') || !el.next.hidden) return;
  if (game.kind === 'move') pickMove(idx, button);
  else if (game.kind === 'name') pickName(idx, button);
}

function startRound() {
  game.misses = 0;
  game.busy = false;
  clearTimeout(bannerTimer);
  el.banner.hidden = true;
  el.next.hidden = true;
  feedback('');
  el.typed.hidden = true;
  el.answers.hidden = false;
  el.levelLabel.textContent = game.level === 1 ? 'LEVEL 1 · THE NUMBER LINE' : 'LEVEL 2 · MAP THE PIPE';
  if (game.level === 1) startMoveRound(); else startNameRound();
  el.status.textContent = `ROUND ${game.i + 1} OF ${ROUNDS}`;
  drawDots();
}

function startLevel(level) {
  Object.assign(game, { level, i: 0, results: [], streak: 0, best: 0, race: null, busy: false });
  drawStreak();
  show(el.playPanel);
  el.hud.hidden = level !== 3;
  el.rounds.hidden = level === 3;
  if (level === 3) {
    el.levelLabel.textContent = 'LEVEL 3 · RACE';
    el.next.hidden = true;
    el.banner.hidden = true;
    startRace();
  } else startRound();
  el.answers.querySelector('button')?.focus();
}

function nextRound() {
  if (game.i + 1 < ROUNDS) {
    game.i++;
    startRound();
    el.answers.querySelector('button')?.focus();
    return;
  }
  const clean = game.results.filter(r => r === 'clean').length;
  el.endTitle.textContent = `Level ${game.level} complete`;
  el.endText.textContent = `Right on the first try: ${clean} of ${ROUNDS}. `
    + (clean >= 8 ? 'Smooth riding.' : clean >= 5 ? 'Solid run. Another lap will make it smoother.' : 'Keep practicing. Each lap gets easier.')
    + (game.best ? ` Best streak: ${game.best}, good for a ${trickFor(game.best).name}.` : '');
  el.nextLevel.hidden = false;
  el.nextLevel.textContent = game.level === 1 ? 'Level 2 →' : 'Try the race →';
  el.status.textContent = 'DONE';
  show(el.endPanel);
  el.nextLevel.focus();
}

function toStart() {
  game.round = null;
  game.race = null;
  game.kind = null;
  show(el.startPanel);
  el.levelLabel.textContent = 'INTEGER SHREDDER';
  el.status.textContent = 'READY';
  drawEndView(el.art);
}

el.sound.addEventListener('click', () => {
  audio.on = !audio.on;
  try { localStorage.setItem('integer-shredder-sound', audio.on ? 'on' : 'off'); } catch { /* storage may be unavailable */ }
  drawSoundButton();
});
drawSoundButton();
el.start.addEventListener('click', () => startLevel(Number(document.querySelector('input[name=level]:checked').value)));
el.next.addEventListener('click', nextRound);
el.quit.addEventListener('click', toStart);
el.change.addEventListener('click', toStart);
el.again.addEventListener('click', () => startLevel(game.level));
el.nextLevel.addEventListener('click', () => startLevel(game.level + 1));

document.addEventListener('keydown', e => {
  if (el.playPanel.hidden || e.altKey || e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT') return;
  if (/^[1-4]$/.test(e.key) && !el.answers.hidden) {
    const idx = Number(e.key) - 1, button = el.answers.children[idx];
    if (button && !button.disabled) button.click();
  }
});

toStart();
