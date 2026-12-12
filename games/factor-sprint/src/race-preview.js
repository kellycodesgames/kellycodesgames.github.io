import { createRace, startRace, submitFactor, tick, RACE_LAPS } from './game.js';
import { mountOval } from './oval.js';

const $ = selector => document.querySelector(selector);
const drawOval = mountOval($('#track'));
const answer = $('#answer');
let race, demo, paused, last, frame, nextAnswer;

function distance(id, progress) {
  $('#' + id + '-m').textContent = `${Math.min(progress >= RACE_LAPS ? 3000 : 2999, Math.round(progress * 1000))} m`;
  $('#' + id + '-meter').value = progress * 1000;
}
function render() {
  drawOval(race);
  distance('you', race.playerProgress);
  distance('cpu', race.opponentProgress);
  const lead = Math.round((race.playerProgress - race.opponentProgress) * 1000);
  $('#lead').textContent = paused ? 'Paused' : !lead ? 'Neck and neck' : `${lead > 0 ? 'You' : 'CPU'} +${Math.abs(lead)} m`;
  $('#speed').textContent = `Pace ${race.speed.toFixed(2)}×`;
  $('#burst').textContent = race.boostRemainingMs ? `Burst · ${(race.boostRemainingMs / 1000).toFixed(1)}s` : '';
}
function target() {
  $('#heading').innerHTML = `Factors of <strong id="target">${race.target}</strong>`;
  $('#found').textContent = `Found ${race.foundFactors.length}/${race.allFactors.length} · ${race.foundFactors.join(', ') || 'None yet'}`;
}
function enter(value) {
  if (paused || race.status !== 'racing') return;
  const result = submitFactor(race, value);
  const messages = {
    correct: `${value} is a factor. Speed up!`, incorrect: 'Not a new factor. Your pace dropped.',
    skipped: 'New number. Your pace stays the same.', invalid: 'Enter a whole number or N.',
    complete: `All factors found! ${race.boostMultiplier.toFixed(2)}× burst for 5 seconds.`
  };
  $('#message').textContent = messages[result.type];
  answer.value = '';
  target();
}
function finish() {
  const win = race.status === 'won';
  const result = race.status === 'tie' ? 'Dead heat!' : win ? (demo ? 'Orange wins!' : 'You win!') : 'Computer wins';
  $('#heading').textContent = result;
  $('#lead').textContent = result;
  $('#lap').textContent = 'FINISH';
  $('#message').className = win ? 'win' : 'loss';
  $('#message').textContent = `${(race.elapsedMs / 1000).toFixed(1)} seconds · ${Math.round(1000 * Math.abs(race.playerProgress - race.opponentProgress))} m apart at the finish.`;
  $('#running').hidden = $('form').hidden = $('#found').hidden = $('.pace').hidden = true;
  $('#ready').hidden = false;
  $('#start').textContent = 'Race again';
  $('#start').focus({ preventScroll: true });
}
function update(now) {
  const delta = Math.min(100, now - last);
  last = now;
  tick(race, delta);
  if (demo && race.elapsedMs >= nextAnswer && race.status === 'racing') {
    const available = race.allFactors.filter(n => !race.foundFactors.includes(n));
    enter(available[0]);
    nextAnswer += 1800 + Math.random() * 1400;
  }
  render();
  if (race.status === 'racing') frame = requestAnimationFrame(update);
  else finish();
}
function begin(watch) {
  cancelAnimationFrame(frame);
  race = createRace();
  startRace(race);
  demo = watch;
  paused = false;
  nextAnswer = 1700;
  $('#mode').textContent = demo ? 'DEMO · AUTOMATIC ANSWERS' : 'YOU · ORANGE LANE';
  $('#pause').textContent = 'Pause';
  $('#ready').hidden = $('#hint').hidden = true;
  $('form').hidden = $('#next').hidden = demo;
  $('#running').hidden = $('#found').hidden = $('.pace').hidden = false;
  $('#reset').textContent = demo ? 'Play instead' : 'Restart';
  $('#message').className = '';
  $('#message').textContent = demo ? 'Orange is entering factors automatically.' : 'Enter factors to gain speed. Press N for a new number.';
  answer.disabled = $('#next').disabled = $('form button').disabled = false;
  answer.value = '';
  target(); render();
  if (!watch) answer.focus({ preventScroll: true });
  last = performance.now();
  frame = requestAnimationFrame(update);
}
function toggle() {
  if (race?.status !== 'racing') return;
  paused = !paused;
  answer.disabled = $('#next').disabled = $('form button').disabled = paused;
  $('#pause').textContent = paused ? 'Resume' : 'Pause';
  if (paused) cancelAnimationFrame(frame);
  else {
    last = performance.now();
    frame = requestAnimationFrame(update);
    if (!demo) answer.focus({ preventScroll: true });
  }
  render();
}
$('#start').onclick = $('#reset').onclick = () => begin(false);
$('#demo').onclick = () => begin(true);
$('#pause').onclick = toggle;
$('#next').onclick = () => { enter('N'); answer.focus(); };
$('form').onsubmit = event => { event.preventDefault(); enter(answer.value); answer.focus(); };
answer.onkeydown = event => {
  if (event.key.toLowerCase() === 'n' && !event.ctrlKey && !event.metaKey) { event.preventDefault(); enter('N'); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused) toggle(); });
