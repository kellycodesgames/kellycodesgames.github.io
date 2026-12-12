import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const session = 'snowdrift-review';
const url = process.env.GAME_URL || 'http://127.0.0.1:5173/games/snowday-math/';
const checks = [];
mkdirSync('verification', { recursive: true });
function browser(...args) {
  const output = execFileSync('agent-browser', ['--session', session, '--headed', ...args], { encoding: 'utf8', timeout: 60000 });
  if (['click', 'press', 'select'].includes(args[0])) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 350);
  return output;
}
function read(expression) {
  const response = JSON.parse(browser('eval', expression, '--json'));
  assert.equal(response.success, true);
  return response.data.result;
}
function verify(name, expression) {
  assert.equal(read(expression), true, name);
  checks.push(name); console.log(`PASS ${name}`);
}
function info() {
  return read(`[...document.querySelectorAll('.math-flake')].map(f => ({id:f.dataset.flake,slot:f.dataset.slot,label:f.querySelector('.flake-label').textContent}))`)
    .map(f => ({ ...f, value: f.label.startsWith('√') ? Math.sqrt(Number(f.label.slice(1))) : f.label.endsWith('²') ? Number(f.label.slice(0, -1)) ** 2 : Number(f.label) }));
}
function screenshot(name) { browser('screenshot', '--full', `verification/snowdrift-${name}.png`); }
function start() {
  browser('open', url); browser('select', '#mode', 'snowdrift'); browser('click', '#start');
}
function tap(f) { browser('click', `[data-flake="${f.id}"]`); }

browser('set', 'viewport', '1280', '1000');
browser('set', 'media', 'dark', 'no-preference');
start();
verify('Snowdrift starts with six flakes and zero snow', 'document.querySelectorAll(".math-flake").length === 6 && document.querySelector("#drift-count").textContent === "0 / 8"');
const before = read('document.querySelector(".math-flake").style.top');
browser('wait', '--fn', `document.querySelector('.math-flake').style.top !== ${JSON.stringify(before)}`);
verify('flakes have moved down the window', `document.querySelector('.math-flake').style.top !== ${JSON.stringify(before)}`);
verify('tap targets do not overlap', `(() => { const boxes = [...document.querySelectorAll('.math-flake')].map(f=>f.getBoundingClientRect()); return boxes.every((a,i)=>boxes.every((b,j)=>i===j || a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom)); })()`);
screenshot('desktop-playing');
browser('click', '#pause-drift');
const frozen = read('document.querySelector(".math-flake").style.top');
// Deliberate observation pause to verify frozen positions against real time.
browser('wait', '1200');
verify('pause freezes flake positions', `document.querySelector('.math-flake').style.top === ${JSON.stringify(frozen)}`);
verify('pause disables targets', '[...document.querySelectorAll(".math-flake")].every(f=>f.disabled)');
screenshot('desktop-paused');
browser('click', '#pause-drift');
let flakes = info();
const first = flakes[0]; const wrong = flakes.find(f => f.value !== first.value);
tap(first); tap(wrong);
verify('incorrect pair adds snow and explains the mismatch', 'document.querySelector("#drift-count").textContent === "1 / 8" && document.querySelector("#snowdrift-feedback").textContent.includes("not equal")');
const partner = flakes.find(f => f.id !== first.id && f.value === first.value);
tap(first); tap(partner);
verify('matching pair clears flakes and melts snow', 'document.querySelectorAll(".math-flake").length === 4 && document.querySelector("#drift-count").textContent === "0 / 8"');

// Fresh round for a complete win using keyboard controls, rather than state injection.
browser('click', '#exit-drift'); browser('click', '#start');
for (let i = 0; i < 12; i++) {
  flakes = info();
  const a = flakes[0]; const b = flakes.find(f => f.id !== a.id && f.value === a.value);
  browser('focus', '#snow-window');
  browser('press', String(Number(a.slot) + 1));
  browser('press', String(Number(b.slot) + 1));
  verify(`keyboard match ${i + 1}`, `document.querySelector('#match-count').textContent === '${i + 1} / 12'`);
}
verify('twelve matches win with no remaining targets', 'document.querySelector("#drift-result").textContent.includes("clear") && !document.querySelector(".math-flake")');
browser('click', '#drift-review summary');
screenshot('desktop-win');
browser('click', '#restart-drift');
verify('restart clears scores', 'document.querySelector("#match-count").textContent === "0 / 12" && document.querySelector("#drift-count").textContent === "0 / 8"');

browser('click', '#exit-drift');
browser('set', 'viewport', '390', '844');
browser('click', '#start');
verify('mobile fits without horizontal overflow', 'document.documentElement.scrollWidth <= innerWidth');
verify('mobile targets are at least 44px wide and high', '[...document.querySelectorAll(".math-flake")].every(f => {const r=f.getBoundingClientRect();return r.width>=44&&r.height>=44;})');
screenshot('mobile-playing');
browser('click', '#pause-drift');
browser('check', '#low-motion');
browser('click', '#pause-drift');
const still = read('document.querySelector(".math-flake").style.top');
browser('wait', '700');
verify('still-flake option keeps targets in place', `document.querySelector('.math-flake').style.top === ${JSON.stringify(still)}`);
browser('click', '#pause-drift');
browser('set', 'viewport', '320', '720');
verify('320px window fits without horizontal overflow', 'document.documentElement.scrollWidth <= innerWidth');
browser('set', 'media', 'dark', 'reduced-motion');
browser('wait', '--fn', 'document.querySelector("#low-motion").disabled');
verify('device reduced-motion setting forces still flakes', 'document.querySelector("#low-motion").checked && document.querySelector("#low-motion").disabled');
browser('click', '#exit-drift'); browser('click', '#start');
verify('new round honors reduced-motion preference', 'document.querySelector("#low-motion").checked');
console.log('Waiting for real missed flakes to build a covering drift…');
browser('wait', '#drift-result', '--timeout', '40000');
verify('real missed flakes cover the window and end the game', 'document.querySelector("#drift-result").textContent.includes("covered") && document.querySelector("#drift-count").textContent === "8 / 8"');
browser('click', '#drift-review summary');
screenshot('mobile-loss');

browser('click', '#exit-drift');
browser('select', '#mode', 'practice'); browser('click', '#start');
verify('original practice mode is still available', '!!document.querySelector("#answer") && !document.querySelector("#snow-window")');
browser('click', '#leave');
browser('set', 'viewport', '1280', '1000');
browser('set', 'media', 'dark', 'no-preference');
browser('select', '#mode', 'snowdrift'); browser('click', '#start');
// Audit while paused so this slow operation cannot cause an accidental game loss.
browser('click', '#pause-drift');
const a11y = JSON.parse(browser('a11y', '--json'));
writeFileSync('verification/snowdrift-a11y.json', JSON.stringify(a11y, null, 2));
assert.equal(a11y.success, true);
console.log('Accessibility counts:', a11y.data.counts);
assert.equal(a11y.data.counts.violations, 0);
const errors = JSON.parse(browser('errors', '--json'));
assert.deepEqual(errors.data.errors, []);
writeFileSync('verification/snowdrift-checks.json', JSON.stringify({ date: new Date().toISOString(), url, checks, errors: errors.data.errors }, null, 2));
browser('scrollintoview', '#snow-window');
console.log(`Completed ${checks.length} assertions. Visible window left open, game paused.`);
