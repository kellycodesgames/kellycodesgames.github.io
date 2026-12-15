// Frost page: connects the forge (forge.js) to the controls and drawings (art.js).
import {
  MODES, MODE_LABELS, createForge, setDial, setBlock, castDials, castRule, predict, hintFor, HINT_COUNT, showAnswer, earnedUnlock,
  asksForPower, expectedAnswer, powerText,
  createProgress, unlockedModes, recordFinish,
} from './forge.js';
import { drawScene, describeScene, num } from './art.js';
import { sup } from './rules.js';

const $ = id => document.getElementById(id);
const el = Object.fromEntries([
  'art', 'art-text', 'kinds', 'modes', 'make', 'dials', 'adding-dials', 'repeat-dials', 'square-dials', 'side-value', 'extra-value', 'fill-square', 'blank-d', 'blank-c', 'shape-lead', 'side-label', 'extra-label', 'fill-triangle', 'blank-td', 'blank-te', 'blank-tc',
  'expand-dials', 'tips-value', 'mult-value', 'fill-expand', 'blank-xa', 'blank-xr', 'guess-prefix', 'answer-row', 'start-value', 'step-value',
  'block-keys', 'rule', 'grow', 'rule-form', 'rule-lead', 'fill', 'fill-every', 'blank-every', 'write', 'write-label',
  'blank-a', 'blank-b', 'rule-text', 'rule-keys', 'predict', 'rule-again', 'steps', 'guess-form', 'ask', 'guess',
  'hint', 'hint-text', 'show-me', 'feedback', 'trail', 'done', 'done-title', 'done-text', 'fresh', 'again', 'next-mode',
].map(id => [id.replace(/-(\w)/g, (_, c) => c.toUpperCase()), $(id)]));

const params = new URLSearchParams(location.search);
const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const random = params.has('seed') ? seeded(Number(params.get('seed')) || 1) : Math.random;
const progress = createProgress({ all: params.has('unlock') }); // in memory: each visit starts fresh
const madeBefore = new Set(); // kinds that have had a game-made pattern (the first one is gentle)
const pretty = text => String(text).replace(/(^|[\s(])-(\d)/g, '$1−$2');

// Puts text into an element, turning ^(n − 1), ^11 and ^? into real superscripts (built from DOM nodes, not HTML).
function setRich(node, text) {
  const parts = String(text).split(/\^\(([^)]*)\)|\^(\d+|\?)/);
  node.replaceChildren();
  parts.forEach((part, i) => {
    if (part === undefined || part === '') return;
    if (i % 3 === 0) node.append(document.createTextNode(part));
    else { const sup = document.createElement('sup'); sup.textContent = part; node.append(sup); }
  });
}

let f = null, kind = 'adding', hints = 0, showGaps = false;
const isShape = () => kind === 'squares' || kind === 'triangles';
const isRepeating = () => kind === 'repeating';
const everything = n => new Set(Array.from({ length: n }, (_, i) => i + 1));

const phone = matchMedia('(max-width: 600px)');
function draw(grow = new Set()) {
  el.art.classList.toggle('compact', phone.matches);
  el.art.innerHTML = drawScene(f, { showGaps, grow, compact: phone.matches, hints });
  el.artText.textContent = describeScene(f);
}

function say(text, tone = '') {
  setRich(el.feedback, text);
  el.feedback.className = `feedback ${tone}`;
}

