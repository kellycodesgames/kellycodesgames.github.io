// Integer Shredder page: draws the pipe from art.js, runs rounds from rules.js, and connects the controls.
import {
  ROUNDS, PIPE_MAX, GRID_X, GRID_Y, formatInt, formatPoint, landing, isOverLip, explainMove, moveStage, makeMoveRound,
  gridStage, makeNameRound, makeRunRound, runMistake, RUN_NAMES, MISTAKE_TIPS, trickFor, zone,
} from './rules.js';
import {
  svg, drawEndView, endTarget, endX, endY, endTilt, rider, place, pose,
  drawGridView, P, unitPx, Y_NEAR, marker, label, trickSpot, wrongSpot, drawMap, mapDot,
} from './art.js';

const $ = id => document.getElementById(id);
const el = {
  art: $('pipe-art'), banner: $('banner'), levelLabel: $('level-label'), status: $('round-status'),
  startPanel: $('start-panel'), playPanel: $('play-panel'), endPanel: $('end-panel'), start: $('start'),
  eyebrow: $('play-eyebrow'), title: $('play-title'), prompt: $('prompt'), answers: $('answers'), gateList: $('gate-list'),
  feedback: $('feedback'), streak: $('streak'), next: $('next'), ride: $('ride'), dots: $('dots'), keys: $('keys-hint'), quit: $('quit'),
  endTitle: $('end-title'), endText: $('end-text'), nextLevel: $('next-level'), again: $('again'), change: $('change'),
};

