// Study Desk page: draws a session from session.js and connects the controls.
// Shared by both versions of Study Desk. Each page calls startDesk() with its own bank and settings:
//   bank      the problem bank
//   seenStore { key, pattern } for remembering seen problem IDs on this device (Hunter uses the defaults)
//   letters   optional: number => the 4 letters shown on that question (the SHSAT uses E–H on even questions)
import { createSession, seenBefore, answer, next, summary, readTyped, displayLetter, bankLetter } from './session.js';
import { loadSeen, saveSeen } from './seen-store.js';

export function startDesk(cfg) {
  const { bank: BANK } = cfg;
  const $ = id => document.getElementById(id);
  const el = {
    startPanel: $('start-panel'), start: $('start'), work: $('work'), results: $('results'),
    qNumber: $('q-number'), qStem: $('q-stem'), qFigure: $('q-figure'), qChoices: $('q-choices'), penNote: $('pen-note'),
    progress: $('progress'), dots: $('dots'), clockRow: $('clock-row'), clock: $('clock'),
    sheet: $('sheet'), sheetHead: $('sheet-head'), bubbles: $('bubbles'), check: $('check'), checkMsg: $('check-msg'), seenBefore: $('seen-before'),
    fillBox: $('fill-box'), fillInput: $('fill-input'),
    after: $('after'), feedback: $('feedback'), coach: $('coach'), coachOffer: $('coach-offer'),
    next: $('next'), similar: $('similar'), random: $('random'), resultsBtn: $('results-btn'),
    score: $('score'), resultsList: $('results-list'), again: $('again'),
  };

  const params = new URLSearchParams(location.search);
  const CHECKS = params.has('checks'); // used only by the automated browser checks
  const storage = (() => { try { return window.localStorage; } catch { return null; } })();
  const seen = loadSeen(storage, cfg.seenStore); // problem IDs seen on this device (nothing about the student)
  let session = null, startedAt = 0, clockTimer = 0;

  const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const elapsed = () => performance.now() - startedAt;
  const shown = (number, letter) => displayLetter(cfg, number, letter); // the letter the student sees
  const choiceText = (p, letter) => p.choices.find(c => c.letter === letter).text;
  const lowerFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
  const sentence = s => (/[.!?]$/.test(s) ? s : `${s}.`); // avoids a doubled period after answers like "1:10 p.m."
  const KIND_WORDS = { math: 'Shortcut', estimate: 'Estimate', 'quick-test': 'Quick test', 'test-choices': 'Test the choices' };
  // "(B) 25" for a choice, or the typed answer for a fill-in
  const answerText = (p, number, given) => (p.type === 'fill' ? given : `(${shown(number, given)}) ${choiceText(p, given)}`);
  const rightText = (p, number) => (p.type === 'fill' ? p.shown : `(${shown(number, p.answer)}) ${choiceText(p, p.answer)}`);

  function node(tag, props = {}, ...kids) { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }

  // ---------- Showing a problem ----------
  function showProblem() {
    const p = session.current.problem, n = session.number, fill = p.type === 'fill';
    el.qNumber.textContent = `${n}.`;
    el.qStem.textContent = p.stem;
    el.qFigure.innerHTML = p.figure || ''; // figures are drawings and tables written for this bank, not user content
    el.qChoices.replaceChildren(...(fill
      ? [node('p', { className: 'fill-hint', textContent: 'Fill-in question: write your answer on the answer sheet.' })]
      : p.choices.map(c => {
        const b = node('button', { type: 'button', className: 'choice', textContent: `(${shown(n, c.letter)}) ${c.text}` });
        b.dataset.letter = c.letter;
        b.addEventListener('click', () => pick(c.letter));
        return b;
      })));
    el.bubbles.hidden = fill;
    if (el.fillBox) { el.fillBox.hidden = !fill; el.fillInput.value = ''; }
    el.bubbles.replaceChildren(...(fill ? [] : p.choices.map(c => {
      const L = shown(n, c.letter);
      const input = node('input', { type: 'radio', name: 'answer', value: c.letter, id: `bubble-${c.letter}` });
      input.addEventListener('change', () => pick(c.letter));
      const label = node('label', { htmlFor: `bubble-${c.letter}` }, input, node('span', { className: 'bubble', textContent: L, ariaHidden: 'true' }), node('span', { className: 'val', textContent: c.text }));
      label.setAttribute('aria-label', `${L}: ${c.text}`);
      return label;
    })));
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
    if (!session || session.current.answered || session.current.problem.type === 'fill') return;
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
    const p = session.current.problem, n = session.number, fill = p.type === 'fill';
    let given;
    if (fill) {
      given = el.fillInput.value.trim();
      if (!given) { el.checkMsg.textContent = 'Type your answer first.'; return; }
      if (readTyped(given) === null) { el.checkMsg.textContent = 'Type a number, like 12, 0.5 or −3.25.'; return; }
    } else {
      const chosen = el.sheet.querySelector('input[name=answer]:checked');
      if (!chosen) { el.checkMsg.textContent = 'Choose an answer first.'; return; }
      given = chosen.value;
    }
    const ms = elapsed();
    clearInterval(clockTimer);
    if (session.timer) el.clock.textContent = fmt(ms);
    const r = answer(session, given, ms);

    el.qChoices.querySelectorAll('.choice').forEach(b => {
      b.disabled = true;
      b.classList.toggle('circled', b.dataset.letter === r.answer);
      b.classList.toggle('crossed', !r.correct && b.dataset.letter === r.chosen);
    });
    el.penNote.hidden = false;
    el.penNote.textContent = r.correct ? `✓ Nice work! ${rightText(p, n)}` : r.mistake ? sentence(`Looks like you ${lowerFirst(r.mistake)}`) : `Check this one again: the answer is ${rightText(p, n)}.`;

    const head = r.correct
      ? `Correct! ${rightText(p, n)}`
      : sentence(fill ? `Not quite. You wrote ${given}` : `Not quite. You chose ${answerText(p, n, r.chosen)}`);
    const why = r.correct ? '' : r.mistake ? `${sentence(`That answer usually comes from this mistake: ${lowerFirst(r.mistake)}`)} ` : '';
    const rest = r.correct ? r.solution : `${why}${sentence(`The answer is ${rightText(p, n)}`)} ${r.solution}`;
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
      const p = BANK.find(q => q.id === it.id), n = i + 1;
      const li = node('li', {}, node('span', { className: it.correct ? 'ok' : 'miss', textContent: it.correct ? 'Right' : 'Missed' }), document.createTextNode(` · ${p.topic}${session.timer ? ` · ${fmt(it.ms)}` : ''}`));
      if (!it.correct) li.append(node('br'), document.createTextNode(`${sentence(`You ${p.type === 'fill' ? 'wrote' : 'chose'} ${answerText(p, n, it.chosen)}; the answer was ${rightText(p, n)}`)}${it.mistake ? ` ${sentence(`Likely mistake: ${lowerFirst(it.mistake)}`)}` : ''}`));
      return li;
    }));
    el.again.focus({ preventScroll: true });
  }

  // ---------- Wiring ----------
  el.start.addEventListener('click', () => {
    const count = Number(document.querySelector('input[name=count]:checked').value);
    const timer = document.querySelector('input[name=timer]:checked').value === 'on';
    session = createSession({ bank: BANK, count, timer, seen, onSeen: s => saveSeen(storage, s, cfg.seenStore), first: CHECKS ? params.get('first') : null });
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
  $('reset-yes').addEventListener('click', () => { seen.clear(); saveSeen(storage, seen, cfg.seenStore); showSeenReset(); el.start.focus(); });
  showSeenReset();
  document.addEventListener('keydown', e => {
    if (!session || el.work.hidden || session.current.answered || e.altKey || e.ctrlKey || e.metaKey) return;
    if (session.current.problem.type === 'fill' || e.target === el.fillInput) return; // typing a fill-in answer
    const letter = bankLetter(cfg, session.number, e.key.toUpperCase());
    if (letter && session.current.problem.choices.some(c => c.letter === letter)) { e.preventDefault(); pick(letter); }
  });
  if (CHECKS) window.studyDesk = { get session() { return session; }, setElapsed(ms) { startedAt = performance.now() - ms; } };
}