function renderChoices() {
  for (const b of el.kinds.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  const open = unlockedModes(progress, kind);
  for (const b of el.modes.querySelectorAll('button')) {
    b.disabled = !open.includes(b.dataset.mode);
    b.setAttribute('aria-pressed', String(b.dataset.mode === f.mode));
    b.title = b.disabled ? 'Finish a pattern the easier way to unlock this' : '';
  }
}

// made: the game picks the numbers ("Try a fresh pattern"); in Make your own it goes straight to predicting.
function start(mode, { made = false } = {}) {
  const gentle = (mode !== 'dials' || made) && !madeBefore.has(kind);
  if (mode !== 'dials' || made) madeBefore.add(kind);
  f = createForge({ kind, mode, random, made, gentle });
  hints = 0;
  showGaps = false;
  say('');
  el.trail.replaceChildren();
  el.done.hidden = true;
  el.predict.hidden = true;
  el.make.hidden = false;
  el.dials.hidden = mode !== 'dials';
  el.addingDials.hidden = kind !== 'adding';
  el.repeatDials.hidden = kind !== 'repeating';
  el.squareDials.hidden = !isShape();
  el.expandDials.hidden = kind !== 'expanding';
  el.shapeLead.textContent = kind === 'triangles'
    ? 'Make triangles from star snowflakes. Each figure adds a row one snowflake longer.'
    : 'Make square figures from frost tiles. Each figure is one tile wider than the last.';
  el.sideLabel.textContent = kind === 'triangles' ? 'Figure 1 has' : 'Figure 1 is';
  el.extraLabel.textContent = kind === 'triangles' ? 'Extra snowflakes' : 'Extra tiles';
  el.grow.textContent = { adding: 'Grow the icicles ✦', repeating: 'Grow the crystals ✦', squares: 'Grow the frost tiles ✦', triangles: 'Grow the snowflakes ✦', expanding: 'Grow the frost ✦' }[kind];
  el.ruleForm.hidden = mode === 'dials';
  el.fill.hidden = mode !== 'fill' || kind !== 'adding';
  el.fillEvery.hidden = mode !== 'fill' || kind !== 'repeating';
  el.fillSquare.hidden = mode !== 'fill' || kind !== 'squares';
  el.fillTriangle.hidden = mode !== 'fill' || kind !== 'triangles';
  el.fillExpand.hidden = mode !== 'fill' || kind !== 'expanding';
  for (const b of el.ruleKeys.querySelectorAll('[data-for]')) b.hidden = !b.dataset.for.split(' ').includes(kind);
  el.write.hidden = mode !== 'write';
  el.ruleKeys.hidden = isRepeating();
  el.writeLabel.textContent = isRepeating() ? 'repeating part:' : 'term n =';
  el.ruleText.placeholder = { adding: 'like 5n + 2', repeating: 'the digits or letters that repeat', squares: 'like (n + 1)² + 4', triangles: 'like n(n + 1) ÷ 2', expanding: 'like 3 × 2^(n − 1)' }[kind];
  const things = { adding: 'icicles', squares: 'frost tiles', triangles: 'snowflakes', expanding: 'frost tips' }[kind];
  el.ruleLead.textContent = isRepeating()
    ? `${f.label}. ${mode === 'fill' ? 'How often does it repeat?' : 'Which part repeats? Type it.'}`
    : mode === 'fill' ? `Which rule makes these ${things}? Fill in the two numbers.` : `Which rule makes these ${things}? Write it using n.`;
  el.blankA.value = el.blankB.value = el.blankEvery.value = el.blankD.value = el.blankC.value = el.blankTd.value = el.blankTe.value = el.blankTc.value = el.blankXa.value = el.blankXr.value = el.ruleText.value = '';
  el.guess.inputMode = isRepeating() && f.source === 'word' ? 'text' : 'numeric';
  renderChoices();
  renderRule();
  draw(mode === 'dials' ? new Set() : everything(12));
  if (made && mode === 'dials') {
    castDials(f);
    draw(everything(12));
    beginPredicting();
  }
}

function renderRule() {
  if (kind === 'adding') {
    el.startValue.textContent = num(f.start);
    el.stepValue.textContent = num(f.step);
  }
  if (kind === 'expanding') {
    el.tipsValue.textContent = f.tips;
    el.multValue.textContent = `× ${f.mult}`;
  }
  if (isShape()) {
    el.sideValue.textContent = kind === 'triangles' ? `${f.side} ${f.side === 1 ? 'row' : 'rows'}` : `${f.side} × ${f.side}`;
    el.extraValue.textContent = f.extra;
  }
  setRich(el.rule, isRepeating() && !f.block.length ? 'tap digits to start' : pretty(f.ruleText()));
  el.rule.parentElement.classList.toggle('long', el.rule.textContent.length > 20);
}

function dial(key, change) {
  setDial(f, key, f[key] + change);
  renderRule();
}
function editBlock(text) {
  setBlock(f, text);
  renderRule();
  draw();
}

function beginPredicting() {
  el.make.hidden = true;
  el.predict.hidden = false;
  setRich(el.ruleAgain, pretty(f.ruleText()));
  el.ruleAgain.parentElement.classList.toggle('long', el.ruleAgain.textContent.length > 24);
  renderPredict();
}

function askFor(n, i) {
  const lead = i < 2 ? 'Predict' : i === 2 ? 'Jump ahead: predict' : 'Far jump: predict';
  if (isRepeating() && f.source === 'powers') return `${lead} the ones digit of ${f.base}${sup(n)} (term ${n})`;
  if (isRepeating() && f.source === 'decimal') return `${lead} term ${n}, digit ${n} after the decimal point`;
  if (asksForPower(f, i)) return `${lead} term ${n} as a power`;
  return `${lead} term ${n}`;
}

function renderPredict() {
  const labels = ['next', 'next', 'jump', 'far jump'];
  el.steps.replaceChildren(...f.targets.map((n, i) => {
    const li = document.createElement('li');
    const shown = f.shownSteps.includes(n);
    li.className = shown ? 'shown' : i < f.next ? 'done' : i === f.next ? 'now' : '';
    li.innerHTML = `<span></span><b></b>`;
    li.querySelector('span').textContent = labels[i];
    li.querySelector('b').textContent = shown ? 'shown' : i < f.next ? '✓' : `term ${n}`;
    return li;
  }));
  el.ask.textContent = askFor(f.targets[f.next], f.next);
  // Expanding jumps: "term 10 = 3 × 2" then a small raised box for just the power.
  const power = asksForPower(f, f.next);
  el.answerRow.classList.toggle('power', power);
  el.guessPrefix.hidden = !power;
  el.guessPrefix.textContent = power ? powerText(f, f.targets[f.next]).replace(/\^\d+$/, '').replace(/^/, `term ${f.targets[f.next]} = `) : '';
  el.guess.setAttribute('aria-label', power ? `Power for term ${f.targets[f.next]}` : 'Your prediction');
  el.guess.value = '';
  hints = 0;
  el.hintText.hidden = true;
  el.hint.textContent = 'Melt a hint';
  el.hint.hidden = false;
  el.showMe.hidden = true;
}

const farAnswer = n => (kind === 'expanding' ? powerText(f, n) : isRepeating() ? f.terms(n) : num(f.terms(n)));

function finish() {
  const earned = earnedUnlock(f);
  if (earned) recordFinish(progress, f.mode, kind);
  renderChoices();
  el.predict.hidden = true;
  el.done.hidden = false;
  const far = f.targets[3];
  el.fresh.hidden = earned;
  el.again.classList.toggle('primary', earned);
  el.again.textContent = earned ? 'Make another' : 'Make my own';
  if (!earned) {
    say('');
    el.doneTitle.textContent = "Here's how it works ✦";
    setRich(el.doneText, `Term ${far} is ${farAnswer(far)}. Want to try that on your own? Here's one just like it.`);
    el.nextMode.hidden = true;
    return;
  }
  el.doneTitle.textContent = 'Pattern complete ✦';
  setRich(el.doneText, isRepeating()
    ? `Your rule, ${f.ruleText()}, took you all the way to term ${far}: ${f.terms(far)}.`
    : `Your rule, ${pretty(f.ruleText())}, reached all the way to term ${far}: ${farAnswer(far)}.`);
  const nextMode = MODES[MODES.indexOf(f.mode) + 1];
  el.nextMode.hidden = !nextMode;
  if (nextMode) {
    el.nextMode.textContent = `Try ${MODE_LABELS[nextMode]} →`;
    el.nextMode.dataset.mode = nextMode;
  }
}

// ---- Events ----
el.kinds.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled || b.dataset.kind === kind) return;
  kind = b.dataset.kind;
  start('dials');
});
el.modes.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && !b.disabled) start(b.dataset.mode);
});
$('start-down').addEventListener('click', () => dial('start', -1));
$('start-up').addEventListener('click', () => dial('start', 1));
$('step-down').addEventListener('click', () => dial('step', -1));
$('step-up').addEventListener('click', () => dial('step', 1));
$('tips-down').addEventListener('click', () => { dial('tips', -1); draw(); });
$('tips-up').addEventListener('click', () => { dial('tips', 1); draw(); });
$('mult-down').addEventListener('click', () => { dial('mult', -1); draw(); });
$('mult-up').addEventListener('click', () => { dial('mult', 1); draw(); });
$('side-down').addEventListener('click', () => { dial('side', -1); draw(); });
$('side-up').addEventListener('click', () => { dial('side', 1); draw(); });
$('extra-down').addEventListener('click', () => { dial('extra', -1); draw(); });
$('extra-up').addEventListener('click', () => { dial('extra', 1); draw(); });
el.blockKeys.addEventListener('click', e => {
  const key = e.target.closest('button')?.dataset.key;
  if (key) editBlock(f.block.join('') + key);
});
$('block-back').addEventListener('click', () => editBlock(f.block.join('').slice(0, -1)));
$('block-clear').addEventListener('click', () => editBlock(''));

