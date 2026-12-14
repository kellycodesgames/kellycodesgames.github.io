import { createRace, RACE_LAPS, startRace, submitFactor, tick, standing, createMoments, nextMoments } from './game.js';

import { mountOval } from './oval.js';

const byId = id => document.getElementById(id);
const drawOval = mountOval(byId('track'));
const elements = {
  raceStatus: byId('race-status'), startPanel: byId('start-panel'), startButton: byId('start-race'),
  actions: byId('race-actions'), pause: byId('pause'), restart: byId('restart'),
  playerLap: byId('player-lap'), opponentLap: byId('opponent-lap'),
  playerDistance: byId('player-distance'), opponentDistance: byId('opponent-distance'),
  playerProgress: byId('player-progress'), opponentProgress: byId('opponent-progress'),
  raceClock: byId('race-clock'), target: byId('target-number'), factorCount: byId('factor-count'),
  form: byId('factor-form'), input: byId('factor-answer'), submit: byId('submit-factor'),
  newNumber: byId('new-number'), found: byId('found-factors'), feedback: byId('feedback'),
  boostTitle: byId('boost-title'), boostCopy: byId('boost-copy'), boostMeter: byId('boost-meter'),
  raceAgain: byId('race-again'),
  layout: document.querySelector('.game-layout'), trackPanel: document.querySelector('.track-panel'), card: document.querySelector('.game-card'),
  console: byId('infield-console'), numberPanel: document.querySelector('.number-panel'),
  gap: byId('race-gap'), callout: byId('race-callout'),
};

let race = createRace();
let lastFrame = null;
let animationFrame = 0;

let paused = false;
let moments = createMoments();
let calloutTimer = 0;

// On wide screens the number and answer box sit inside the oval, so the race circles around where you type.
const wide = matchMedia('(min-width: 921px) and (min-height: 641px)');
function placeConsole() {
  const inside = wide.matches;
  elements.layout.classList.toggle('console-mode', inside);
  if (inside && elements.numberPanel.parentElement !== elements.console) {
    elements.console.append(elements.numberPanel, elements.form);
  } else if (!inside && elements.numberPanel.parentElement === elements.console) {
    elements.card.querySelector('.instruction').after(elements.numberPanel, elements.form);
  }
  if (!inside) return;
  const infield = elements.trackPanel.querySelector('#infield').getBoundingClientRect();
  const panel = elements.trackPanel.getBoundingClientRect();
  Object.assign(elements.console.style, {
    left: `${infield.left - panel.left}px`, top: `${infield.top - panel.top}px`,
    width: `${infield.width}px`, height: `${infield.height}px`,
  });
}

function showMoment(text) {
  elements.callout.textContent = text;
  elements.callout.hidden = false;
  elements.callout.classList.remove('pop');
  void elements.callout.offsetWidth;
  elements.callout.classList.add('pop');
  clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => { elements.callout.hidden = true; }, 2000);
}

function setControls(enabled) {
  elements.input.disabled = !enabled;
  elements.submit.disabled = !enabled;
  elements.newNumber.disabled = !enabled;
}

function togglePause() {
  if (race.status !== 'racing') return;
  paused = !paused;
  elements.pause.textContent = paused ? 'Resume' : 'Pause';
  setControls(!paused);
  if (paused) {
    cancelAnimationFrame(animationFrame);
    elements.raceStatus.textContent = 'PAUSED';
  } else {
    lastFrame = null;
    elements.input.focus({ preventScroll: true });
    animationFrame = requestAnimationFrame(animate);
  }
}

