// Choreo page: the Jumps controls. Shares the rink, close-up, level bar and "done" panel with
// the other moves; the program strip is swapped for a notebook of jumps tried.
import { JUMP_STAGES, comboHalves, formatTurns, halvesOf, jumpName, landingDirection, takeoffFacing, sizesFor, turnsLabel } from './jumps.js';
import { DIRECTIONS } from './spins.js';
import {
  createJumpRound, chooseJump, chooseSize, addToCombo, clearCombo, jumpNow, watch, answer,
  patternQuestion, answerPattern, hintFor,
} from './jump-round.js';
import { newProgress, isLevelOpen, finishLevel } from './spins.js';
import { drawJumpRink, drawCloseupAt } from './art.js';

export function createJumpsUI({ $, still, getCostume, unlock }) {
  const progress = newProgress();
  if (unlock) JUMP_STAGES.forEach(s => s.level < JUMP_STAGES.length && finishLevel(progress, s.level));
  let r = null, stage = 1, active = false;

  // ---------- the jump itself ----------
  // `angle` (compass degrees, never wrapped) drives the rink skater and the close-up together.
  // A jump of h halves turns exactly h × 180°. `lift` raises the close-up skater mid-air.
  let angle = 0, lift = 0, pose = 'ready', anim = null, rink = { halves: 0, landed: false, label: '' };
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  function paint(caption) {
    const g = $('jp-skater');
    if (g) g.setAttribute('transform', `rotate(${angle})`);
    const facing = ((angle % 360) + 360) % 360;
    const air = lift > 0.5 ? '<path class="air" d="M40 352 Q125 250 210 352"/>' : '';
    $('closeup-art').innerHTML = air + drawCloseupAt(getCostume(), facing, { lift, pose });
    $('closeup').dataset.angle = String(angle);
    if (caption !== undefined) $('closeup-text').innerHTML = caption;
  }
  // Take-off facing comes from the first jump: forwards (N) for axel and waltz, backwards (S) for flip and lutz.
  const takeoffOf = elements => takeoffFacing((elements[0] ?? { jump: r.jump }).jump);
  const upcoming = () => (stage === 3 && r.combo.length ? r.combo : [{ jump: r.jump, size: r.size }]);
  let start = 'S';
  function drawRink() { $('rink').innerHTML = drawJumpRink({ start, ...rink }); paint(); }
  function resetSkater(elements = upcoming()) {
    if (anim) cancelAnimationFrame(anim.raf);
    start = takeoffOf(elements);
    anim = null; angle = DIRECTIONS.indexOf(start) * 45; lift = 0; pose = 'ready';
    rink = { halves: 0, landed: false, label: '' };
  }
  // Show the skater facing the right way for the jump that's picked, before it's skated.
  function ready() {
    if (anim) return;
    resetSkater(); drawRink();
    paint(`Ready · facing <b>${start}</b>`);
  }
  function play(elements, onLanded) {
    resetSkater(elements); drawRink();
    const base = angle;
    const total = comboHalves(elements);
    const name = elements.map(jumpName).join(' + ');
    const done = () => {
      anim = null; angle = base + total * 180; lift = 0; pose = 'land';
      rink = { halves: total, landed: true, label: `${turnsLabel(total)}: lands facing ${landingDirection(start, total)}` };
      drawRink();
      paint(`${name} · <b>${turnsLabel(total)}</b>`);
      onLanded?.();
      draw();
    };
    if (still.matches) { done(); return; }
    // Each jump: a quick knee bend, then the turns in the air, then the landing held for a glide.
    const bend = 220;
    const parts = elements.map(e => { const h = halvesOf(e.jump, e.size); return { h, ms: bend + 650 + h * 120 }; });
    const glide = 300;
    const total_ms = parts.reduce((s, p) => s + p.ms + glide, 0);
    const t0 = performance.now();
    anim = { raf: 0 };
    const tick = now => {
      let e = now - t0;
      if (e >= total_ms) { done(); return; }
      let before = 0, k = 0;
      while (k < parts.length && e > parts[k].ms + glide) { e -= parts[k].ms + glide; before += parts[k].h; k++; }
      const p = parts[Math.min(k, parts.length - 1)];
      const airMs = p.ms - bend;
      const t = Math.min(1, Math.max(0, (e - bend) / airMs));
      angle = base + (before + p.h * ease(t)) * 180;
      lift = e > bend && e <= p.ms ? Math.sin(Math.PI * t) * 38 : 0;
      pose = e <= bend ? 'crouch' : e <= p.ms ? 'air' : 'land';
      paint(`${jumpName(elements[Math.min(k, elements.length - 1)])} · in the air…`);
      anim.raf = requestAnimationFrame(tick);
    };
    anim.raf = requestAnimationFrame(tick);
    draw();
  }

  // ---------- drawing ----------
  function drawLevels() {
    $('levels').innerHTML = JUMP_STAGES.map(s => {
      const open = isLevelOpen(progress, s.level), done = progress.finished.has(s.level);
      return `<button type="button" data-level="${s.level}" aria-pressed="${s.level === stage}" ${open ? '' : 'disabled title="Finish the stage before to unlock"'} class="${done ? 'finished' : ''}">${s.level} · ${s.name}</button>`;
    }).join('');
    $('level-name').textContent = '';
  }
  function drawNotebook() {
    $('program-title').textContent = 'NOTEBOOK';
    $('notebook-rows').innerHTML = r.notebook.length
      ? r.notebook.slice().reverse().map(e => `<tr><td>${e.name}</td><td>${e.turns}</td><td class="${e.lands}">${e.lands} way</td></tr>`).join('')
      : '<tr class="empty"><td colspan="3">Jumps you try will be written here.</td></tr>';
  }
  const INSTRUCTIONS = [
    'Pick a jump and a size, press <b>Jump!</b> and watch. Then say which way the skater landed facing.',
    'Now predict first: which way will the skater land facing? Try doubles and triples of the jumps you’ve seen.',
    'Build a combination of 2 or 3 jumps, then predict which way the skater will land facing.',
  ];
  function draw() {
    drawLevels(); drawNotebook();
    const moving = !!anim;
    $('jp-instructions').innerHTML = INSTRUCTIONS[stage - 1];
    for (const b of $('jp-jumps').querySelectorAll('button')) { b.setAttribute('aria-pressed', String(b.dataset.jump === r.jump)); b.disabled = moving; }
    for (const b of $('jp-sizes').querySelectorAll('button')) { b.setAttribute('aria-pressed', String(b.dataset.size === r.size)); b.disabled = moving || !sizesFor(r.jump).includes(b.dataset.size); }
    const h = halvesOf(r.jump, r.size);
    $('jp-turns').textContent = `${jumpName({ jump: r.jump, size: r.size })}: ${turnsLabel(h)} in the air.`;
    $('jp-combo-box').hidden = stage !== 3;
    $('jp-combo').textContent = r.combo.length ? jumpNow(r).map(jumpName).join(' + ') : 'none yet: pick a jump and press Add';
    $('jp-add').disabled = moving || r.combo.length >= 3;
    $('jp-clear').disabled = moving || !r.combo.length;
    $('jp-jump').hidden = stage !== 1;
    $('jp-jump').disabled = moving || r.done;
    const pattern = patternQuestion(r);
    $('jp-pattern').hidden = !pattern || moving;
    $('jp-answers').hidden = !!pattern || r.done;
    $('jp-ask').hidden = !!pattern || r.done;
    if (pattern) {
      $('jp-pattern-q').textContent = pattern.text;
      $('jp-pattern-options').innerHTML = pattern.options.map(o => `<button type="button" data-key="${o.key}">${o.label}</button>`).join('');
    }
    if (stage === 1) {
      $('jp-ask').textContent = r.phase === 'answer' && !moving ? 'It landed facing…' : 'Press Jump! and watch the gold arrow.';
    } else {
      $('jp-ask').textContent = stage === 2 ? `Predict: the ${jumpName({ jump: r.jump, size: r.size }).toLowerCase()} will land facing…` : 'Predict: this combination will land facing…';
    }
    const canAnswer = !moving && !r.done && (stage === 1 ? r.phase === 'answer' : true);
    for (const b of $('jp-answers').querySelectorAll('button')) b.disabled = !canAnswer;
    $('done').hidden = !r.done || moving;
    if (r.done) drawDone();
  }
  function drawDone() {
    const last = stage === JUMP_STAGES.length;
    $('done-title').textContent = last ? 'Combination master!' : stage === 1 ? 'Notebook started!' : 'Pattern found!';
    $('done-text').textContent = stage === 1
      ? 'You watched four different jumps. Next: predict before you watch, and look for the pattern.'
      : stage === 2 ? 'The axel and the waltz jump land the opposite way because of the half turn. Next: combine jumps.'
        : 'You predicted combinations, even ones with two half-turn jumps (two half turns make a whole turn).';
    $('next-level').hidden = last;
    if (!last) $('next-level').textContent = `Try stage ${stage + 1}`;
  }

  function say(text, tone = '') { $('jp-feedback').textContent = text; $('jp-feedback').className = `feedback ${tone}`; }

  // ---------- flow ----------
  function newRound(at = stage) {
    stage = at;
    r = createJumpRound({ stage });
    say('');
    $('jp-hint-text').hidden = true;
    ready();
    draw();
  }
  function finishIfDone() { if (r.done) finishLevel(progress, stage); }

  $('jp-jumps').onclick = e => { const b = e.target.closest('button'); if (b && !anim) { chooseJump(r, b.dataset.jump); ready(); draw(); } };
  $('jp-sizes').onclick = e => { const b = e.target.closest('button'); if (b && !anim && !b.disabled) { chooseSize(r, b.dataset.size); ready(); draw(); } };
  $('jp-add').onclick = () => { addToCombo(r); say(''); ready(); draw(); };
  $('jp-clear').onclick = () => { clearCombo(r); say(''); ready(); draw(); };
  $('jp-jump').onclick = () => { if (!anim && watch(r)) { say(''); play(r.last); } };
  $('jp-answers').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || anim) return;
    const res = answer(r, b.dataset.answer);
    if (stage === 1) { say(res.message, res.correct ? 'good' : 'bad'); finishIfDone(); draw(); return; }
    if (res.message.startsWith('Add at least') || !r.last) { say(res.message, 'bad'); return; }
    say('');
    play(r.last, () => { say(res.message, res.correct ? 'good' : 'bad'); finishIfDone(); });
  };
  $('jp-pattern').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const res = answerPattern(r, b.dataset.key);
    say(res.message, res.correct ? 'good' : 'bad');
    finishIfDone(); draw();
  };
  $('jp-hint').onclick = () => { $('jp-hint-text').textContent = hintFor(r); $('jp-hint-text').hidden = false; };

  return {
    open() {
      active = true;
      $('jp-panel').hidden = false; $('program').hidden = true; $('notebook').hidden = false;
      newRound(stage);
    },
    close() {
      active = false;
      if (anim) cancelAnimationFrame(anim.raf);
      anim = null;
      $('jp-panel').hidden = true; $('program').hidden = false; $('notebook').hidden = true;
    },
    get active() { return active; },
    pickLevel: l => newRound(l),
    nextLevel: () => newRound(stage + 1),
    again: () => newRound(stage),
    repaint: () => { if (!anim && r) paint(); },
    hooks: { round: () => r, angle: () => angle, moving: () => !!anim },
  };
}