el.grow.addEventListener('click', () => {
  const r = castDials(f);
  if (!r.ok) { say(r.message, 'bad'); return; }
  say(r.message, r.message ? 'good' : '');
  draw(everything(12));
  beginPredicting();
  el.guess.focus({ preventScroll: true });
});

el.ruleForm.addEventListener('submit', e => {
  e.preventDefault();
  const typed = f.mode === 'fill'
    ? { adding: { a: el.blankA.value, b: el.blankB.value }, repeating: { every: el.blankEvery.value }, squares: { d: el.blankD.value, c: el.blankC.value }, triangles: { d: el.blankTd.value, e: el.blankTe.value, c: el.blankTc.value }, expanding: { a: el.blankXa.value, r: el.blankXr.value } }[kind]
    : { text: el.ruleText.value };
  const r = castRule(f, typed);
  say(pretty(r.message), r.correct ? 'good' : 'bad');
  if (r.correct) {
    beginPredicting();
    draw();
    el.guess.focus({ preventScroll: true });
  }
});
el.ruleKeys.addEventListener('click', e => {
  const key = e.target.closest('button')?.dataset.key;
  if (!key) return;
  const t = el.ruleText;
  t.setRangeText(['+', '−', '÷'].includes(key) ? ` ${key} ` : key, t.selectionStart ?? t.value.length, t.selectionEnd ?? t.value.length, 'end');
  t.focus();
});

