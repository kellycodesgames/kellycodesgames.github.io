// Prime Slalom page: draws the run from game.js and connects the controls.
import { createProgress, isUnlocked, recordResult, divisibleMessage, explainNumber, LEVEL_LABELS, NEXT_LEVEL, CRASH_AFTER, PENALTY_SECONDS, SECTIONS } from './rules.js';
import { createRun, pickLane, steer, confirmSteer, setPaused, tick, passSide, LANES, LEAD_ROWS } from './game.js';
import { svg, VIEW, DEFS, BACKDROP, flagMarkup, signMarkup, SKIER } from './art.js';

const $ = id => document.getElementById(id);
const el = {
  art: $('slope-art'), slope: $('slope'), banner: $('banner'), popup: $('popup'),
  courseLabel: $('course-label'), flagStatus: $('flag-status'),
  startPanel: $('start-panel'), runPanel: $('run-panel'), endPanel: $('end-panel'),
  start: $('start-run'), trailLabel: $('trail-label'), clock: $('clock'), penalties: $('penalties'),
  streakRow: $('streak-row'), streak: $('streak'), feedback: $('feedback'), progress: $('course-progress'),
  pause: $('pause'), restart: $('restart'), practiceHint: $('practice-hint'), blackLock: $('black-lock'),
  endTitle: $('end-title'), endText: $('end-text'), unlockNote: $('unlock-note'), review: $('review'),
  next: $('next-trail'), again: $('play-again'), change: $('change-trail'),
};

const params = new URLSearchParams(location.search);
const CHECKS = params.has('checks');                       // used only by the automated browser checks
const SPEED = CHECKS ? Number(params.get('speed')) || 1 : 1;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const progress = createProgress(); // in memory only: every visit starts fresh
let run = null, layers = null, lastFrame = 0, frame = 0, popupTimer = 0, bannerTimer = 0, crashTimer = 0, trail = [];

const SYMBOL = key => `<span class="sym ${key}" aria-hidden="true"></span>`;
const formatClock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const screenY = pos => VIEW.skierY - (pos - run.d) * VIEW.rowPx;

// ---------- Drawing ----------
function buildSlope() {
  el.art.replaceChildren();
  el.art.append(svg('defs', {}, DEFS));
  el.art.insertAdjacentHTML('beforeend', BACKDROP);
  const tracks = svg('polyline', { id: 'tracks', class: 'tracks' });
  const trees = svg('g', { id: 'trees' });
  for (let i = 0; i < 16; i++) trees.append(svg('use', { href: '#ps-tree', 'data-i': i }));
  const signs = svg('g', { id: 'signs' });
  const rows = svg('g', { id: 'rows' });
  const skier = svg('g', { id: 'skier' }, SKIER);
  el.art.append(tracks, trees, signs, rows, skier);
  return { tracks, trees, signs, rows, skier };
}

function drawCourse() {
  layers.rows.replaceChildren(); layers.signs.replaceChildren();
  run.rows.forEach((row, i) => {
    const g = svg('g', { class: `row ${i % 2 ? 'blue-row' : 'red-row'}` });
    row.numbers.forEach((n, lane) => {
      const flag = svg('g', { class: 'flag', 'data-lane': lane, role: 'button', tabindex: '0', 'aria-label': `Flag ${lane + 1}: ${n}`, transform: `translate(${LANES[lane] * VIEW.width} 0)` }, flagMarkup(n, passSide(i)));
      flag.addEventListener('click', () => choose(i, lane));
      flag.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(i, lane); } });
      g.append(flag);
    });
    row.el = g;
    layers.rows.append(g);
    if (i === 0 || run.rows[i - 1].section !== row.section) { // a trail sign where each trail begins
      const sign = svg('g', { class: 'sign' }, signMarkup(row.section));
      sign.dataset.pos = row.pos - 0.45;
      layers.signs.append(sign);
    }
  });
}

function render() {
  const w = VIEW.width;
  run.rows.forEach((row, i) => {
    const y = screenY(row.pos) - 40;
    row.el.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
    row.el.style.display = y < -140 || y > VIEW.height + 40 ? 'none' : '';
    row.el.classList.toggle('next', i === run.next && !run.over);
    if (i === run.next && !run.over) row.el.querySelectorAll('.flag').forEach(f => f.classList.toggle('picked', Number(f.dataset.lane) === run.target));
  });
  for (const sign of layers.signs.children) sign.setAttribute('transform', `translate(96 ${screenY(Number(sign.dataset.pos)).toFixed(1)})`);
  placeTrees(run.d);
  // Ski tracks behind the skier show the carving line.
  layers.tracks.setAttribute('points', trail.map(([d, x]) => `${(x * w).toFixed(1)},${(VIEW.skierY + 46 + (run.d - d) * VIEW.rowPx).toFixed(1)}`).join(' '));
  const lean = reducedMotion() ? 0 : Math.max(-24, Math.min(24, (run.leanX ?? 0) * 260));
  layers.skier.setAttribute('transform', `translate(${(run.x * w).toFixed(1)} ${VIEW.skierY}) rotate(${lean.toFixed(1)})`);
  el.clock.textContent = run.mode === 'race' ? formatClock(run.time) : 'No clock';
  el.penalties.textContent = run.mode === 'race' ? `+${run.penalties} s` : '—';
  el.flagStatus.textContent = run.over ? (run.crashed ? 'WIPEOUT' : 'FINISHED') : `FLAG ${Math.min(run.next + 1, run.rows.length)} OF ${run.rows.length}`;
  el.progress.value = run.next;
  el.streak.querySelectorAll('i').forEach((dot, i) => dot.classList.toggle('on', i < run.streak));
  el.streak.setAttribute('aria-label', `${run.streak} of ${CRASH_AFTER}`);
}

