import { createShift, submit, nextTicket, tick, summary, TICKETS_PER_STATION, RUSH } from './shift.js';
import { STATIONS } from './tickets.js';
import { drawTicket, drawAttempt } from './art.js';
import { runBelt } from './belt.js';
import { evaluateExpression } from './numbers.js';

const dollars = cents => `$${(cents / 100).toFixed(2)}`;
const STATION_NAME = Object.fromEntries(STATIONS.map(s => [s.id, s.name]));

export function mountBakery(root, { random = Math.random } = {}) {
  const $ = selector => root.querySelector(selector);
  const el = {
    intro: $('#intro'), play: $('#play'), brk: $('#station-break'), sum: $('#summary'),
    path: $('#station-path'), count: $('#ticket-count'), balance: $('#balance'), stationNumber: $('#station-number'), dots: $('#progress-dots'),
    leave: $('#leave-confirm'),
    rushHud: $('#rush-hud'), lives: $('#lives'), timerFill: $('#timer-fill'), timerText: $('#timer-text'), streak: $('#streak'),
    kind: $('#ticket-kind'), art: $('#ticket-art'), prompt: $('#ticket-prompt'), question: $('#ticket-question'), stepLabel: $('#step-label'),
    form: $('#answer-form'), input: $('#answer'), enter: $('#enter'), money: $('#money-prefix'), percent: $('#percent-suffix'),
    keys: $('#keys'), feedback: $('#feedback'), next: $('#next'),
    preview: $('#math-preview'), choices: $('#choices'), jump: $('#jump-end'), sound: $('#sound-toggle'), jar: $('#tip-jar'),
    breakTitle: $('#break-title'), breakText: $('#break-text'), cont: $('#continue'),
    summaryTitle: $('#summary-title'), summaryBody: $('#summary-body'), again: $('#again'), practiceNext: $('#practice-next'),
  };
  let state = null;
  let timer = 0, last = 0;
  let lastMode = { mode: 'shift' };
  let belt = null;
  let lastTick = 0, lastLimit = 0;
  const ticketCard = root.querySelector('article.ticket');
  let soundOn = true;
  try { soundOn = localStorage.getItem('cozy-bakeshop-sound') !== 'off'; } catch { /* storage unavailable */ }

  const compact = () => Boolean(window.matchMedia?.('(max-width: 560px)').matches);

  function show(section) {
    for (const s of [el.intro, el.play, el.brk, el.sum]) s.hidden = s !== section;
  }

  function start(mode, station) {
    lastMode = { mode, station };
    state = createShift({ mode, station, random });
    el.rushHud.hidden = mode !== 'rush';
    el.leave.hidden = true;
    el.path.hidden = mode === 'rush';
    show(el.play);
    renderTicket();
    startClock();
  }

  function renderHud() {
    const t = state.ticket;
    for (const stop of el.path.children) {
      stop.classList.toggle('now', !!t && stop.dataset.station === t.station);
      const index = STATIONS.findIndex(s => s.id === stop.dataset.station);
      const current = STATIONS.findIndex(s => s.id === t?.station);
      stop.classList.toggle('done', state.mode === 'shift' && index < current);
      stop.hidden = state.mode === 'practice' && stop.dataset.station !== state.practiceStation;
    }
    const inStation = (state.number - 1) % TICKETS_PER_STATION; // 0-based ticket within the station
    if (state.mode === 'rush') el.count.textContent = `Rush · ticket ${state.number}`;
    else el.count.textContent = `Ticket ${inStation + 1} of ${TICKETS_PER_STATION}`;
    el.stationNumber.hidden = state.mode !== 'shift';
    el.stationNumber.textContent = `Station ${Math.floor((state.number - 1) / TICKETS_PER_STATION) + 1} of ${STATIONS.length}`;
    el.dots.hidden = state.mode === 'rush';
    if (state.mode !== 'rush') {
      const marks = state.marks.slice(state.number - 1 - inStation);
      el.dots.replaceChildren(...Array.from({ length: TICKETS_PER_STATION }, (_, i) => {
        const dot = document.createElement('span');
        dot.className = `dot${marks[i] ? ` ${marks[i]}` : i === inStation && !state.done ? ' now' : ''}`;
        return dot;
      }));
    }
    el.balance.textContent = dollars(state.balance);
    el.lives.textContent = '❤'.repeat(Math.max(0, state.lives)) + '♡'.repeat(RUSH.lives - Math.max(0, state.lives));
    el.streak.textContent = String(state.streak);
    el.rushHud.classList.toggle('hot', state.streak >= 3);
  }

  function renderStep() {
    const t = state.ticket;
    const step = t.steps[state.stepIndex];
    const two = t.steps.length > 1;
    el.stepLabel.textContent = step.kind === 'equation' ? step.prompt : two ? step.prompt : '';
    el.stepLabel.hidden = !el.stepLabel.textContent;
    el.money.hidden = step.unit !== 'money' || step.kind !== 'number';
    el.percent.hidden = step.unit !== 'percent' || step.kind !== 'number';
    el.preview.textContent = '';
    el.preview.hidden = step.kind !== 'math';
    const choosing = step.kind === 'choice';
    el.form.hidden = choosing;
    el.choices.hidden = !choosing;
    el.choices.replaceChildren(...(choosing ? t.choices : []).map((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice';
      b.dataset.value = String(c.value);
      b.innerHTML = `<span class="choice-key" aria-hidden="true">${i + 1}</span>`;
      b.append(c.text);
      return b;
    }));
    el.input.inputMode = step.kind === 'equation' || step.kind === 'math' ? 'text' : 'decimal';
    el.input.placeholder = step.kind === 'equation' ? 'like (−2) × 5 = −10' : step.kind === 'math' ? 'the answer, or the math: 24 × 0.75' : 'Your answer';
    const keys = step.kind === 'equation' ? ['−', '×', '(', ')', '='] : step.kind === 'math' ? ['×', '÷', '+', '−', '(', ')', '%'] : [];
    el.keys.replaceChildren(...keys.map(k => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.dataset.insert = k;
      b.textContent = k;
      b.setAttribute('aria-label', { '−': 'minus', '×': 'times', '÷': 'divided by', '+': 'plus', '(': 'open parenthesis', ')': 'close parenthesis', '%': 'percent', '=': 'equals' }[k]);
      return b;
    }));
    el.keys.hidden = !keys.length;
    el.input.value = '';
    el.input.disabled = false;
    el.enter.disabled = false;
  }

  function renderTicket() {
    const t = state.ticket;
    el.kind.textContent = t.title;
    el.art.innerHTML = drawTicket(t, { compact: compact() });
    el.prompt.innerHTML = t.prompt; // generated by the game from fixed word lists and numbers
    el.question.textContent = t.question;
    el.feedback.replaceChildren();
    el.feedback.className = 'feedback';
    el.next.hidden = true;
    stopBelt();
    renderStep();
    renderHud();
    renderClock();
    el.input.focus({ preventScroll: true });
  }

  function say(kind, ...parts) {
    el.feedback.className = `feedback ${kind}`;
    el.feedback.replaceChildren(...parts.filter(Boolean).map(p => {
      if (typeof p !== 'string') return p;
      const line = document.createElement('p');
      line.textContent = p;
      return line;
    }));
  }

  function strong(text) {
    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = text;
    p.append(b);
    return p;
  }

  function finishTicket(result, { keepArt = false } = {}) {
    const t = state.ticket;
    if (!keepArt) {
      el.art.innerHTML = result.attempt?.kind === 'pack' || result.attempt?.kind === 'restock'
        ? drawAttempt(t, result.attempt, { compact: compact() })
        : drawTicket(t, { revealed: true, compact: compact() });
      if (result.type !== 'correct' && result.attempt && result.attempt.kind !== 'belt') el.art.insertAdjacentHTML('beforeend', drawTicket(t, { revealed: true, compact: compact() }));
    }
    playCounter();
    ticketCard?.classList.remove('urgent');
    for (const b of el.choices.children) {
      b.disabled = true;
      const value = Number(b.dataset.value);
      const tag = text => { const span = document.createElement('span'); span.className = 'choice-tag'; span.textContent = text; b.append(span); };
      if (Math.round(value * 100) === Math.round(t.steps[0].answer * 100)) { b.classList.add('right'); tag('✓ Answer'); }
      else if (result.picked === value) { b.classList.add('picked', 'wrong'); tag('✗ Your answer'); }
    }
    el.input.disabled = true;
    el.enter.disabled = true;
    el.keys.hidden = true;
    const answer = t.steps.at(-1);
    const shown = answer.unit === 'money' ? `${answer.answer < 0 ? '−' : ''}$${Math.abs(answer.answer).toFixed(2)}` : answer.unit === 'percent' ? `${answer.answer}%` : `${answer.answer > 0 && t.station === 'orders' ? '+' : ''}${answer.answer < 0 ? '−' + Math.abs(answer.answer) : answer.answer}`;
    if (result.type === 'correct' && result.earned) { say('right', strong(`Right! +${dollars(result.earned)} in your tip jar.`), result.explain); dropCoin(result.earned); }
    else if (result.type === 'correct') say('right', strong('Right! (No tip after a retry.)'), result.explain);
    else if (result.picked != null) say('wrong', strong(`Not quite. The answer is ${shown}.`), result.message, result.explain);
    else if (result.attempt?.kind && result.message) say('wrong', strong(`Not quite. The answer is ${shown}.`), result.message, result.explain);
    else if (result.correct) say('wrong', strong('Not quite.'), result.message, `One equation that works: ${result.correct}`, result.explain);
    else if (result.type === 'timeout') say('wrong', strong(`Time’s up! The answer is ${shown}.`), result.explain);
    else say('wrong', strong(`Not quite. The answer is ${shown}.`), result.explain);
    if (result.type !== 'correct') wrongSound();
    el.next.hidden = false;
    el.next.textContent = state.mode === 'rush' && state.lives <= 0 ? 'See results →' : 'Next ticket →';
    renderHud();
    el.next.focus({ preventScroll: true });
  }

  // The order-board counter steps once per slip as the slips move (see art.js).
  let counterTimers = [];
  function playCounter() {
    counterTimers.forEach(clearTimeout);
    counterTimers = [];
    const counter = el.art.querySelector('.counter-value[data-steps]');
    if (!counter) return;
    const steps = JSON.parse(counter.dataset.steps);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still) { counter.textContent = steps.at(-1).text; return; }
    steps.forEach(({ at, text, cls }) => counterTimers.push(setTimeout(() => {
      counter.textContent = text;
      counter.setAttribute('class', `counter-value ${cls}`);
    }, at)));
  }

  function onSubmit(event) {
    event.preventDefault();
    answer(el.input.value);
  }

  function answer(text) {
    if (!state || state.status !== 'playing' || state.done || belt) return;
    const result = submit(state, text);
    if (result.type === 'ignored') return;
    if (result.type === 'hint') { say('hint', result.message); el.input.focus({ preventScroll: true }); return; }
    if (result.attempt?.kind === 'belt') return playBelt(result);
    if (result.type === 'retry') return showRetry(result);
    finishTicket(result);
  }

  function showRetry(result) {
    wrongSound({ soft: true });
    if (result.attempt) el.art.innerHTML = drawAttempt(state.ticket, result.attempt, { compact: compact() });
    say('retry', strong(result.message), `${result.triesLeft} ${result.triesLeft === 1 ? 'try' : 'tries'} left.`);
    el.input.value = '';
    el.input.disabled = false;
    el.enter.disabled = false;
    renderHud();
    el.input.focus({ preventScroll: true });
  }

  // The decorating line runs to the student's cookie, then shows the result.
  function playBelt(result) {
    const v = state.ticket.visual;
    el.input.disabled = true;
    el.enter.disabled = true;
    el.feedback.replaceChildren();
    el.feedback.className = 'feedback';
    const counting = state.ticket.kind === 'belt-count';
    const typed = Number(el.input.value);
    belt = runBelt(el.art, {
      every: v.every, decorations: v.decorations, upTo: result.attempt.upTo, target: counting ? 0 : typed || result.attempt.upTo,
      count: counting, compact: compact(),
      onDone: () => {
        belt = null;
        el.jump.hidden = true;
        if (result.type === 'retry') showRetryText(result);
        else finishTicket(result, { keepArt: true });
      },
    });
    el.jump.hidden = belt && (belt.done || belt.duration < 5000);
  }
  function showRetryText(result) {
    wrongSound({ soft: true });
    say('retry', strong(result.message), `${result.triesLeft} ${result.triesLeft === 1 ? 'try' : 'tries'} left.`);
    el.input.value = '';
    el.input.disabled = false;
    el.enter.disabled = false;
    renderHud();
    el.input.focus({ preventScroll: true });
  }
  function stopBelt() { belt?.stop(); belt = null; el.jump.hidden = true; }

  // A tip you earn: a coin drops into your tip jar, with a chime.
  let audio = null;
  function tickSound() {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const now = audio.currentTime;
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = 'square';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch { /* no sound available */ }
  }
  // A wrong answer: a soft, low "bwomp" that falls (two notes). A retry: one quieter low note.
  function wrongSound({ soft = false } = {}) {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const now = audio.currentTime;
      const notes = soft ? [[311.1, 0]] : [[311.1, 0], [233.1, 0.16]];
      notes.forEach(([freq, at]) => {
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + at);
        gain.gain.exponentialRampToValueAtTime(soft ? 0.09 : 0.16, now + at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.3);
        osc.connect(gain).connect(audio.destination);
        osc.start(now + at);
        osc.stop(now + at + 0.32);
      });
    } catch { /* no sound available */ }
  }
  function chime() {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const now = audio.currentTime;
      [[1318.5, 0], [1975.5, 0.09]].forEach(([freq, at]) => {
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now + at);
        gain.gain.exponentialRampToValueAtTime(0.18, now + at + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.35);
        osc.connect(gain).connect(audio.destination);
        osc.start(now + at);
        osc.stop(now + at + 0.4);
      });
    } catch { /* no sound available */ }
  }
  function dropCoin(cents) {
    chime();
    const coin = document.createElement('span');
    coin.className = 'coin';
    coin.textContent = `+${dollars(cents)}`;
    coin.setAttribute('aria-hidden', 'true');
    el.play.append(coin);
    const from = el.feedback.getBoundingClientRect(), to = el.jar.getBoundingClientRect(), box = el.play.getBoundingClientRect();
    const x0 = from.left - box.left + 20, y0 = from.top - box.top, x1 = to.left - box.left, y1 = to.top - box.top;
    Object.assign(coin.style, { left: `${x0}px`, top: `${y0}px` });
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!still && coin.animate) coin.animate([{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(.5)`, opacity: 0.9 }], { duration: 800, easing: 'cubic-bezier(.3,-0.3,.6,1)', fill: 'forwards' });
    el.jar.classList.remove('bump');
    void el.jar.offsetWidth;
    setTimeout(() => el.jar.classList.add('bump'), still ? 0 : 780);
    setTimeout(() => coin.remove(), 1000);
  }

  function onInput() {
    const step = state?.ticket?.steps[state.stepIndex];
    if (!step || step.kind !== 'math') return;
    const text = el.input.value;
    const result = /[×x*÷/+%()]|\d\s*[−-]\s*\d/.test(text) ? evaluateExpression(text) : { error: 'plain' };
    el.preview.textContent = result.error ? '' : step.unit === 'money' ? `= $${(Math.round(result.value * 100 + 1e-6) / 100).toFixed(2)}` : `= ${Number(result.value.toFixed(4))}${step.unit === 'percent' ? '%' : ''}`;
  }

  function onNext() {
    if (!state) return;
    const before = state.ticket?.station;
    const r = nextTicket(state);
    if (r.finished) return showSummary();
    if (r.stationChanged) {
      const done = state.results[before];
      el.breakTitle.textContent = `${STATION_NAME[before]} done!`;
      el.breakText.textContent = `${done.right} of ${done.total} tickets right. Next up: ${STATION_NAME[state.ticket.station]}.`;
      show(el.brk);
      el.cont.focus({ preventScroll: true });
      return;
    }
    renderTicket();
  }

  function showSummary() {
    stopClock();
    const s = summary(state);
    el.summaryTitle.textContent = s.mode === 'rush' ? 'Rush over!' : s.mode === 'practice' ? 'Practice done' : 'Shift complete';
    const rows = s.stations.map(st => `<tr><th scope="row">${st.icon} ${st.name}</th><td>${st.right} of ${st.total}</td></tr>`).join('');
    const extra = s.mode === 'rush'
      ? `<p>Tickets served: <b>${s.served}</b> · Best streak: <b>${s.bestStreak}</b></p>`
      : s.best && s.stations.length > 1 ? `<p>Best station: <b>${STATION_NAME[s.best]}</b></p>` : '';
    el.summaryBody.innerHTML = `<p class="summary-tips">Tips earned: <b>${dollars(s.balance)}</b></p><table class="summary-table">${rows}</table>${extra}`;
    const practice = document.createElement('p');
    practice.className = 'practice-next-text';
    practice.textContent = s.practiceNext ? `Practice next: ${s.practiceNext}` : 'Every ticket right. Nice baking!';
    el.summaryBody.append(practice);
    el.practiceNext.hidden = !s.practiceStation;
    if (s.practiceStation) { el.practiceNext.textContent = `Practice ${STATION_NAME[s.practiceStation]}`; el.practiceNext.dataset.station = s.practiceStation; }
    show(el.sum);
    el.again.focus({ preventScroll: true });
  }

  // Holiday Rush clock
  function startClock() {
    stopClock();
    if (state.mode !== 'rush') return;
    last = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      const result = tick(state, now - last);
      last = now;
      if (state.status === 'playing' && !state.done) updateClock();
      if (result) finishTicket(result);
    }, 100);
  }
  // Calm while there's plenty of time, a warning past halfway, urgent (pulsing, ticking) in the last 5 seconds.
  function updateClock() {
    const left = state.timeLeftMs, secs = Math.ceil(left / 1000);
    const stage = left <= 5000 ? 'urgent' : left <= state.timeLimitMs / 2 ? 'warn' : 'calm';
    el.timerFill.style.transform = `scaleX(${left / state.timeLimitMs})`;
    el.timerText.textContent = `${secs}s`;
    el.rushHud.dataset.stage = stage;
    ticketCard?.classList.toggle('urgent', stage === 'urgent');
    if (stage === 'urgent' && secs !== lastTick) { lastTick = secs; tickSound(); }
  }
  function renderClock() {
    if (state.mode !== 'rush') { ticketCard?.classList.remove('urgent'); return; }
    lastTick = 0;
    updateClock();
    el.rushHud.querySelectorAll('.time-drop').forEach(n => n.remove());
    const drop = lastLimit - state.timeLimitMs;
    if (state.number > 1 && drop > 0) {
      const pop = document.createElement('span');
      pop.className = 'time-drop';
      pop.textContent = `−${drop / 1000}s`;
      pop.setAttribute('aria-hidden', 'true');
      el.timerText.after(pop);
      setTimeout(() => pop.remove(), 1800);
    }
    lastLimit = state.timeLimitMs;
  }
  function stopClock() { clearInterval(timer); timer = 0; }

  function onKey(event) {
    const key = event.target.closest('[data-insert]');
    if (!key || el.input.disabled) return;
    const { selectionStart: a = el.input.value.length, selectionEnd: b = el.input.value.length, value } = el.input;
    const start = a ?? value.length, end = b ?? value.length;
    el.input.value = value.slice(0, start) + key.dataset.insert + value.slice(end);
    el.input.focus({ preventScroll: true });
    el.input.setSelectionRange?.(start + 1, start + 1);
  }

  function onClick(event) {
    const t = event.target;
    if (t.closest('#start-shift')) start('shift');
    else if (t.closest('#start-rush')) start('rush');
    else if (t.closest('[data-practice]')) start('practice', t.closest('[data-practice]').dataset.practice);
    else if (t.closest('#next')) onNext();
    else if (t.closest('#choices button')) answer(t.closest('#choices button').dataset.value);
    else if (t.closest('#jump-end')) belt?.jump();
    else if (t.closest('#sound-toggle')) {
      soundOn = !soundOn;
      el.sound.setAttribute('aria-pressed', String(soundOn));
      el.sound.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
      el.sound.textContent = soundOn ? '🔊' : '🔇';
      try { localStorage.setItem('cozy-bakeshop-sound', soundOn ? 'on' : 'off'); } catch { /* storage unavailable */ }
    }
    else if (t.closest('#menu-button')) { el.leave.hidden = false; $('#leave-no').focus({ preventScroll: true }); }
    else if (t.closest('#leave-no')) { el.leave.hidden = true; el.input.focus({ preventScroll: true }); }
    else if (t.closest('#leave-yes')) { el.leave.hidden = true; stopClock(); stopBelt(); counterTimers.forEach(clearTimeout); state = null; show(el.intro); }
    else if (t.closest('#continue')) { show(el.play); renderTicket(); }
    else if (t.closest('#again')) { stopClock(); show(el.intro); }
    else if (t.closest('#practice-next')) start('practice', el.practiceNext.dataset.station);
    else onKey(event);
  }

  el.form.addEventListener('submit', onSubmit);
  el.input.addEventListener('input', onInput);
  root.addEventListener('click', onClick);
  el.sound.setAttribute('aria-pressed', String(soundOn));
  el.sound.textContent = soundOn ? '🔊' : '🔇';
  show(el.intro);

  return {
    get state() { return state; },
    dispose() {
      stopClock();
      stopBelt();
      counterTimers.forEach(clearTimeout);
      el.input.removeEventListener('input', onInput);
      el.form.removeEventListener('submit', onSubmit);
      root.removeEventListener('click', onClick);
    },
  };
}
