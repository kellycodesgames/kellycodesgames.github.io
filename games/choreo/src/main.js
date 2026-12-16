// Choreo page: connects the round (round.js) to the controls and drawings (art.js).
import { SPIN_LEVELS, DIRECTIONS, directionsFor, facingAt, formatTurn, newProgress, isLevelOpen, finishLevel } from './spins.js';
import { createRound, setTurn, setStart, skate, current, answer, hintFor, HINT_COUNT, showAnswer } from './round.js';
import { drawRink, drawCloseupAt } from './art.js';
import { createTwizzlesUI } from './twizzle-ui.js';
import { createJumpsUI } from './jump-ui.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const random = params.has('seed') ? seeded(Number(params.get('seed')) || 1) : Math.random;
const progress = newProgress(); // in memory: each visit starts fresh
if (params.has('unlock')) SPIN_LEVELS.forEach(l => l.level < 4 && finishLevel(progress, l.level));
const still = matchMedia('(prefers-reduced-motion: reduce)');

let r, level = 1, costume = 'dress', hints = 0;

const known = () => [...r.shownSpins, ...r.solved, ...r.shown].sort((a, b) => a - b);
const latest = () => (known().length ? Math.max(...known()) : 0);

// ---------- skater turning ----------
// One angle drives both the rink and the close-up: compass degrees (0 = N, 90 = E), counted
// upward without wrapping, so it always equals start + spins × turn exactly.
let angle = 0, shownSpin = 0, anim = null;
const ease = t => 1 - (1 - t) ** 3;
const easeInOut = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function paint(spinLabel = shownSpin) {
  const g = $('skater-turn');
  if (g) g.setAttribute('transform', `rotate(${angle})`);
  const facing = ((angle % 360) + 360) % 360;
  $('closeup-art').innerHTML = drawCloseupAt(costume, facing);
  $('closeup').dataset.angle = String(angle);
  $('closeup').dataset.facing = DIRECTIONS[Math.round(facing / 45) % 8];
  const at = DIRECTIONS[Math.round(facing / 45) % 8];
  $('closeup-text').innerHTML = spinLabel === 0 ? `Ready · facing <b>${r.start}</b>`
    : anim ? `Spin ${spinLabel} …` : `Spin ${spinLabel} · facing <b>${at}</b>`;
}
function announce() {
  $('rink-text').textContent = shownSpin === 0 ? `The skater starts facing ${r.start}.`
    : `After spin ${shownSpin} the skater faces ${facingAt(r, shownSpin)}.`;
}
function resetSkater() {
  if (anim) cancelAnimationFrame(anim.raf);
  anim = null; shownSpin = 0;
  angle = DIRECTIONS.indexOf(r.start) * 45;
}
// Jump an unfinished turn to its end (e.g. the student answers while the skater is still spinning).
function finishTurn() {
  if (!anim) return;
  cancelAnimationFrame(anim.raf);
  angle = anim.to; shownSpin = anim.toSpin; anim = null;
  paint(); announce();
}
// Turn from the spin on show to spin n: exactly (n − shown) × the turn, always clockwise.
// Up to 4 spins play one at a time; more play as one fast spin while the counter ticks up.
function spinTo(n) {
  finishTurn();
  const steps = n - shownSpin, per = r.turn * 45, from = angle, fromSpin = shownSpin;
  if (steps <= 0) return;
  const to = from + steps * per;
  if (still.matches) { angle = to; shownSpin = n; paint(); announce(); return; }
  const each = Math.min(1100, 420 + per * 0.9), pause = 220;
  const duration = steps <= 4 ? steps * (each + pause) : Math.min(4500, 1500 + steps * 40);
  const t0 = performance.now();
  anim = { to, toSpin: n, raf: 0 };
  const tick = now => {
    const e = now - t0;
    let done; // spins completed so far (can be fractional)
    if (steps <= 4) {
      const k = Math.min(steps - 1, Math.floor(e / (each + pause)));
      done = Math.min(steps, k + ease(Math.min(1, (e - k * (each + pause)) / each)));
    } else {
      done = steps * easeInOut(Math.min(1, e / duration));
    }
    if (e >= duration) { anim = null; angle = to; shownSpin = n; paint(); announce(); return; }
    angle = from + done * per;
    paint(fromSpin + Math.max(1, Math.min(steps, Math.ceil(done - 1e-9))));
    anim.raf = requestAnimationFrame(tick);
  };
  anim.raf = requestAnimationFrame(tick);
}

