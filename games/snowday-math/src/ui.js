import { makeRound, createSession, submitAnswer, nextQuestion, expireSession, summary, retryQuestions } from './game.js';

import { mountSnowdrift } from './snowdrift-ui.js';

const winterRoomUrl = new URL('../assets/winter-room.svg', import.meta.url).href;
const seconds = ms => `${(ms / 1000).toFixed(1)}s`;

export function mountGame(root, { now = () => performance.now(), random = Math.random } = {}) {
  let session;
  let mode = 'practice';
  let range = 12;
  let interval;
  let disposeDrift = () => {};
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  root.innerHTML = `
    <main class="game-page">
      <div class="intro"><div class="title-row"><h1>Snowfall<span class="title-star" aria-hidden="true">✳</span></h1><button id="help" type="button">How to play</button><a class="arcade-link" href="/">← All games</a></div></div>
      <div class="game-layout">
        <aside class="room-panel" aria-label="Winter study room">
          <div class="study-room ${reducedMotion ? '' : 'snowing'}" aria-hidden="true">
            <div class="room-frame">
              <img class="room-art" src="${winterRoomUrl}" alt="" width="560" height="480">
              <div class="snowfall">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i};left:${(i * 31 + 7) % 100}%"></i>`).join('')}</div>
            </div>
          </div>
          <div class="room-copy">
            <div id="directions"></div>
            <label class="snow-control"><input type="checkbox" id="snow" ${reducedMotion ? '' : 'checked'}> Falling snow <span class="small">· optional motion</span></label>
          </div>
        </aside>
        <section class="game-card" aria-label="Snowfall game"><div id="play-area"></div></section>
      </div>
      <dialog id="instructions" aria-label="How to play"><div></div><form method="dialog"><button class="primary">Close</button></form></dialog>
    </main>`;
  const $ = selector => root.querySelector(selector);
  const area = $('#play-area');
  const directions = $('#directions');
  const instructions = $('#instructions');
  $('#help').onclick = () => {
    if ($('#pause-drift')?.textContent === 'Pause') $('#pause-drift').click();
    const copy = directions.cloneNode(true);
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    instructions.querySelector('div').replaceChildren(copy);
    instructions.showModal();
  };
  $('#snow').addEventListener('change', event => $('.study-room').classList.toggle('snowing', event.target.checked));

  function stopClock() { clearInterval(interval); disposeDrift(); disposeDrift = () => {}; }
  function showSetup() {
    stopClock();
    session = null;
    directions.innerHTML = `<p class="eyebrow">HOW TO PLAY</p><h2>Squares &amp; square roots</h2>
      <p><strong>Snowdrift:</strong> Match equal flakes like 7² and 49. Clear 12 pairs or play endless winter, where the numbers grow to 900.</p>
      <p><strong>Practice:</strong> Answer 10 questions at your own pace or try a 60-second round. The timer keeps running during feedback.</p>`;
    area.innerHTML = `<p class="eyebrow">SETTLE IN</p><h2>A little snow. A little math.</h2><p class="card-description">Play Snowdrift to keep the window clear, or choose a focused practice round.</p>
      <div class="setup-fields"><label for="mode">Choose your mode</label><select id="mode"><option value="practice">Practice · no timer</option><option value="timed">Fluency · 60 seconds</option><option value="snowdrift">Snowdrift · short game</option><option value="snowdrift-endless">Snowdrift · endless winter (to 900)</option></select>
      <label for="range">Choose your range</label><select id="range" aria-describedby="range-help"><option value="12">Foundations · 0–12 (squares to 144)</option><option value="20">Stretch · 0–20 (squares to 400)</option></select><p id="range-help" class="small"></p></div>
      <button id="start" class="primary">Start a round <span aria-hidden="true">→</span></button><p class="key-hint">Keyboard or touch · no accounts or leaderboard</p>`;
    $('#mode').value = mode;
    $('#range').value = String(range);
    function updateRangeHelp() {
      const endless = $('#mode').value === 'snowdrift-endless';
      $('#range').disabled = endless;
      $('#range-help').textContent = endless ? 'Endless chooses its own range: bases 0–5 at first, rising to 0–30 (squares and roots through 900).' : 'This range applies to practice and short Snowdrift.';
    }
    $('#mode').onchange = updateRangeHelp;
    updateRangeHelp();
    $('#start').onclick = () => {
      mode = $('#mode').value;
      range = Number($('#range').value);
      if (mode === 'snowdrift' || mode === 'snowdrift-endless') {
        stopClock();
        disposeDrift = mountSnowdrift(area, { directions, range, endless: mode === 'snowdrift-endless', now, random, onExit: () => { showSetup(); $('#start').focus(); } });
      } else begin(makeRound(range, random), mode === 'timed');
    };
  }

  function begin(questions, timed = false) {
    stopClock();
    directions.innerHTML = `<p class="eyebrow">${timed ? 'FLUENCY · 60 SECONDS' : 'PRACTICE'}</p><h2>Find the connection.</h2>
      <p>To square a number, multiply it by itself: 7 × 7 = 49. The principal square root takes you back: √49 = 7.</p>
      <p>Press Enter to check an answer and again to continue. ${timed ? 'The timer keeps running during feedback.' : 'Take as much time as you need.'}</p>`;
    session = createSession(questions, { now: now(), durationMs: timed ? 60000 : null });
    renderQuestion();
    if (timed) interval = setInterval(() => {
      if (expireSession(session, now())) showSummary();
      else updateClock();
    }, 100);
  }

  function updateClock() {
    const clock = $('#clock');
    if (clock) clock.textContent = `${Math.max(0, Math.ceil((session.deadline - now()) / 1000))}s left`;
  }

  function renderQuestion() {
    const question = session.questions[session.index];
    area.innerHTML = `<div class="round-top"><p class="eyebrow" id="progress">Question ${session.index + 1} of ${session.questions.length}</p>${session.deadline === null ? '<span class="pace-tag">Untimed</span>' : '<span class="pace-tag" id="clock" role="timer" aria-label="Time remaining"></span>'}</div>
      <progress max="${session.questions.length}" value="${session.index}" aria-label="Questions completed"></progress>
      <h2 class="question-instruction">${question.kind === 'square' ? 'What is this number squared?' : 'What is the principal square root?'}</h2>
      <div class="prompt" id="prompt" aria-label="${question.kind === 'square' ? `${question.value} squared` : `Square root of ${question.value}`}">${question.prompt}</div>
      <form id="answer-form" novalidate><label for="answer">Your answer</label><div class="answer-row"><input id="answer" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="16" aria-describedby="feedback answer-help"><button class="primary" id="check" type="submit">Check <span aria-hidden="true">↵</span></button></div><p id="answer-help" class="small">Enter a nonnegative whole number, such as 0 or 49.</p></form>
      <div id="feedback" role="status" aria-live="polite" aria-atomic="true"></div><div id="next-slot"></div>
      <button id="leave" class="text-button">End round & return to setup</button>`;
    updateClock();
    $('#answer').focus();
    $('#leave').onclick = () => { showSetup(); $('#start').focus(); };
    $('#answer-form').onsubmit = event => {
      event.preventDefault();
      const result = submitAnswer(session, $('#answer').value, now());
      if (session.status === 'done') { showSummary(); return; }
      if (!result.accepted) {
        if (result.reason === 'invalid') {
          $('#feedback').className = 'feedback invalid';
          $('#feedback').textContent = 'Enter a whole number (0 or greater). No decimals, signs, or expressions.';
          $('#answer').setAttribute('aria-invalid', 'true');
          $('#answer').focus();
        }
        return;
      }
      $('#answer').removeAttribute('aria-invalid');
      $('#answer').disabled = true;
      $('#check').disabled = true;
      $('#feedback').className = `feedback ${result.correct ? 'correct' : 'incorrect'}`;
      $('#feedback').textContent = `${result.correct ? '✓ Correct.' : `Not quite. The answer is ${question.answer}.`} ${question.explanation}`;
      $('#next-slot').innerHTML = `<button id="next" class="primary">${session.index + 1 === session.questions.length ? 'See round summary' : 'Next question'} <span aria-hidden="true">→</span></button>`;
      $('#next').onclick = () => {
        nextQuestion(session, now());
        if (session.status === 'done') showSummary();
        else renderQuestion();
      };
      $('#next').focus();
    };
  }

  function showSummary() {
    stopClock();
    const stats = summary(session);
    const missed = retryQuestions(session);
    area.innerHTML = `<div id="results"><p class="eyebrow">SESSION COMPLETE</p><h2 id="summary-title" tabindex="-1">${session.expired ? 'Time is up. Take a breath.' : 'A little more fluent.'}</h2>
      <p class="card-description">${stats.correct} correct out of ${stats.answered} answered${stats.unanswered ? ` · ${stats.unanswered} unanswered` : ''}. No speed bonus. Every connection counts.</p>
      <div class="stats"><div><strong>${stats.accuracy === null ? '—' : `${stats.accuracy}%`}</strong><span>${stats.accuracy === null ? 'No answers yet' : 'Accuracy'}</span></div><div><strong>${stats.meanMs === null ? '—' : seconds(stats.meanMs)}</strong><span>Mean answer time</span></div></div>
      <p class="small">Answer time excludes time spent reading feedback. Unanswered questions are not included in accuracy or missed-answer retry.</p>
      ${session.records.length ? `<h3>Your connections</h3><ul class="review-list">${session.records.map(record => `<li><div><strong>${record.question.prompt} = ${record.question.answer}</strong><span>${record.correct ? '✓ Correct' : `Review · you entered ${record.answer}`} · ${seconds(record.elapsedMs)}</span>${record.correct ? '' : `<p>${record.question.explanation}</p>`}</div></li>`).join('')}</ul>` : ''}
      <div class="summary-actions">${missed.length ? `<button class="primary" id="retry">Retry ${missed.length} missed ${missed.length === 1 ? 'question' : 'questions'} · untimed</button>` : ''}<button id="again" class="${missed.length ? 'secondary' : 'primary'}">Set up a new round <span aria-hidden="true">→</span></button></div></div>`;
    if (missed.length) $('#retry').onclick = () => begin(missed);
    $('#again').onclick = () => { showSetup(); $('#start').focus(); };
    $('#summary-title').focus();
  }

  showSetup();
  return stopClock;
}
