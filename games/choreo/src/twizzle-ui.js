// Choreo page: the Twizzles controls. Shares the rink, close-up, program strip, level bar
// and "done" panel with Spins; main.js switches between the two.
import { TWIZZLE_LEVELS, positionAt, workingFor, ruleText, RINK_LENGTH } from './twizzles.js';
import {
  createTwizzleRound, setStart, setStep, skate, currentTask, answerPosition, answerRule, hintFor,
  HINT_COUNT, showAnswer, choicesNow, knownTwizzles, ruleKnown,
} from './twizzle-round.js';
import { newProgress, isLevelOpen, finishLevel } from './spins.js';
import { drawTwizzleRink, drawCloseupAt, twLayout, TW } from './art.js';

export function createTwizzlesUI({ $, random, still, getCostume, unlock }) {
  const progress = newProgress();
  if (unlock) TWIZZLE_LEVELS.forEach(l => l.level < TWIZZLE_LEVELS.length && finishLevel(progress, l.level));
  let r = null, level = 1, hints = 0, active = false;

  // ---------- skater travel ----------
  // `angle` (compass degrees, never wrapped) and `pos` (metres) drive the rink skater and the close-up.
  // Each twizzle is exactly one full turn (360°) while travelling `step` metres.
  let angle = 90, pos = 0, shownN = 0, anim = null;
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  function paint(label) {
    const g = $('tw-skater');
    const { span, x: twX } = twLayout(r, RINK_LENGTH);
    const x = twX(Math.min(pos, span));
    if (g) g.setAttribute('transform', `translate(${x} ${TW.y}) rotate(${angle})`);
    const facing = ((angle % 360) + 360) % 360;
    $('closeup-art').innerHTML = drawCloseupAt(getCostume(), facing);
    $('closeup').dataset.angle = String(angle);
    const n = label ?? shownN;
    $('closeup-text').innerHTML = n === 0 ? `Ready · at <b>${r.start} m</b>`
      : anim ? `Twizzle ${n} …` : `Twizzle ${n} · <b>${positionAt(r, n)} m</b>`;
  }
  function resetSkater() {
    if (anim) cancelAnimationFrame(anim.raf);
    anim = null; shownN = 0; angle = 90; pos = r.start;
  }
  function finishMove() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf);
    ({ angle, pos } = anim.to); shownN = anim.toN; anim = null;
    paint();
  }
  // Twizzle from the one on show to twizzle n. Far twizzles off the rink do not move the skater.
  function twizzleTo(n) {
    finishMove();
    const steps = n - shownN;
    if (steps <= 0 || positionAt(r, n) > twLayout(r, RINK_LENGTH).span) return;
    const from = { angle, pos }, to = { angle: angle + 360 * steps, pos: positionAt(r, n) }, fromN = shownN;
    if (still.matches) { ({ angle, pos } = to); shownN = n; paint(); return; }
    const each = 900, pause = 200, duration = steps * (each + pause);
    const t0 = performance.now();
    anim = { to, toN: n, raf: 0 };
    const tick = now => {
      const e = now - t0;
      if (e >= duration) { anim = null; ({ angle, pos } = to); shownN = n; paint(); return; }
      const k = Math.min(steps - 1, Math.floor(e / (each + pause)));
      const done = Math.min(steps, k + ease(Math.min(1, (e - k * (each + pause)) / each)));
      angle = from.angle + 360 * done;
      pos = from.pos + r.step * done;
      paint(fromN + Math.max(1, Math.min(steps, Math.ceil(done - 1e-9))));
      anim.raf = requestAnimationFrame(tick);
    };
    anim.raf = requestAnimationFrame(tick);
  }

  // ---------- drawing ----------
  const L = () => TWIZZLE_LEVELS[level - 1];
  function drawRink() {
    $('rink').innerHTML = drawTwizzleRink(r, r.stage === 'make' ? [] : knownTwizzles(r), RINK_LENGTH);
    paint();
  }
  function drawProgram() {
    const list = $('program');
    const title = `PROGRAM · LEVEL ${level} · starts at ${r.start} m · each twizzle travels ${r.step} m`;
    if (r.stage === 'make') {
      list.innerHTML = `<li class="start"><b>${r.start} m</b><span>start</span></li><li class="gap" aria-hidden="true">→</li>
        <li class="target"><b>?</b><span>+${r.step} m each</span></li>`;
      $('program-title').textContent = title;
      return;
    }
    const have = new Set(knownTwizzles(r)), last = Math.max(...have), now = currentTask(r);
    const order = L().ruleFirst ? [1, 2, 3, 4, 5, null, 10, null, r.far] : [1, 2, 3, 4, 5, 6, null, 10, null, r.far];
    list.innerHTML = order.map(n => {
      if (n === null) return '<li class="gap" aria-hidden="true">…</li>';
      if (have.has(n)) {
        const cls = ['known', n === last ? 'latest' : '', r.revealed.includes(n) ? 'shown' : ''].join(' ').trim();
        const working = L().showWorking ? `<small>${workingFor(r, n)}</small>` : '';
        return `<li class="${cls}"><b>${positionAt(r, n)} m</b>${working}<span>twizzle ${n}</span></li>`;
      }
      return `<li class="target${now && now.n === n ? ' now' : ''}"><b>?</b><span>twizzle ${n}</span></li>`;
    }).join('');
    $('program-title').textContent = ruleKnown(r) ? `${title} · twizzle n is at ${ruleText(r)} m` : title;
  }
  function drawLevels() {
    $('levels').innerHTML = TWIZZLE_LEVELS.map(l => {
      const open = isLevelOpen(progress, l.level), done = progress.finished.has(l.level);
      return `<button type="button" data-level="${l.level}" aria-pressed="${l.level === level}" ${open ? '' : 'disabled title="Finish the level before to unlock"'} class="${done ? 'finished' : ''}">Level ${l.level}</button>`;
    }).join('');
    $('level-name').textContent = L().name;
  }
  function drawControls() {
    drawLevels();
    $('tw-start-value').textContent = r.start;
    $('tw-step-value').textContent = r.step;
    const oneStart = L().starts.length === 1;
    $('tw-start-down').disabled = oneStart; $('tw-start-up').disabled = oneStart;
    $('tw-make').hidden = r.stage !== 'make';
    $('tw-predict').hidden = r.stage !== 'predict' || r.done;
    $('done').hidden = !r.done;
    const t = currentTask(r);
    if (t) {
      const rule = t.kind === 'rule';
      $('tw-ask').textContent = rule
        ? 'Write the rule: where is the skater after twizzle n?'
        : `How far from the start line is the skater after twizzle ${t.n}?`;
      $('tw-pos-form').hidden = rule; $('tw-pos-help').hidden = rule;
      $('tw-rule-form').hidden = !rule;
      $('tw-rule-b').hidden = level === 1; $('tw-rule-plus').hidden = level === 1;
      const choices = choicesNow(r);
      $('tw-choices-box').hidden = !choices;
      $('tw-choices').innerHTML = choices ? choices.map(v => `<button type="button" data-value="${v}">${v} m</button>`).join('') : '';
      $('tw-steps').innerHTML = r.tasks.map((x, i) => {
        const id = x.kind === 'rule' ? 'rule' : x.n;
        const cls = r.revealed.includes(id) ? 'shown' : i < r.next ? 'done' : i === r.next ? 'now' : '';
        return `<li class="${cls}">${x.kind === 'rule' ? 'rule' : x.n}</li>`;
      }).join('');
      $('tw-show-me').hidden = hints < HINT_COUNT;
      $('tw-hint').disabled = hints >= HINT_COUNT;
    }
    if (r.done) drawDone();
  }
  function drawDone() {
    const last = level === TWIZZLE_LEVELS.length;
    if (r.earned) {
      $('done-title').textContent = last ? 'Every twizzle level done!' : 'Clean program!';
      $('done-text').textContent = last
        ? `You wrote the rule and found twizzle ${r.far} yourself.`
        : `You found twizzle ${r.far} yourself. Level ${level + 1} is open.`;
    } else {
      $('done-title').textContent = 'Program finished';
      $('done-text').textContent = `Twizzle ${r.far} was shown this time. Skate another and work out the far twizzle yourself to open the next level.`;
    }
    $('next-level').hidden = !r.earned || last;
    if (!$('next-level').hidden) $('next-level').textContent = `Try level ${level + 1}`;
  }
  const drawAll = () => { drawRink(); drawProgram(); drawControls(); };

  function say(text, tone = '') { $('tw-feedback').textContent = text; $('tw-feedback').className = `feedback ${tone}`; }
  function resetHints() { hints = 0; $('tw-hint-text').hidden = true; $('tw-hint-text').textContent = ''; }

  // ---------- flow ----------
  function newRound(at = level) {
    level = at;
    r = createTwizzleRound({ level, random });
    resetSkater(); resetHints(); say('');
    $('tw-answer').value = ''; $('tw-rule-a').value = ''; $('tw-rule-b').value = '';
    drawAll();
  }
  function changeDial(fn, by) { fn(r, by); resetSkater(); drawAll(); }
  function afterCorrect(res, n) {
    say(res.message, 'good');
    resetHints();
    if (r.done && r.earned) finishLevel(progress, level);
    finishMove(); drawRink();
    if (n != null) twizzleTo(n);
    drawProgram(); drawControls();
    $('tw-answer').value = '';
    if (!r.done) setTimeout(() => ($('tw-rule-form').hidden ? $('tw-answer') : $('tw-rule-a')).focus({ preventScroll: true }), 0);
  }
  function submitPosition(text) {
    const t = currentTask(r);
    if (!t || t.kind !== 'pos') return;
    const res = answerPosition(r, text);
    if (!res.correct) { say(res.message, 'bad'); $('tw-answer').select(); return; }
    afterCorrect(res, t.n);
  }

  $('tw-start-down').onclick = () => changeDial(setStart, -1);
  $('tw-start-up').onclick = () => changeDial(setStart, +1);
  $('tw-step-down').onclick = () => changeDial(setStep, -1);
  $('tw-step-up').onclick = () => changeDial(setStep, +1);
  $('tw-surprise').onclick = () => {
    setStart(r, Math.floor(random() * L().starts.length));
    setStep(r, Math.floor(random() * L().steps.length));
    changeDial(() => {}, 0);
  };
  $('tw-skate').onclick = () => { skate(r); drawAll(); twizzleTo(4); setTimeout(() => $('tw-answer').focus({ preventScroll: true }), 0); };
  $('tw-pos-form').onsubmit = e => { e.preventDefault(); submitPosition($('tw-answer').value); };
  $('tw-choices').onclick = e => { const b = e.target.closest('button'); if (b) submitPosition(b.dataset.value); };
  $('tw-rule-form').onsubmit = e => {
    e.preventDefault();
    const res = answerRule(r, $('tw-rule-a').value, level === 1 ? '0' : $('tw-rule-b').value);
    if (!res.correct) { say(res.message, 'bad'); return; }
    afterCorrect(res, null);
  };
  $('tw-hint').onclick = () => {
    if (hints >= HINT_COUNT) return;
    hints += 1;
    $('tw-hint-text').textContent = hintFor(r, hints);
    $('tw-hint-text').hidden = false;
    drawControls();
  };
  $('tw-show-me').onclick = () => {
    const res = showAnswer(r);
    if (!res) return;
    say(res.text);
    resetHints();
    if (r.done && r.earned) finishLevel(progress, level);
    finishMove(); drawRink();
    if (res.kind === 'pos') twizzleTo(res.n);
    drawProgram(); drawControls();
  };

  return {
    open() { active = true; newRound(level); },
    close() { active = false; if (anim) cancelAnimationFrame(anim.raf); anim = null; for (const id of ['tw-make', 'tw-predict']) $(id).hidden = true; },
    get active() { return active; },
    pickLevel: l => newRound(l),
    nextLevel: () => newRound(level + 1),
    again: () => newRound(level),
    repaint: () => { if (!anim && r) paint(); },
    hooks: { round: () => r, angle: () => angle, pos: () => pos, moving: () => !!anim },
  };
}