function drawPie() {
  // The turn as a slice of a circle, starting at N and going clockwise; whole turns fill it.
  const whole = Math.floor(r.turn / 8), part = r.turn % 8, R = 18;
  const end = part / 8 * 2 * Math.PI;
  const x = (R * Math.sin(end)).toFixed(2), y = (-R * Math.cos(end)).toFixed(2);
  const slice = part ? `<path class="pie-slice" d="M0 0 L0 ${-R} A ${R} ${R} 0 ${part > 4 ? 1 : 0} 1 ${x} ${y} Z"/>` : '';
  $('turn-pie').innerHTML = `<circle class="pie-base${whole ? ' full' : ''}" r="${R}"/>${slice}
    ${whole > 1 ? `<text class="pie-count" y="5">×${whole}</text>` : ''}`;
}

// ---------- drawing ----------
function drawRinkNow() {
  $('rink').innerHTML = drawRink(r, r.stage === 'make' ? [] : known());
  paint();
}

function drawProgram() {
  const list = $('program');
  if (r.stage === 'make') {
    list.innerHTML = `<li class="start"><b>${r.start}</b><span>start</span></li><li class="gap" aria-hidden="true">→</li>
      <li class="target"><b>?</b><span>turn ${formatTurn(r.turn)}</span></li>`;
    $('program-title').textContent = `PROGRAM · LEVEL ${level}`;
    return;
  }
  const have = new Set(known()), last = latest(), now = current(r);
  const order = [1, 2, 3, 4, 5, 6, null, 10, null, r.targets[3]];
  list.innerHTML = order.map(n => {
    if (n === null) return '<li class="gap" aria-hidden="true">…</li>';
    if (have.has(n)) {
      const cls = ['known', n === last ? 'latest' : '', r.shown.includes(n) ? 'shown' : ''].join(' ').trim();
      return `<li class="${cls}"><b>${facingAt(r, n)}</b><span>spin ${n}</span></li>`;
    }
    return `<li class="target${n === now ? ' now' : ''}"><b>?</b><span>spin ${n}</span></li>`;
  }).join('');
  $('program-title').textContent = `PROGRAM · LEVEL ${level} · each spin turns ${formatTurn(r.turn)}`;
}

function drawControls() {
  const L = SPIN_LEVELS[level - 1];
  $('levels').innerHTML = SPIN_LEVELS.map(l => {
    const open = isLevelOpen(progress, l.level);
    const done = progress.finished.has(l.level);
    return `<button type="button" data-level="${l.level}" aria-pressed="${l.level === level}" ${open ? '' : 'disabled title="Finish the level before to unlock"'} class="${done ? 'finished' : ''}">Level ${l.level}</button>`;
  }).join('');
  $('level-name').textContent = L.name;
  $('turn-value').textContent = formatTurn(r.turn);
  drawPie();
  $('start-value').textContent = r.start;
  const one = L.turns.length === 1;
  $('turn-down').disabled = one; $('turn-up').disabled = one;

  $('make').hidden = r.stage !== 'make';
  $('predict').hidden = r.stage !== 'predict' || r.done;
  $('done').hidden = !r.done;

  const allowed = directionsFor(level);
  for (const b of $('compass').querySelectorAll('button')) b.disabled = !allowed.includes(b.dataset.dir);

  const now = current(r);
  if (now != null) {
    $('ask').textContent = `Which way does the skater face after spin ${now}?`;
    $('steps').innerHTML = r.targets.map((n, i) =>
      `<li class="${r.shown.includes(n) ? 'shown' : i < r.next ? 'done' : i === r.next ? 'now' : ''}">${n}</li>`).join('');
    $('show-me').hidden = hints < HINT_COUNT;
    $('hint').disabled = hints >= HINT_COUNT;
  }
  if (r.done) drawDone();
}