/** Trees repeat down both edges and scroll with the slope. */
function placeTrees(d) {
  const spacing = 105, offset = (d * VIEW.rowPx) % spacing;
  [...layers.trees.children].forEach((tree, i) => {
    const left = i % 2 === 0, k = Math.floor(i / 2);
    tree.setAttribute('x', left ? 26 + (k % 3) * 9 : 714 - (k % 3) * 10);
    tree.setAttribute('y', (k * spacing + offset - 40 + (left ? 0 : 50)).toFixed(1));
  });
}

// ---------- Messages ----------
function say(text, kind = '') { el.feedback.textContent = text; el.feedback.className = `feedback ${kind}`; }

function showBanner(html, ms = 1600) {
  el.banner.innerHTML = html; el.banner.hidden = false;
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { el.banner.hidden = true; }, ms);
}

function showPopup(number, flagEl) {
  const msg = divisibleMessage(number);
  el.popup.replaceChildren(Object.assign(document.createElement('strong'), { textContent: msg.title }), document.createTextNode(msg.body));
  const box = flagEl.getBoundingClientRect(), area = el.slope.getBoundingClientRect();
  const half = Math.min(130, area.width / 2 - 8);
  el.popup.style.left = `${Math.min(Math.max(box.left + box.width / 2 - area.left, half), area.width - half)}px`;
  el.popup.style.top = `${Math.max(box.top - area.top + 10, 70)}px`;
  el.popup.hidden = false;
  clearTimeout(popupTimer);
  if (run.mode === 'race') popupTimer = setTimeout(hidePopup, 2500); // practice: stays until the next pick
}
function hidePopup() { clearTimeout(popupTimer); el.popup.hidden = true; }

// ---------- Run flow ----------
function startRun(level, mode) {
  cancelAnimationFrame(frame); clearTimeout(crashTimer); hidePopup(); el.banner.hidden = true;
  run = createRun({ level, mode });
  trail = [];
  layers = layers || buildSlope();
  layers.skier.querySelector('#skier-body').classList.remove('crashing');
  layers.skier.classList.remove('crashing');
  drawCourse();
  el.startPanel.hidden = true; el.endPanel.hidden = true; el.runPanel.hidden = false;
  el.trailLabel.innerHTML = `${SYMBOL(level)}${LEVEL_LABELS[level]}${mode === 'practice' ? ' · practice' : ''}`;
  el.courseLabel.textContent = `GIANT SLALOM · ${LEVEL_LABELS[level].toUpperCase()}`;
  el.streakRow.hidden = mode !== 'race';
  el.practiceHint.hidden = mode !== 'practice';
  el.progress.max = run.rows.length;
  el.pause.textContent = 'Pause';
  say(mode === 'race' ? 'Go! Pick the prime flag in the next row.' : 'Practice: the slope waits at each row until you pick a flag.');
  render();
  lastFrame = performance.now();
  frame = requestAnimationFrame(loop);
}

function choose(rowIndex, lane) {
  if (!run || rowIndex !== run.next) return;
  if (pickLane(run, lane)) { if (run.mode === 'practice') hidePopup(); render(); } // in a race the pop-up stays its full 2.5 s
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000) * SPEED;
  lastFrame = now;
  const before = run.x;
  for (const event of tick(run, dt)) handle(event);
  run.leanX = dt > 0 ? (run.x - before) / dt : 0;
  if (!run.paused) { trail.push([run.d, run.x]); while (trail.length && run.d - trail[0][0] > 0.75) trail.shift(); }
  render();
  if (!run.over) frame = requestAnimationFrame(loop);
}

function handle(event) {
  if (event.type === 'section') showBanner(`${SYMBOL(event.section.key)}${event.section.label}`);
  if (event.type === 'resolve') {
    const row = run.rows[event.rowIndex], flagEl = row.el.querySelector(`.flag[data-lane="${event.lane}"]`);
    row.el.classList.add('done');
    flagEl.classList.add(event.correct ? 'right' : 'wrong');
    if (event.correct) say(`✓ ${explainNumber(event.number)}`, 'good');
    else {
      showPopup(event.number, flagEl);
      const streak = run.mode === 'race' && event.streak < CRASH_AFTER ? ` (${event.streak} in a row)` : '';
      say(`✗ ${explainNumber(event.number)} The prime was ${event.prime}.${event.penalty ? ` +${PENALTY_SECONDS} s` : ''}${streak}`, 'bad');
    }
  }
  if (event.type === 'crash') {
    showBanner('Wipeout!', 1500);
    if (reducedMotion()) return endRun();
    layers.skier.querySelector('#skier-body').classList.add('crashing');
    layers.skier.classList.add('crashing');
    crashTimer = setTimeout(endRun, 1700);
  }
  if (event.type === 'finish') endRun(event.result);
}

