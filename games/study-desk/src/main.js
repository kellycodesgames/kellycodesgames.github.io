// Study Desk page: draws the session from session.js and connects the controls.
import { BANK } from './bank.js';
import { createSession, seenBefore, answer, next, summary } from './session.js';
import { loadSeen, saveSeen } from './seen-store.js';

const $ = id => document.getElementById(id);
const el = {
  startPanel: $('start-panel'), start: $('start'), work: $('work'), results: $('results'),
  qNumber: $('q-number'), qStem: $('q-stem'), qFigure: $('q-figure'), qChoices: $('q-choices'), penNote: $('pen-note'),
  progress: $('progress'), dots: $('dots'), clockRow: $('clock-row'), clock: $('clock'),
  sheet: $('sheet'), sheetHead: $('sheet-head'), bubbles: $('bubbles'), check: $('check'), checkMsg: $('check-msg'), seenBefore: $('seen-before'),
  after: $('after'), feedback: $('feedback'), coach: $('coach'), coachOffer: $('coach-offer'),
  next: $('next'), similar: $('similar'), random: $('random'), resultsBtn: $('results-btn'),
  score: $('score'), resultsList: $('results-list'), again: $('again'),
};

const params = new URLSearchParams(location.search);
const CHECKS = params.has('checks'); // used only by the automated browser checks
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const seen = loadSeen(storage); // problem IDs seen on this device (nothing about the student)
let session = null, startedAt = 0, clockTimer = 0;

const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const elapsed = () => performance.now() - startedAt;
const choiceText = (p, letter) => p.choices.find(c => c.letter === letter).text;
const lowerFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
const sentence = s => (/[.!?]$/.test(s) ? s : `${s}.`); // avoids a doubled period after answers like "1:10 p.m."
const KIND_WORDS = { math: 'Shortcut', estimate: 'Estimate', 'quick-test': 'Quick test', 'test-choices': 'Test the choices' };

function node(tag, props = {}, ...kids) { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }

// ---------- Showing a problem ----------
function showProblem() {
  const p = session.current.problem, n = session.number;
  el.qNumber.textContent = `${n}.`;
  el.qStem.textContent = p.stem;
  el.qFigure.innerHTML = p.figure || ''; // figures are SVG drawings written for this bank, not user content
  el.qChoices.replaceChildren(...p.choices.map(c => {
    const b = node('button', { type: 'button', className: 'choice', textContent: `(${c.letter}) ${c.text}` });
    b.dataset.letter = c.letter;
    b.addEventListener('click', () => pick(c.letter));
    return b;
  }));
  el.bubbles.replaceChildren(...p.choices.map(c => {
    const input = node('input', { type: 'radio', name: 'answer', value: c.letter, id: `bubble-${c.letter}` });
    input.addEventListener('change', () => pick(c.letter));
    const label = node('label', { htmlFor: `bubble-${c.letter}` }, input, node('span', { className: 'bubble', textContent: c.letter, ariaHidden: 'true' }), node('span', { className: 'val', textContent: c.text }));
    label.setAttribute('aria-label', `${c.letter}: ${c.text}`);
    return label;
  }));
  el.progress.innerHTML = `Problem <b>${n}</b> of ${session.count}`;
  el.sheetHead.textContent = `ANSWER SHEET · ${n}`;
  drawDots();
  el.penNote.hidden = true;
  el.checkMsg.textContent = '';
  el.sheet.hidden = false;
  el.after.hidden = true;
  for (const b of [el.coach, el.coachOffer, el.next, el.similar, el.random, el.resultsBtn]) b.hidden = true;
  startedAt = performance.now();
  tickClock();
  el.qStem.closest('.page').scrollIntoView({ block: 'nearest' });
}

function drawDots() {
  el.dots.replaceChildren(...Array.from({ length: session.count }, (_, i) => {
    const r = session.answered[i];
    return node('i', { className: r ? (r.correct ? 'right' : 'wrong') : '' });
  }));
}

function pick(letter) {
  if (!session || session.current.answered) return;
  const input = $(`bubble-${letter}`);
  if (input && !input.checked) input.checked = true;
  el.qChoices.querySelectorAll('.choice').forEach(b => b.classList.toggle('picked', b.dataset.letter === letter));
  el.checkMsg.textContent = '';
}

function tickClock() {
  clearInterval(clockTimer);
  el.clockRow.hidden = !session.timer; // time is still kept quietly when the timer is hidden
  const draw = () => { el.clock.textContent = fmt(elapsed()); };
  draw();
  if (session.timer) clockTimer = setInterval(draw, 250);
}