function drawDone() {
  const far = r.targets[3];
  const last = level === SPIN_LEVELS.length;
  if (r.earned) {
    $('done-title').textContent = last ? 'Every spin level done!' : 'Clean program!';
    $('done-text').textContent = last
      ? `You predicted spin ${far} yourself, even with turns bigger than a full circle.`
      : `You predicted spin ${far} yourself. Level ${level + 1} is open.`;
  } else {
    $('done-title').textContent = 'Program finished';
    $('done-text').textContent = `Spin ${far} was shown this time. Skate another and predict the far spin yourself to open the next level.`;
  }
  $('next-level').hidden = !r.earned || last;
  if (!$('next-level').hidden) $('next-level').textContent = `Try level ${level + 1}`;
}

function drawAll() { drawRinkNow(); drawProgram(); drawControls(); }

function say(text, tone = '') { $('feedback').textContent = text; $('feedback').className = `feedback ${tone}`; }
function resetHints() { hints = 0; $('hint-text').hidden = true; $('hint-text').textContent = ''; }

// ---------- flow ----------
function newRound(atLevel = level) {
  level = atLevel;
  r = createRound({ level, random });
  resetSkater();
  resetHints(); say('');
  drawAll(); announce();
}

function changeDial(fn, by) {
  fn(r, by);
  resetSkater();
  drawAll(); announce();
}

function doSkate() {
  skate(r);
  drawAll();
  // Spins 1–4 play one after another; the program and questions are ready straight away.
  spinTo(4);
}

function pick(dir) {
  const n = current(r);
  if (n == null) return;
  const res = answer(r, dir);
  say(res.message, res.correct ? 'good' : 'bad');
  if (!res.correct) return;
  resetHints();
  if (r.done && r.earned) finishLevel(progress, level);
  finishTurn();
  drawRinkNow();
  spinTo(n);
  drawProgram(); drawControls();
}

// ---------- wiring ----------
$('turn-down').onclick = () => changeDial(setTurn, -1);
$('turn-up').onclick = () => changeDial(setTurn, +1);
$('start-down').onclick = () => changeDial(setStart, -1);
$('start-up').onclick = () => changeDial(setStart, +1);
$('skate').onclick = doSkate;
$('surprise').onclick = () => {
  const turns = SPIN_LEVELS[level - 1].turns, dirs = directionsFor(level);
  const t = Math.floor(random() * turns.length), s = Math.floor(random() * dirs.length);
  setTurn(r, t); setStart(r, s);
  changeDial(() => {}, 0);
};
$('levels').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const m = activeMove();
  if (m) m.pickLevel(Number(b.dataset.level)); else newRound(Number(b.dataset.level));
};
// Switch between moves. Each move keeps its own levels and progress.
const activeMove = () => (tw.active ? tw : jp.active ? jp : null);
$('moves').onclick = e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  for (const x of $('moves').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
  resetSkater();
  tw.close(); jp.close();
  if (b.dataset.move === 'spins') { newRound(level); return; }
  $('make').hidden = true; $('predict').hidden = true;
  (b.dataset.move === 'twizzles' ? tw : jp).open();
};
$('compass').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) pick(b.dataset.dir); };
$('hint').onclick = () => {
  if (hints >= HINT_COUNT) return;
  hints += 1;
  $('hint-text').textContent = hintFor(r, hints);
  $('hint-text').hidden = false;
  drawControls();
};
$('show-me').onclick = () => {
  const n = current(r);
  const res = showAnswer(r);
  if (!res) return;
  say(`Spin ${res.spin} faces ${res.facing}. ${res.working}`, '');
  resetHints();
  finishTurn(); drawRinkNow(); spinTo(n);
  drawProgram(); drawControls();
};
$('next-level').onclick = () => (activeMove() ? activeMove().nextLevel() : newRound(level + 1));
$('again').onclick = () => (activeMove() ? activeMove().again() : newRound(level));
$('costume').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  costume = b.dataset.costume;
  for (const x of $('costume').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
  $('closeup').dataset.costume = costume;
  if (activeMove()) activeMove().repaint(); else if (!anim) paint();
};

const tw = createTwizzlesUI({ $, random, still, getCostume: () => costume, unlock: params.has('unlock') });
const jp = createJumpsUI({ $, random, still, getCostume: () => costume, unlock: params.has('unlock') });
newRound(1);

// For the browser checks.
window.choreo = { round: () => r, answerFor: x => facingAt(x, current(x)), angle: () => angle, moving: () => !!anim, tw: tw.hooks, jp: jp.hooks, pg: jp.programHooks };