function endRun(result = null) {
  const label = LEVEL_LABELS[run.level], misses = run.misses.length;
  const times = `Course time ${run.time.toFixed(1)} s + ${run.penalties} s penalties = ${(run.time + run.penalties).toFixed(1)} s.`;
  let title, text, note = '', next = false;
  if (!result) { title = 'Wipeout!'; text = `Three wrong flags in a row. You made it past ${run.next} of ${run.rows.length} flags.`; }
  else if (run.mode === 'practice') { title = 'Run complete'; text = `You picked the prime in ${run.rows.length - misses} of ${run.rows.length} rows. Practice runs don't unlock trails.`; }
  else if (run.level === 'full') { title = 'Finish!'; text = times; }
  else if (result.passed) {
    const unlocked = recordResult(progress, result);
    title = `Finish! ${label} passed`; text = `${times} ${misses} wrong flag${misses === 1 ? '' : 's'}.`;
    note = unlocked ? `${LEVEL_LABELS[unlocked]} unlocked!` : NEXT_LEVEL[run.level] ? '' : 'You conquered every trail. Try Full mountain next!';
    next = Boolean(NEXT_LEVEL[run.level]);
  } else { title = 'Finish! So close'; text = `${times} ${misses} wrong flags. Finish with 2 or fewer to pass ${label}.`; }
  el.endTitle.textContent = title; el.endText.textContent = text;
  el.unlockNote.textContent = note; el.unlockNote.hidden = !note;
  el.next.hidden = !next;
  el.again.textContent = title.includes('passed') ? 'Play again ↻' : 'Try again ↻';
  el.review.replaceChildren(...[...new Set(run.misses)].map(n => Object.assign(document.createElement('li'), { textContent: explainNumber(n) })));
  el.review.hidden = !run.misses.length;
  refreshLocks();
  el.runPanel.hidden = true; el.endPanel.hidden = false;
  render();
  (next ? el.next : el.again).focus({ preventScroll: true });
}

function togglePause(force) {
  if (!run || run.over) return;
  setPaused(run, force ?? !run.paused);
  el.pause.textContent = run.paused ? 'Resume' : 'Pause';
  if (run.paused) say('Paused. Press Resume or Space to keep skiing.');
  else { lastFrame = performance.now(); say('Back on the slope.'); }
}

function refreshLocks() {
  document.querySelectorAll('input[name=trail]').forEach(input => { input.disabled = !isUnlocked(progress, input.value); });
  el.blackLock.hidden = isUnlocked(progress, 'black');
  if (document.querySelector('input[name=trail]:checked')?.disabled) document.querySelector('input[name=trail][value=green]').checked = true;
}

const chosen = name => document.querySelector(`input[name=${name}]:checked`).value;
el.start.addEventListener('click', () => startRun(chosen('trail'), chosen('mode')));
el.again.addEventListener('click', () => startRun(run.level, run.mode));
el.restart.addEventListener('click', () => startRun(run.level, run.mode));
el.next.addEventListener('click', () => {
  const next = NEXT_LEVEL[run.level];
  document.querySelector(`input[name=trail][value=${next}]`).checked = true;
  startRun(next, run.mode);
});
el.change.addEventListener('click', () => { refreshLocks(); el.endPanel.hidden = true; el.startPanel.hidden = false; el.flagStatus.textContent = 'READY'; });
el.pause.addEventListener('click', () => togglePause());

document.addEventListener('keydown', e => {
  if (!run || run.over || el.runPanel.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
  const onControl = e.target instanceof Element && e.target.closest('button, input, [role=button]');
  if (['1', '2', '3'].includes(e.key)) choose(run.next, Number(e.key) - 1);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    if (run.paused) return;
    steer(run, e.key === 'ArrowLeft' ? -1 : 1);
    if (run.mode === 'practice') say(`Steering to flag ${run.target + 1}. Press Enter or ↓ to ski around it.`);
    render();
  } else if ((e.key === 'Enter' || e.key === 'ArrowDown') && run.mode === 'practice' && !onControl) {
    e.preventDefault();
    if (confirmSteer(run)) { hidePopup(); render(); } // practice only
  } else if (e.key === ' ' && !onControl) { e.preventDefault(); togglePause(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });

// Draw an empty slope with the first trail sign before the first run.
layers = buildSlope();
placeTrees(0);
layers.skier.setAttribute('transform', `translate(${LANES[1] * VIEW.width + passSide(0) * 0.075 * VIEW.width} ${VIEW.skierY})`);
layers.signs.append(Object.assign(svg('g', { class: 'sign', transform: `translate(96 ${VIEW.skierY - LEAD_ROWS * VIEW.rowPx + 0.45 * VIEW.rowPx})` }, signMarkup(SECTIONS[0]))));
refreshLocks();
if (CHECKS) window.primeSlalom = { get run() { return run; }, progress };
