// Choreo page: the Jumps move, with two modes.
//   Practice jumps: preview any jump; build combinations and predict same way / opposite way.
//   Full program:   a program of spins and jumps; which way does the skater end up facing?
// Shares the rink, close-up, program strip, level bar and costume with the other moves.
import { JUMPS, halvesOf, jumpName, landingDirection, takeoffFacing, sizesFor, turnsLabel, jumpsLanding } from './jumps.js';
import { createPracticeRound, chooseJump, chooseSize, addToCombo, clearCombo, previewNow, answer, hintFor as practiceHint } from './jump-round.js';
import { PROGRAM_LEVELS, programEighths, facingAfter, moveLabel, moveWorking, formatEighths } from './program.js';
import {
  createProgramRound, answerFacing, answerMissing, hintFor as programHint, showAnswer, HINT_COUNT, WINS_TO_PASS,
} from './program-round.js';
import { DIRECTIONS, newProgress, isLevelOpen, finishLevel } from './spins.js';
import { drawJumpRink, drawRink, drawCloseupAt } from './art.js';

export function createJumpsUI({ $, random, still, getCostume, unlock }) {
  let active = false, mode = 'practice';
  const pr = createPracticeRound();                 // practice state lasts while the page is open
  const progress = newProgress();
  if (unlock) PROGRAM_LEVELS.forEach(l => l.level < PROGRAM_LEVELS.length && finishLevel(progress, l.level));
  let level = 1, pg = null, pgHints = 0;
  const wins = { 1: 0, 2: 0, 3: 0 };

  // ---------- the skater ----------
  // `angle` (compass degrees, never wrapped) drives the rink skater and the close-up together.
  // A half turn is exactly 180°; an eighth of a turn 45°.
  let angle = 0, lift = 0, pose = 'ready', anim = null, start = 'S';
  let rinkState = { halves: 0, landed: false, label: '' };
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  function paint(caption) {
    const g = $(mode === 'practice' ? 'jp-skater' : 'skater-turn');
    if (g) g.setAttribute('transform', `rotate(${angle})`);
    const facing = ((angle % 360) + 360) % 360;
    const air = lift > 0.5 ? '<path class="air" d="M40 352 Q125 250 210 352"/>' : '';
    $('closeup-art').innerHTML = air + drawCloseupAt(getCostume(), facing, { lift, pose });
    $('closeup').dataset.angle = String(angle);
    if (caption !== undefined) $('closeup-text').innerHTML = caption;
  }
  function drawRinkNow() {
    $('rink').innerHTML = mode === 'practice'
      ? drawJumpRink({ start, ...rinkState })
      : drawRink({ level: level === 1 ? 1 : 3, start: pg.program.start, turn: 0 }, []);
    paint();
  }
  function stop() { if (anim) cancelAnimationFrame(anim.raf); anim = null; }

  // Plays a list of steps one after another. Each step turns `eighths` of a turn:
  // spins turn on the ice (spin pose); jumps bend, rise, turn in the air and land.
  function playSteps(steps, onDone) {
    stop();
    const base = angle;
    const timeline = [];
    let t = 0, turned = 0;
    for (const s of steps) {
      if (s.kind === 'jump') {
        const bend = 220, airMs = 450 + s.eighths * 28, hold = 320;
        timeline.push({ ...s, t0: t, bend, airMs, hold, from: turned }); t += bend + airMs + hold;
      } else {
        const turnMs = 380 + s.eighths * 40, hold = 140;
        timeline.push({ ...s, t0: t, turnMs, hold, from: turned }); t += turnMs + hold;
      }
      turned += s.eighths;
    }
    const total = t, end = base + turned * 45;
    const finishAll = () => {
      anim = null; angle = end; lift = 0;
      const last = steps[steps.length - 1];
      pose = last?.kind === 'jump' ? 'land' : 'spin';
      onDone?.();
    };
    if (still.matches || !steps.length) { finishAll(); return; }
    const t0 = performance.now();
    anim = { raf: 0 };
    const tick = now => {
      const e = now - t0;
      if (e >= total) { finishAll(); return; }
      const s = timeline.filter(x => x.t0 <= e).pop();
      const local = e - s.t0;
      let done = 0;
      if (s.kind === 'jump') {
        if (local <= s.bend) { pose = 'crouch'; lift = 0; done = 0; }
        else if (local <= s.bend + s.airMs) { const k = (local - s.bend) / s.airMs; pose = 'air'; lift = Math.sin(Math.PI * k) * 38; done = ease(k); }
        else { pose = 'land'; lift = 0; done = 1; }
      } else {
        pose = 'spin'; lift = 0; done = ease(Math.min(1, local / s.turnMs));
      }
      angle = base + (s.from + s.eighths * done) * 45;
      paint(s.caption);
      s.onStart?.(); s.onStart = null;
      anim.raf = requestAnimationFrame(tick);
    };
    anim.raf = requestAnimationFrame(tick);
  }

  // ---------- Practice jumps ----------
  const upcoming = () => (pr.combo.length ? pr.combo : previewNow(pr));
  function practiceReady() {
    if (anim) return;
    start = takeoffFacing(upcoming()[0].jump);
    angle = DIRECTIONS.indexOf(start) * 45; lift = 0; pose = 'ready';
    rinkState = { halves: 0, landed: false, label: '' };
    drawRinkNow();
    paint(`Ready · facing <b>${start}</b>`);
  }
  function playJumps(elements, onLanded) {
    start = takeoffFacing(elements[0].jump);
    angle = DIRECTIONS.indexOf(start) * 45; pose = 'ready';
    rinkState = { halves: 0, landed: false, label: '' };
    drawRinkNow();
    const halves = elements.reduce((n, e) => n + halvesOf(e.jump, e.size), 0);
    const name = elements.map(jumpName).join(' + ');
    playSteps(elements.map(e => ({ kind: 'jump', eighths: halvesOf(e.jump, e.size) * 4, caption: `${jumpName(e)} · in the air…` })), () => {
      rinkState = { halves, landed: true, label: `${turnsLabel(halves)}: lands facing ${landingDirection(start, halves)}` };
      drawRinkNow();
      paint(`${name} · <b>${turnsLabel(halves)}</b>`);
      onLanded?.();
      drawPractice();
    });
    drawPractice();
  }
  const jumpButton = j => `<button type="button" data-jump="${j.key}">${j.name}</button>`;
  $('jp-same').innerHTML = jumpsLanding('same').map(jumpButton).join('');
  $('jp-opp').innerHTML = jumpsLanding('opposite').map(jumpButton).join('');

  function drawNotebook() {
    $('program-title').textContent = 'COMBINATIONS TRIED';
    $('notebook-rows').innerHTML = pr.notebook.length
      ? pr.notebook.slice().reverse().map(e => `<tr><td>${e.name}</td><td>${e.turns}</td><td class="${e.lands}">${e.lands} way</td><td class="${e.correct ? 'ok' : 'no'}">${e.correct ? '✓' : '✗'}</td></tr>`).join('')
      : '<tr class="empty"><td colspan="4">Combinations you try will be written here.</td></tr>';
  }
  function drawPractice() {
    const moving = !!anim;
    for (const b of $('jp-practice').querySelectorAll('[data-jump]')) { b.setAttribute('aria-pressed', String(b.dataset.jump === pr.jump)); b.disabled = moving; }
    for (const b of $('jp-sizes').querySelectorAll('button')) { b.setAttribute('aria-pressed', String(b.dataset.size === pr.size)); b.disabled = moving || !sizesFor(pr.jump).includes(b.dataset.size); }
    $('jp-turns').textContent = `${jumpName({ jump: pr.jump, size: pr.size })}: ${turnsLabel(halvesOf(pr.jump, pr.size))} in the air.`;
    $('jp-combo').textContent = pr.combo.length ? pr.combo.map(jumpName).join(' + ') : 'none yet: pick a jump and press Add';
    $('jp-preview').disabled = moving;
    $('jp-add').disabled = moving || pr.combo.length >= 3;
    $('jp-clear').disabled = moving || !pr.combo.length;
    for (const b of $('jp-answers').querySelectorAll('button')) b.disabled = moving;
    $('jp-score').textContent = pr.tried ? `Combinations predicted right: ${pr.right} of ${pr.tried}` : '';
    drawNotebook();
  }
  function sayP(text, tone = '') { $('jp-feedback').textContent = text; $('jp-feedback').className = `feedback ${tone}`; }

  $('jp-practice').addEventListener('click', e => {
    const b = e.target.closest('[data-jump]');
    if (!b || anim) return;
    chooseJump(pr, b.dataset.jump);
    if (pr.combo.length === 0) practiceReady();
    drawPractice();
  });
  $('jp-sizes').onclick = e => { const b = e.target.closest('button'); if (b && !anim && !b.disabled) { chooseSize(pr, b.dataset.size); drawPractice(); } };
  $('jp-preview').onclick = () => { if (!anim) { sayP(''); playJumps(previewNow(pr)); } };
  $('jp-add').onclick = () => { addToCombo(pr); sayP(''); practiceReady(); drawPractice(); };
  $('jp-clear').onclick = () => { clearCombo(pr); sayP(''); practiceReady(); drawPractice(); };
  $('jp-answers').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || anim) return;
    const res = answer(pr, b.dataset.answer);
    if (!pr.last || res.message.startsWith('Add at least')) { sayP(res.message, 'bad'); return; }
    sayP('');
    playJumps(pr.last, () => sayP(res.message, res.correct ? 'good' : 'bad'));
  };
  $('jp-hint').onclick = () => { $('jp-hint-text').textContent = practiceHint(); $('jp-hint-text').hidden = false; };

  // ---------- Full program ----------
  const end = () => facingAfter(pg.program.start, pg.program.moves);
  function drawLevels() {
    $('levels').innerHTML = PROGRAM_LEVELS.map(l => {
      const open = isLevelOpen(progress, l.level), done = progress.finished.has(l.level);
      return `<button type="button" data-level="${l.level}" aria-pressed="${l.level === level}" ${open ? '' : 'disabled title="Finish the level before to unlock"'} class="${done ? 'finished' : ''}">Level ${l.level}</button>`;
    }).join('');
    $('level-name').textContent = PROGRAM_LEVELS[level - 1].name;
  }
  function drawStrip(playing = -1) {
    const { moves, missing, start: s0 } = pg.program;
    $('program-title').textContent = `PROGRAM · starts facing ${s0} · everything turns clockwise`;
    const items = moves.map((m, i) => {
      if (i === missing && !pg.done) return `<li class="move gap-move" data-i="${i}"><b>?</b><span>missing spin</span></li>`;
      const sub = m.kind === 'spin' ? `${formatEighths(m.turn * m.times)} ${m.turn * m.times <= 8 ? 'turn' : 'turns'}` : turnsLabel(halvesOf(m.jump, m.size));
      return `<li class="move${i === playing ? ' playing' : ''}" data-i="${i}"><b>${moveLabel(m)}</b><span>${sub}</span></li>`;
    });
    const last = pg.level === 3 ? pg.program.target : pg.done ? end() : '?';
    items.push(`<li class="${pg.level === 3 || pg.done ? 'known latest' : 'target now'}"><b>${last}</b><span>ends facing</span></li>`);
    $('program').innerHTML = items.join('');
  }
  function drawProgramControls() {
    drawLevels();
    const moving = !!anim, l3 = pg.level === 3;
    $('pg-ask').textContent = l3
      ? `Which spin fills the gap, so the skater ends facing ${pg.program.target}?`
      : 'Which way does the skater face at the end?';
    $('pg-compass').hidden = l3;
    $('pg-options').hidden = !l3;
    const allowed = level === 1 ? ['N', 'E', 'S', 'W'] : DIRECTIONS;
    for (const b of $('pg-compass').querySelectorAll('button')) b.disabled = moving || pg.done || !allowed.includes(b.dataset.dir);
    if (l3) {
      $('pg-options').innerHTML = pg.program.options.map((o, i) => `<button type="button" data-index="${i}">${moveLabel(o)}</button>`).join('');
      for (const b of $('pg-options').querySelectorAll('button')) b.disabled = moving || pg.done;
    }
    $('pg-next').hidden = !pg.done || moving;
    $('pg-show-me').hidden = pgHints < HINT_COUNT || pg.done;
    $('pg-hint').disabled = pgHints >= HINT_COUNT || pg.done;
    $('pg-score').textContent = `Programs solved at this level: ${Math.min(wins[level], WINS_TO_PASS)} of ${WINS_TO_PASS}`;
  }
  function sayG(text, tone = '') { $('pg-feedback').textContent = text; $('pg-feedback').className = `feedback ${tone}`; }
  function newProgram(at = level) {
    stop();
    level = at;
    pg = createProgramRound({ level, random });
    pgHints = 0; $('pg-hint-text').hidden = true; sayG('');
    angle = DIRECTIONS.indexOf(pg.program.start) * 45; lift = 0; pose = 'ready';
    drawRinkNow(); paint(`Ready · facing <b>${pg.program.start}</b>`);
    drawStrip(); drawProgramControls();
  }
  function playProgram(onDone) {
    angle = DIRECTIONS.indexOf(pg.program.start) * 45; pose = 'ready';
    drawRinkNow();
    const steps = [];
    pg.program.moves.forEach((m, i) => {
      if (m.kind === 'spin') {
        for (let k = 0; k < m.times; k++) steps.push({ kind: 'spin', eighths: m.turn, caption: `${moveLabel(m)} · spin ${k + 1}`, onStart: () => drawStrip(i) });
      } else {
        steps.push({ kind: 'jump', eighths: halvesOf(m.jump, m.size) * 4, caption: `${jumpName(m)} · in the air…`, onStart: () => drawStrip(i) });
      }
    });
    playSteps(steps, () => {
      paint(`Program done · facing <b>${end()}</b>`);
      drawStrip(); onDone?.(); drawProgramControls();
    });
    drawProgramControls();
  }
  function afterSolved(res) {
    if (pg.solved) {
      wins[level] += 1;
      if (wins[level] === WINS_TO_PASS && level < PROGRAM_LEVELS.length && !progress.finished.has(level)) {
        finishLevel(progress, level);
        sayG(`${res.message} Level ${level + 1} is open!`, 'good');
        return;
      }
      if (wins[level] === WINS_TO_PASS) finishLevel(progress, level);
    }
    sayG(res.message, res.correct ? 'good' : '');
  }
  $('pg-compass').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || anim) return;
    const res = answerFacing(pg, b.dataset.dir);
    if (!res.correct) { sayG(res.message, 'bad'); return; }
    sayG('');
    playProgram(() => afterSolved(res));
  };
  $('pg-options').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || anim) return;
    const res = answerMissing(pg, Number(b.dataset.index));
    if (!res.correct) { sayG(res.message, 'bad'); return; }
    sayG('');
    playProgram(() => afterSolved(res));
  };
  $('pg-hint').onclick = () => {
    if (pgHints >= HINT_COUNT) return;
    pgHints += 1;
    $('pg-hint-text').textContent = programHint(pg, pgHints);
    $('pg-hint-text').hidden = false;
    drawProgramControls();
  };
  $('pg-show-me').onclick = () => {
    const res = showAnswer(pg);
    if (!res) return;
    sayG('');
    playProgram(() => sayG(res.text));
  };
  $('pg-next').onclick = () => newProgram(level);

  // ---------- modes ----------
  function setMode(m) {
    stop();
    mode = m;
    for (const b of $('jp-modes').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
    const practice = m === 'practice';
    $('jp-practice').hidden = !practice; $('pg-section').hidden = practice;
    $('notebook').hidden = !practice; $('program').hidden = practice;
    $('levels').hidden = practice; $('level-name').hidden = practice;
    if (practice) { practiceReady(); drawPractice(); } else newProgram(level);
  }
  $('jp-modes').onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); };

  return {
    open() {
      active = true; $('jp-panel').hidden = false; $('done').hidden = true;
      $('controls').insertBefore($('jp-modes'), $('levels'));   // mode tabs sit above the level bar
      setMode(mode);
    },
    close() {
      active = false; stop();
      $('jp-panel').prepend($('jp-modes'));
      $('jp-panel').hidden = true; $('program').hidden = false; $('notebook').hidden = true;
      $('levels').hidden = false; $('level-name').hidden = false;
    },
    get active() { return active; },
    pickLevel: l => { if (mode === 'program') newProgram(l); },
    nextLevel: () => newProgram(level + 1),
    again: () => newProgram(level),
    repaint: () => { if (!anim) paint(); },
    hooks: { round: () => pr, angle: () => angle, moving: () => !!anim, mode: () => mode },
    programHooks: {
      round: () => pg, moving: () => !!anim, end: () => end(), totalEighths: () => programEighths(pg.program.moves),
    },
  };
}
