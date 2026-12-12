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
    <header class="site-header"><a class="brand" href="./" aria-label="Snowday Math home"><span class="brand-mark" aria-hidden="true">❄</span> snowday <span class="brand-sub">/ math arcade</span></a><a class="arcade-link" href="/">← All games</a></header>
    <main>
      <div class="intro"><p class="eyebrow">THE FLUENCY COLLECTION · 01</p><h1>Snowy Square Match<span class="title-star" aria-hidden="true">✳</span></h1><p>Find your rhythm with squares & square roots.</p></div>
      <div class="game-layout">
        <aside class="room-panel" aria-label="Winter study room">
          <div class="study-room ${reducedMotion ? '' : 'snowing'}" aria-hidden="true">
            <img class="room-art" src="${winterRoomUrl}" alt="" width="560" height="480">
            <div class="snowfall">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i};left:${(i * 31 + 7) % 100}%"></i>`).join('')}</div>
            <span class="room-caption">WINTER STUDY SESSION</span>
          </div>
          <div class="room-copy"><p class="eyebrow">ONE SMALL SKILL AT A TIME</p><h2>A quiet place to get fluent.</h2><p>No leaderboard. No rush in practice mode.<br>Just you, the numbers, and a little snow.</p>
            <label class="snow-control"><input type="checkbox" id="snow" ${reducedMotion ? '' : 'checked'}> Falling snow <span class="small">· optional motion</span></label>
            <p class="motion-note">Your device’s reduced-motion setting always stops animation.</p>
          </div>
        </aside>
        <section class="game-card" aria-label="Square Match game"><div id="play-area"></div></section>
      </div>
      <section class="learning-note" aria-label="Learning note"><span aria-hidden="true">↗</span><div><h2>Build the connection, not just the memory.</h2><p>A square is a number multiplied by itself. Its principal square root takes you back: 7 × 7 = 49, so √49 = 7. The symbol √ means the nonnegative root.</p></div></section>
      <section class="collection" aria-label="More mini-games"><p class="eyebrow">NEXT IN THE COLLECTION · NOT PLAYABLE YET</p><div class="collection-grid"><div><span>02 /</span> Factor Finder <small>Factors & divisibility</small></div><div><span>03 /</span> Common Ground <small>Fractions & denominators</small></div><div><span>04 /</span> Number Words <small>Examples & vocabulary</small></div></div></section>
    </main>
    <footer>Independent prerequisite practice for Hunter admissions math. Not affiliated with Hunter. Not a full exam course.<span>No accounts · No saved student data · Sound-free</span></footer>`;
  const $ = selector => root.querySelector(selector);
  const area = $('#play-area');
  $('#snow').addEventListener('change', event => $('.study-room').classList.toggle('snowing', event.target.checked));

  function stopClock() { clearInterval(interval); disposeDrift(); disposeDrift = () => {}; }
  function showSetup() {
    stopClock();
    session = null;
    area.innerHTML = `<p class="eyebrow">SETTLE IN</p><h2>A little snow. A little math.</h2><p class="card-description">Play Snowdrift to keep the window clear, or choose a focused practice round.</p>
      <div class="setup-fields"><label for="mode">Choose your mode</label><select id="mode"><option value="practice">Practice · no timer</option><option value="timed">Fluency · 60 seconds</option><option value="snowdrift">Snowdrift · short game</option><option value="snowdrift-endless">Snowdrift · endless winter (to 900)</option></select>
      <label for="range">Choose your range</label><select id="range" aria-describedby="range-help"><option value="12">Foundations · 0–12 (squares to 144)</option><option value="20">Stretch · 0–20 (squares to 400)</option></select><p id="range-help" class="small"></p></div>
      <div class="session-note"><span aria-hidden="true">✦</span><p><strong>Play or practice. Your choice.</strong><br>Snowdrift: match equal values and build clean streaks to clear piled snowflakes. Short game: 12 pairs. Endless: starts slowly and grows to squares and roots through 900. Practice: 10 questions, untimed or 60 seconds including feedback.</p></div>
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
        disposeDrift = mountSnowdrift(area, { range, endless: mode === 'snowdrift-endless', now, random, onExit: () => { showSetup(); $('#start').focus(); } });
      } else begin(makeRound(range, random), mode === 'timed');
    };
  }

  function begin(questions, timed = false) {
    stopClock();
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