function formatClock(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function renderRace() {
  const playerLap = Math.min(RACE_LAPS, Math.floor(race.playerProgress) + 1);
  const opponentLap = Math.min(RACE_LAPS, Math.floor(race.opponentProgress) + 1);
  elements.playerLap.textContent = race.playerProgress >= RACE_LAPS ? 'FINISH' : `Lap ${playerLap} / ${RACE_LAPS}`;
  elements.opponentLap.textContent = race.opponentProgress >= RACE_LAPS ? 'FINISH' : `Lap ${opponentLap} / ${RACE_LAPS}`;
  elements.playerDistance.textContent = `${Math.round(race.playerProgress / RACE_LAPS * 100)}%`;
  elements.opponentDistance.textContent = `${Math.round(race.opponentProgress / RACE_LAPS * 100)}%`;
  elements.playerProgress.value = race.playerProgress;
  elements.opponentProgress.value = race.opponentProgress;
  elements.raceClock.textContent = formatClock(race.elapsedMs);
  drawOval(race);
  if (race.status === 'racing') {
    const now = standing(race);
    elements.raceStatus.textContent = now.leader === 'even' ? 'NECK AND NECK' : now.label;
    elements.gap.textContent = now.label;
    elements.layout.dataset.leader = now.leader; // the answer box glows in the leader's color
    const latest = nextMoments(moments, race).at(-1);
    if (latest) showMoment(latest);
  } else {
    delete elements.layout.dataset.leader;
    elements.gap.textContent = '';
  }
  if (race.boostRemainingMs > 0) {
    elements.boostTitle.textContent = `${race.boostMultiplier.toFixed(2)}× SPEED BURST`;
    elements.boostCopy.textContent = `Factor-rich number! ${Math.ceil(race.boostRemainingMs / 1000)} seconds remaining.`;
  } else {
    elements.boostTitle.textContent = 'SPEED BURST';
    elements.boostCopy.textContent = 'Find every factor to earn a burst.';
  }
  elements.boostMeter.value = race.boostRemainingMs;
}

function renderChallenge() {
  elements.target.textContent = race.target;
  elements.factorCount.textContent = `${race.foundFactors.length} of ${race.allFactors.length} factors found`;
  elements.found.replaceChildren();
  if (!race.foundFactors.length) {
    const empty = document.createElement('span');
    empty.className = 'empty-chip';
    empty.textContent = 'None yet';
    elements.found.append(empty);
  } else {
    for (const factor of [...race.foundFactors].sort((a, b) => a - b)) {
      const chip = document.createElement('span');
      chip.textContent = factor;
      elements.found.append(chip);
    }
  }
}

function setFeedback(message, kind = '') {
  elements.feedback.textContent = message;
  elements.feedback.className = `feedback${kind ? ` ${kind}` : ''}`;
}

function finishRace() {
  cancelAnimationFrame(animationFrame);
  const won = race.status === 'won';
  const tie = race.status === 'tie';
  elements.raceStatus.textContent = tie ? 'DEAD HEAT' : won ? 'YOU WIN' : 'COMPUTER WINS';
  elements.raceStatus.classList.toggle('winner', won);
  elements.actions.hidden = true;
  elements.raceAgain.hidden = false;
  setControls(false);
  if (tie) return setFeedback('Dead heat! You crossed the finish line together.');
  setFeedback(won ? 'You crossed the finish line first—what a sprint!' : 'The computer reached the finish first. Try another race!', won ? 'success' : 'incorrect');
}

function animate(now) {
  if (paused || race.status !== 'racing') return;
  if (lastFrame !== null) {
    tick(race, Math.min(100, now - lastFrame));
    renderRace();
    if (race.status !== 'racing') {
      finishRace();
      return;
    }
  }
  lastFrame = now;
  animationFrame = requestAnimationFrame(animate);
}

function beginRace() {
  if (!startRace(race)) return;
  elements.startPanel.hidden = true;
  elements.raceAgain.hidden = true;
  elements.raceStatus.textContent = 'RACING';
  elements.actions.hidden = false;
  elements.pause.textContent = 'Pause';
  paused = false;
  setControls(true);
  elements.input.focus({ preventScroll: true });
  lastFrame = null;
  animationFrame = requestAnimationFrame(animate);
  setFeedback('Race on! Type a factor and press Enter.');
}

function handleAnswer(answer) {
  if (paused || race.status !== 'racing') return;
  const result = submitFactor(race, answer);
  renderChallenge();
  renderRace();
  if (result.type === 'invalid') {
    setFeedback('Enter a positive whole-number factor, or N for a new number.', 'incorrect');
  } else if (result.type === 'incorrect') {
    setFeedback(`${answer} is not a new factor of ${result.target}. Your pace drops.`, 'incorrect');
  } else if (result.type === 'skipped') {
    setFeedback(`New number: ${result.target}. No speed penalty for switching challenges.`);
  } else if (result.type === 'complete') {
    setFeedback(`All ${result.factorCount} factors found! Your ${result.boostMultiplier.toFixed(2)}× speed burst is on.`, 'success');
  } else if (result.type === 'correct') {
    setFeedback(`${result.factor} is a factor! Pace up—${race.foundFactors.length} of ${race.allFactors.length} found.`, 'success');
  }
  elements.input.value = '';
  if (race.status === 'racing') elements.input.focus();
}

elements.startButton.addEventListener('click', beginRace);
elements.form.addEventListener('submit', event => {
  event.preventDefault();
  if (!elements.input.value.trim()) {
    elements.input.focus();
    return;
  }
  handleAnswer(elements.input.value);
});
elements.newNumber.addEventListener('click', () => handleAnswer('N'));
elements.input.addEventListener('keydown', event => {
  if (event.key.toLowerCase() === 'n' && !event.ctrlKey && !event.metaKey && !event.repeat) {
    event.preventDefault();
    handleAnswer('N');
  }
});
elements.pause.addEventListener('click', togglePause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused) togglePause();
});
function restart() {
  cancelAnimationFrame(animationFrame);
  race = createRace();
  moments = createMoments();
  clearTimeout(calloutTimer);
  elements.callout.hidden = true;
  lastFrame = null;
  elements.raceStatus.textContent = 'READY';
  elements.raceStatus.classList.remove('winner');
  elements.input.value = '';
  renderChallenge();
  renderRace();
  beginRace();
}
elements.raceAgain.addEventListener('click', restart);
elements.restart.addEventListener('click', restart);

wide.addEventListener?.('change', placeConsole);
addEventListener('resize', placeConsole);
placeConsole();
renderChallenge();
renderRace();