el.guessForm.addEventListener('submit', e => {
  e.preventDefault();
  const n = f.targets[f.next];
  const r = predict(f, el.guess.value);
  say(pretty(r.message), r.correct ? 'good' : 'bad');
  if (!r.correct) { el.guess.select(); return; }
  showGaps = true;
  const li = document.createElement('li');
  setRich(li, pretty(r.explain));
  el.trail.append(li);
  draw(new Set([n]));
  if (f.stage === 'done') finish();
  else { renderPredict(); el.guess.focus({ preventScroll: true }); }
});

el.hint.addEventListener('click', () => {
  setRich(el.hintText, pretty(hintFor(f, hints)));
  el.hintText.hidden = false;
  hints += 1;
  showGaps = true;
  draw();
  if (hints >= HINT_COUNT) { el.hint.hidden = true; el.showMe.hidden = false; }
  else el.hint.textContent = 'Melt another hint';
});

el.showMe.addEventListener('click', () => {
  const n = f.targets[f.next];
  const r = showAnswer(f);
  if (!r) return;
  say(`Term ${n} is ${asksForPower(f, f.next - 1) ? powerText(f, n) : isRepeating() ? r.answer : num(r.answer)}.`);
  const li = document.createElement('li');
  li.className = 'shown';
  setRich(li, pretty(r.explain));
  el.trail.append(li);
  showGaps = true;
  draw(new Set([n]));
  if (f.stage === 'done') finish();
  else { renderPredict(); el.guess.focus({ preventScroll: true }); }
});

el.fresh.addEventListener('click', () => start(f.mode, { made: true }));

el.again.addEventListener('click', () => start(el.fresh.hidden ? f.mode : 'dials'));
el.nextMode.addEventListener('click', () => start(el.nextMode.dataset.mode));

start('dials');
phone.addEventListener('change', () => draw());

if (params.has('checks')) {
  window.frostPatterns = {
    forge: () => ({
      kind: f.kind, mode: f.mode, stage: f.stage, next: f.next, targets: f.targets, block: f.block, side: f.side, extra: f.extra, start: f.start, step: f.step, tips: f.tips, mult: f.mult,
      answers: f.targets.map((n, i) => expectedAnswer(f, i)), formula: f.formula?.(), rule: pretty(f.ruleText()),
    }),
  };
}
