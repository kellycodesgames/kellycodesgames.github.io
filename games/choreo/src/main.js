// Choreo page: connects the round (round.js) to the controls and drawings (art.js).
import { SPIN_LEVELS, DIRECTIONS, directionsFor, facingAt, formatTurn, newProgress, isLevelOpen, finishLevel } from './spins.js';
import { createRound, setTurn, setStart, skate, current, answer, hintFor, HINT_COUNT, showAnswer } from './round.js';
import { drawRink, drawCloseup } from './art.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const random = params.has('seed') ? seeded(Number(params.get('seed')) || 1) : Math.random;
const progress = newProgress(); // in memory: each visit starts fresh
if (params.has('unlock')) SPIN_LEVELS.forEach(l => l.level < 4 && finishLevel(progress, l.level));
const still = matchMedia('(prefers-reduced-motion: reduce)');

let r, level = 1, costume = 'dress', hints = 0, angle = null, timers = [];

const known = () => [...r.shownSpins, ...r.solved, ...r.shown].sort((a, b) => a - b);
const latest = () => (known().length ? Math.max(...known()) : 0);

// ---------- skater turning ----------
function clearTimers() { timers.forEach(clearTimeout); timers = []; $('closeup').classList.remove('spinning'); }
function turnSkaterTo(n, { animate = true } = {}) {
  const target = DIRECTIONS.indexOf(facingAt(r, n)) * 45;
  const g = $('skater-turn');
  if (angle === null || !animate) {
    angle = target;
  } else {
    // Short jumps turn the real amount; far jumps land the right way after one extra lap.
    const from = ((angle % 360) + 360) % 360;
    const steps = n - (turnSkaterTo.last ?? 0);
    angle += steps >= 1 && steps <= 4 ? r.turn * 45 * steps : ((target - from + 360) % 360) + 360;
  }
  turnSkaterTo.last = n;
  if (g) g.style.transform = `rotate(${angle}deg)`;
  $('closeup-text').innerHTML = n === 0 ? `Ready · facing <b>${r.start}</b>` : `Spin ${n} · facing <b>${facingAt(r, n)}</b>`;
  $('rink-text').textContent = n === 0 ? `The skater starts facing ${r.start}.` : `After spin ${n} the skater faces ${facingAt(r, n)}.`;
  if (animate && !still.matches) {
    $('closeup').classList.add('spinning');
    timers.push(setTimeout(() => $('closeup').classList.remove('spinning'), 650));
  }
}

// ---------- drawing ----------
function drawRinkNow() {
  $('rink').innerHTML = drawRink(r, r.stage === 'make' ? [] : known());
  const g = $('skater-turn');
  g.style.transition = 'none';
  g.style.transform = `rotate(${angle ?? 0}deg)`;
  g.getBoundingClientRect();
  g.style.transition = '';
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
  clearTimers();
  level = atLevel;
  r = createRound({ level, random });
  angle = null; turnSkaterTo.last = 0;
  resetHints(); say('');
  drawRinkNow();
  turnSkaterTo(0, { animate: false });
  drawAll();
}

function changeDial(fn, by) {
  fn(r, by);
  angle = null; turnSkaterTo.last = 0;
  turnSkaterTo(0, { animate: false });
  drawAll();
}

function doSkate() {
  skate(r);
  drawAll();
  // Spins 1–4 play one after another; the program and questions are ready straight away.
  if (still.matches) { turnSkaterTo(4, { animate: false }); return; }
  [1, 2, 3, 4].forEach((n, i) => timers.push(setTimeout(() => turnSkaterTo(n), 150 + i * 750)));
}

function pick(dir) {
  const n = current(r);
  if (n == null) return;
  const res = answer(r, dir);
  say(res.message, res.correct ? 'good' : 'bad');
  if (!res.correct) return;
  clearTimers();
  resetHints();
  if (r.done && r.earned) finishLevel(progress, level);
  drawRinkNow();
  turnSkaterTo(n);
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
$('levels').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) newRound(Number(b.dataset.level)); };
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
  drawRinkNow(); turnSkaterTo(n);
  drawProgram(); drawControls();
};
$('next-level').onclick = () => newRound(level + 1);
$('again').onclick = () => newRound(level);
$('costume').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  costume = b.dataset.costume;
  for (const x of $('costume').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
  $('closeup').dataset.costume = costume;
  $('closeup-art').innerHTML = drawCloseup(costume);
};

$('closeup-art').innerHTML = drawCloseup(costume);
newRound(1);

// For the browser checks.
window.choreo = { round: () => r, answerFor: x => facingAt(x, current(x)) };