// ---------- Checking an answer ----------
function check(e) {
  e?.preventDefault();
  if (!session || session.current.answered) return;
  const chosen = el.sheet.querySelector('input[name=answer]:checked');
  if (!chosen) { el.checkMsg.textContent = 'Choose an answer first.'; return; }
  const ms = elapsed();
  clearInterval(clockTimer);
  if (session.timer) el.clock.textContent = fmt(ms);
  const p = session.current.problem;
  const r = answer(session, chosen.value, ms);

  el.qChoices.querySelectorAll('.choice').forEach(b => {
    b.disabled = true;
    b.classList.toggle('circled', b.dataset.letter === r.answer);
    b.classList.toggle('crossed', !r.correct && b.dataset.letter === r.chosen);
  });
  el.penNote.hidden = false;
  el.penNote.textContent = r.correct ? `✓ Nice work! (${r.answer}) ${choiceText(p, r.answer)}` : r.mistake ? sentence(`Looks like you ${lowerFirst(r.mistake)}`) : `Check this one again: the answer is (${r.answer}).`;

  const head = r.correct
    ? `Correct! (${r.answer}) ${choiceText(p, r.answer)}`
    : sentence(`Not quite. You chose (${r.chosen}) ${choiceText(p, r.chosen)}`);
  const why = r.correct ? '' : r.mistake ? `${sentence(`That answer usually comes from this mistake: ${lowerFirst(r.mistake)}`)} ` : '';
  const rest = r.correct ? r.solution : `${why}${sentence(`The answer is (${r.answer}) ${choiceText(p, r.answer)}`)} ${r.solution}`;
  el.feedback.className = `feedback ${r.correct ? 'good' : 'bad'}`;
  el.feedback.replaceChildren(node('b', { textContent: head }), document.createTextNode(rest));

  const coachText = () => el.coach.replaceChildren(node('b', { textContent: `Faster next time (you took ${fmt(r.ms)}): ` }), document.createTextNode(`${KIND_WORDS[r.shortcut.kind]}: ${r.shortcut.note}`));
  if (r.coach === 'show') { coachText(); el.coach.hidden = false; }
  if (r.coach === 'offer') { el.coachOffer.hidden = false; el.coachOffer.onclick = () => { coachText(); el.coach.hidden = false; el.coachOffer.hidden = true; }; }

  el.sheet.hidden = true;
  el.after.hidden = false;
  drawDots();
  if (r.last) el.resultsBtn.hidden = false;
  else if (r.correct) el.next.hidden = false;
  else { el.similar.hidden = false; el.random.hidden = false; }
  (r.last ? el.resultsBtn : r.correct ? el.next : el.similar).focus({ preventScroll: true });
}

function goNext(choice) { next(session, choice); showProblem(); }

// ---------- Results ----------
function showResults() {
  const sum = summary(session);
  el.work.hidden = true;
  el.results.hidden = false;
  el.score.textContent = `You got ${sum.correct} of ${sum.count} right.`;
  el.resultsList.replaceChildren(...sum.items.map((it, i) => {
    const p = BANK.find(q => q.id === it.id);
    const li = node('li', {}, node('span', { className: it.correct ? 'ok' : 'miss', textContent: it.correct ? 'Right' : 'Missed' }), document.createTextNode(` · ${p.topic}${session.timer ? ` · ${fmt(it.ms)}` : ''}`));
    if (!it.correct) li.append(node('br'), document.createTextNode(`${sentence(`You chose (${it.chosen}) ${choiceText(p, it.chosen)}; the answer was (${it.answer}) ${choiceText(p, it.answer)}`)}${it.mistake ? ` ${sentence(`Likely mistake: ${lowerFirst(it.mistake)}`)}` : ''}`));
    return li;
  }));
  el.again.focus({ preventScroll: true });
}

// ---------- Wiring ----------
el.start.addEventListener('click', () => {
  const count = Number(document.querySelector('input[name=count]:checked').value);
  const timer = document.querySelector('input[name=timer]:checked').value === 'on';
  session = createSession({ bank: BANK, count, timer, seen, onSeen: s => saveSeen(storage, s), first: CHECKS ? params.get('first') : null });
  el.startPanel.hidden = true; el.results.hidden = true; el.work.hidden = false;
  showProblem();
});
el.sheet.addEventListener('submit', check);
el.seenBefore.addEventListener('click', () => { seenBefore(session); showProblem(); });
el.next.addEventListener('click', () => goNext());
el.similar.addEventListener('click', () => goNext('similar'));
el.random.addEventListener('click', () => goNext('random'));
el.resultsBtn.addEventListener('click', showResults);
el.again.addEventListener('click', () => { session = null; el.results.hidden = true; el.startPanel.hidden = false; showSeenReset(); el.start.focus(); });

// "Start fresh": forget which problems this device has seen, after asking first.
function showSeenReset() {
  $('seen-reset').hidden = seen.size === 0;
  $('reset-confirm').hidden = true;
  $('seen-count').textContent = `You’ve seen ${seen.size} of ${BANK.length} problems.`;
}
$('reset-start').addEventListener('click', () => { $('reset-confirm').hidden = false; $('reset-cancel').focus(); });
$('reset-cancel').addEventListener('click', () => { $('reset-confirm').hidden = true; $('reset-start').focus(); });
$('reset-yes').addEventListener('click', () => { seen.clear(); saveSeen(storage, seen); showSeenReset(); el.start.focus(); });
showSeenReset();
document.addEventListener('keydown', e => {
  if (!session || el.work.hidden || session.current.answered || e.altKey || e.ctrlKey || e.metaKey) return;
  const letter = e.key.toUpperCase();
  if (LETTERS.includes(letter)) { e.preventDefault(); pick(letter); }
});
if (CHECKS) window.studyDesk = { get session() { return session; }, setElapsed(ms) { startedAt = performance.now() - ms; } };