// ?seed=N makes the rounds repeatable (used by the automated browser checks).
const params = new URLSearchParams(location.search);
let rng = Math.random;
if (params.has('seed')) {
  let s = Number(params.get('seed')) >>> 0;
  rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const reducedMotion = () => params.has('checks') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = n => (n < 0 ? '−' + -n : String(n));

const game = { level: 1, i: 0, results: [], misses: 0, streak: 0, best: 0, busy: false, round: null, kind: null, gateIndex: 0, cursor: { x: 0, y: 0 } };
let scene = {}, bannerTimer = 0, wrongTimer = 0;
window.__shred = game; // lets the browser checks read the current round

/* ---------- Panels ---------- */
function show(panel) {
  for (const p of [el.startPanel, el.playPanel, el.endPanel]) p.hidden = p !== panel;
}
function banner(text, bad = false) {
  clearTimeout(bannerTimer);
  el.banner.textContent = text;
  el.banner.className = bad ? 'banner bad' : 'banner';
  el.banner.hidden = false;
  bannerTimer = setTimeout(() => { el.banner.hidden = true; }, 1400);
}
function feedback(html, tone = '') {
  el.feedback.innerHTML = html;
  el.feedback.className = `feedback ${tone}`;
}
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
function answerButtons(choices, labelOf) {
  el.answers.className = choices.length === 4 ? 'answers four' : 'answers';
  el.answers.hidden = false;
  el.answers.replaceChildren(...choices.map((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'answer';
    b.textContent = labelOf(c);
    b.setAttribute('aria-keyshortcuts', String(idx + 1));
    b.addEventListener('click', () => pick(idx));
    return b;
  }));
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

/* ---------- Level 1: the number line ---------- */
function placeEnd(x) { place(scene.rider, endX(x), endY(x), endTilt(x)); }

function startMoveRound() {
  const stage = moveStage(game.i);
  const r = game.round = makeMoveRound(rng, stage);
  game.kind = 'move';
  const layer = drawEndView(el.art);
  endTarget(layer, r.target);
  scene = { rider: rider(layer) };
  placeEnd(r.start);
  el.art.setAttribute('aria-label', `Halfpipe seen from the end, numbered from −${PIPE_MAX} to +${PIPE_MAX}. The rider is at ${num(r.start)}. The trick mark is at ${num(r.target)}.`);
  el.eyebrow.textContent = `LEVEL 1 · TRICK ${game.i + 1} OF ${ROUNDS}`;
  el.title.textContent = 'Land on the glowing mark';
  el.prompt.innerHTML = `You're at <b>${formatInt(r.start)}</b>. Which move lands you on <b>${formatInt(r.target)}</b>?`
    + (r.tricky ? '<br><small class="note">Careful: two signs together. Minus a minus is a plus.</small>' : '');
  answerButtons(r.choices, c => c.label);
  el.keys.innerHTML = 'Tap a move or press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>';
}

function jump(from, to, done, trick = null) {
  const dist = Math.abs(to - from), height = Math.max(trick ? 120 + trick.spin / 6 : 0, 50 + 13 * dist);
  const y0 = endY(from), y1 = endY(to);
  animate(600 + 45 * dist + (trick ? trick.spin * 0.9 : 0), t => {
    const e = ease(t), x = from + (to - from) * e;
    const y = y0 + (y1 - y0) * e - height * 4 * t * (1 - t);
    place(scene.rider, endX(x), y, endTilt(from) * (1 - e) + endTilt(to) * e);
    pose(scene.rider, trick ? trick.spin * e : 0, !!trick?.grab && t > 0.25 && t < 0.75, t > 0.05 && t < 0.95);
  }, () => { pose(scene.rider); done(); });
}

function pickMove(idx, button) {
  const r = game.round, choice = r.choices[idx], end = landing(r.start, choice.value), right = idx === r.answer;
  const over = isOverLip(end), stop = Math.max(-PIPE_MAX, Math.min(PIPE_MAX, end));
  game.busy = true;
  const trick = scored(right);
  jump(r.start, stop, () => {
    const sentence = explainMove(r.start, choice.value, r.tricky);
    if (right) {
      button.classList.add('right');
      banner(`${trick.name}!`);
      feedback(`<strong>Landed it!</strong> ${sentence}`, 'good');
      game.busy = false;
      finishRound();
      return;
    }
    game.misses++;
    button.classList.add('wrong');
    button.disabled = true;
    banner(over ? 'Over the lip!' : 'Missed the mark', true);
    feedback(over
      ? `${sentence}. That's past the lip at ${formatInt(Math.sign(end) * PIPE_MAX)}. Try another move.`
      : `${sentence}. That lands on ${formatInt(end)}, not ${formatInt(r.target)}. Try another move.`, 'bad');
    setTimeout(() => jump(stop, r.start, () => { game.busy = false; }), reducedMotion() ? 0 : 700);
  }, right ? trick : null);
}

/* ---------- Level 2: map the pipe ---------- */
const where = p => (zone(p) === 'air' ? ' (in the air)' : zone(p) === 'wall' ? ' (up the wall)' : '');
const describe = p => `${Math.abs(p.x)} to the ${p.x < 0 ? 'left' : 'right'}${where(p)}, ${Math.abs(p.y)} ${p.y < 0 ? 'downhill' : 'uphill'}`;
const START = { x: 0, y: Y_NEAR };
function placeGrid(x, y, lift = 0) { place(scene.rider, ...P(x, y, lift), 0, Math.max(0.4, unitPx(y) / 46)); }

function gridScene() {
  const { cells, layer } = drawGridView(el.art);
  const map = drawMap(el.art);
  scene = { cells, layer, map, rider: null, temp: svg('g', {}, layer) };
  scene.rider = rider(svg('g', {}, el.art));
  placeGrid(START.x, START.y);
  mapDot(map, 0, GRID_Y, 'rider');
}

function startGridRound() {
  const stage = gridStage(game.i);
  gridScene();
  el.eyebrow.textContent = `LEVEL 2 · ROUND ${game.i + 1} OF ${ROUNDS}`;
  if (game.i % 2 === 0) {
    const r = game.round = makeNameRound(rng, stage);
    game.kind = 'name';
    trickSpot(scene.layer, r.point.x, r.point.y);
    mapDot(scene.map, r.point.x, r.point.y, 'spot');
    el.title.textContent = "Where's the trick spot?";
    el.prompt.innerHTML = 'Pick the coordinates of the glowing spot. <strong>x</strong> goes across the pipe and on into the air, <strong>y</strong> goes along it (plus is uphill, toward you).';
    answerButtons(r.choices, formatPoint);
    el.gateList.hidden = true;
    el.keys.innerHTML = 'Tap an answer or press <kbd>1</kbd> to <kbd>4</kbd>';
    el.art.setAttribute('aria-label', 'Halfpipe with a coordinate grid on the snow and in the air past each lip. A trick spot is glowing.');
  } else {
    const r = game.round = makeRunRound(rng, stage);
    game.kind = 'run';
    game.gateIndex = 0;
    game.cursor = { x: 0, y: 0 };
    el.title.textContent = 'Plot your run';
    el.prompt.innerHTML = 'Tap to set each point in order. Tricks go in the <strong>air</strong>, past the lip (x bigger than 8 or smaller than −8).';
    el.answers.hidden = true;
    el.gateList.hidden = false;
    drawPointList();
    el.art.classList.add('picking');
    el.keys.innerHTML = 'Tap the pipe, or move with <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> and press <kbd>Enter</kbd>';
    el.art.setAttribute('aria-label', 'Halfpipe with a coordinate grid on the snow and in the air past each lip. Tap a point to set it.');
  }
}

function drawPointList() {
  const { points } = game.round;
  el.gateList.replaceChildren(...points.map((p, i) => {
    const li = document.createElement('li');
    const done = i < game.gateIndex, now = i === game.gateIndex;
    li.className = `${done ? 'done' : now ? 'now' : ''} kind-${p.kind}`;
    li.innerHTML = `${done ? '✓ ' : ''}${RUN_NAMES[p.kind]} ${formatPoint(p)}<small>${done ? 'set' : now ? (p.kind === 'trick' ? 'tap the air' : 'tap to set') : ''}</small>`;
    return li;
  }));
}

function pickName(idx, button) {
  const r = game.round, choice = r.choices[idx];
  if (idx === r.answer) {
    button.classList.add('right');
    game.busy = true;
    const trick = scored(true);
    ride([START, r.point], () => hop(r.point, trick, () => {
      game.busy = false;
      banner(`${trick.name}!`);
      feedback(`<strong>Trick landed!</strong> ${formatPoint(r.point)} is ${describe(r.point)}.`, 'good');
      finishRound();
    }));
    return;
  }
  game.misses++;
  scored(false);
  button.classList.add('wrong');
  button.disabled = true;
  wrongSpot(scene.layer, choice.x, choice.y, formatPoint(choice));
  mapDot(scene.map, choice.x, choice.y, 'wrong');
  feedback(`${formatPoint(choice)} is over there, marked with an ✕. ${MISTAKE_TIPS[runMistake(r.point, choice)]}`, 'bad');
}

function placePoint(x, y) {
  const pts = game.round?.points;
  if (game.kind !== 'run' || game.busy || game.gateIndex >= pts.length) return;
  const want = pts[game.gateIndex], got = { x, y };
  clearTimeout(wrongTimer);
  scene.temp.replaceChildren();
  const mistake = runMistake(want, got);
  if (mistake) {
    game.misses++;
    scored(false);
    wrongSpot(scene.temp, x, y, formatPoint(got));
    feedback(`That spot is ${formatPoint(got)}, not ${formatPoint(want)}. ${MISTAKE_TIPS[mistake]}`, 'bad');
    wrongTimer = setTimeout(() => scene.temp.replaceChildren(), 1800);
    return;
  }
  scored(true);
  marker(scene.layer, x, y, want.kind);
  label(scene.layer, x, y, formatPoint(got), want.kind === 'trick' ? '#9a4a22' : '#1d3346', -30);
  scene.layer.append(scene.temp);
  mapDot(scene.map, x, y, want.kind);
  game.gateIndex++;
  drawPointList();
  if (game.gateIndex < pts.length) {
    feedback(`${RUN_NAMES[want.kind]} set at ${formatPoint(got)}: ${describe(got)}.`, 'good');
    return;
  }
  el.art.classList.remove('picking');
  setCursor(null);
  feedback(`Every point is set. Your trick will be a <strong>${trickFor(game.streak).name}</strong>. Ride the run!`, 'good');
  el.ride.hidden = false;
  el.ride.focus();
}

function rideRun() {
  el.ride.hidden = true;
  game.busy = true;
  const trick = trickFor(Math.max(1, game.streak));
  ride([START, ...game.round.points], () => {
    game.busy = false;
    const word = game.misses ? 'Nice run!' : 'Clean run!';
    banner(`${trick.name}!`);
    feedback(`<strong>${word}</strong> ${trick.name} off the ${game.round.points.filter(p => p.kind === 'trick').length > 1 ? 'walls' : 'wall'}.`, 'good');
    finishRound();
  }, trick);
}

// Ride through a list of grid points at a steady speed. Between a take-off and a landing the rider is
// in the air and does the trick: the spin builds across the whole jump, and grabs happen at the top.
function ride(points, done, trick = null) {
  const legs = points.slice(1).map((p, i) => ({ a: points[i], b: p, len: Math.hypot(p.x - points[i].x, p.y - points[i].y) }));
  let at = 0;
  for (const l of legs) { l.start = at; at += l.len; }
  const total = at;
  const jumps = [];
  points.forEach((p, k) => { if (p.kind === 'trick') jumps.push({ from: legs[k - 1].start, to: legs[k].start + legs[k].len }); });
  animate(500 + total * 150 + jumps.length * (trick ? trick.spin * 0.6 : 0), t => {
    const d = ease(t) * total;
    const l = legs.find(leg => d <= leg.start + leg.len) || legs[legs.length - 1];
    const k = l.len ? Math.min(1, (d - l.start) / l.len) : 1;
    placeGrid(l.a.x + (l.b.x - l.a.x) * k, l.a.y + (l.b.y - l.a.y) * k);
    const j = jumps.find(jj => d > jj.from && d < jj.to);
    if (j && trick) { const f = (d - j.from) / (j.to - j.from); pose(scene.rider, trick.spin * f, trick.grab && f > 0.3 && f < 0.7, true); }
    else pose(scene.rider);
  }, () => { pose(scene.rider); done(); });
}

// A trick in place: hop up off the spot, spin and grab, and land.
function hop(p, trick, done) {
  const height = zone(p) === 'air' ? 2.5 : 3.5;
  animate(700 + trick.spin * 0.9, t => {
    placeGrid(p.x, p.y, height * 4 * t * (1 - t));
    pose(scene.rider, trick.spin * ease(t), trick.grab && t > 0.25 && t < 0.75, t > 0.05 && t < 0.95);
  }, () => { pose(scene.rider); done(); });
}

function setCursor(p) {
  el.art.querySelectorAll('.cell.cursor').forEach(c => c.classList.remove('cursor'));
  if (p) el.art.querySelector(`.cell[data-x="${p.x}"][data-y="${p.y}"]`)?.classList.add('cursor');
}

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
  clearTimeout(wrongTimer);
  clearTimeout(bannerTimer);
  el.banner.hidden = true;
  el.art.classList.remove('picking');
  el.next.hidden = true;
  el.ride.hidden = true;
  feedback('');
  el.gateList.hidden = true;
  el.answers.hidden = false;
  el.levelLabel.textContent = game.level === 1 ? 'LEVEL 1 · THE NUMBER LINE' : 'LEVEL 2 · MAP THE PIPE';
  if (game.level === 1) startMoveRound(); else startGridRound();
  el.status.textContent = `${game.level === 1 ? 'TRICK' : 'ROUND'} ${game.i + 1} OF ${ROUNDS}`;
  drawDots();
}

function startLevel(level) {
  Object.assign(game, { level, i: 0, results: [], streak: 0, best: 0 });
  drawStreak();
  show(el.playPanel);
  startRound();
  el.answers.querySelector('button')?.focus();
}

function nextRound() {
  if (game.i + 1 < ROUNDS) {
    game.i++;
    startRound();
    (game.kind === 'run' ? el.art : el.answers.querySelector('button'))?.focus?.();
    return;
  }
  const clean = game.results.filter(r => r === 'clean').length;
  el.endTitle.textContent = `Level ${game.level} complete`;
  el.endText.textContent = `Right on the first try: ${clean} of ${ROUNDS}. `
    + (clean >= 8 ? 'Smooth riding.' : clean >= 5 ? 'Solid run. Another lap will make it smoother.' : 'Keep practicing. Each lap gets easier.')
    + (game.best ? ` Best streak: ${game.best}, good for a ${trickFor(game.best).name}.` : '');
  el.nextLevel.hidden = game.level !== 1;
  el.status.textContent = 'DONE';
  show(el.endPanel);
  (game.level === 1 ? el.nextLevel : el.again).focus();
}

function toStart() {
  game.round = null;
  show(el.startPanel);
  el.levelLabel.textContent = 'INTEGER SHREDDER';
  el.status.textContent = 'READY';
  drawEndView(el.art);
}

el.start.addEventListener('click', () => startLevel(Number(document.querySelector('input[name=level]:checked').value)));
el.next.addEventListener('click', nextRound);
el.ride.addEventListener('click', rideRun);
el.quit.addEventListener('click', toStart);
el.change.addEventListener('click', toStart);
el.again.addEventListener('click', () => startLevel(game.level));
el.nextLevel.addEventListener('click', () => startLevel(2));
el.art.addEventListener('click', e => {
  const cell = e.target.closest?.('.cell');
  if (cell && el.art.classList.contains('picking')) placePoint(Number(cell.dataset.x), Number(cell.dataset.y));
});

document.addEventListener('keydown', e => {
  if (el.playPanel.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  if (/^[1-4]$/.test(e.key) && game.kind !== 'run') { pick(Number(e.key) - 1); return; }
  if (game.kind === 'run' && el.art.classList.contains('picking')) {
    const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (moves[e.key]) {
      e.preventDefault();
      const c = game.cursor;
      c.x = Math.max(-GRID_X, Math.min(GRID_X, c.x + moves[e.key][0]));
      c.y = Math.max(-GRID_Y, Math.min(GRID_Y, c.y + moves[e.key][1]));
      setCursor(c);
      feedback(`Cursor at ${formatPoint(c)}${where(c)}. Press Enter to set the point here.`);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      placePoint(game.cursor.x, game.cursor.y);
    }
  }
});

el.art.setAttribute('tabindex', '0');
toStart();
