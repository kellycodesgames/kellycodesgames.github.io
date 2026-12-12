// Uses the real agent-browser CLI against a running site. No game-state shortcuts.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/games/snowday-math/';
const session = 'snowday-browser-check';
const checks = [];
mkdirSync('verification', { recursive: true });
function browser(...args) {
  const output = execFileSync('agent-browser', ['--session', session, '--headed', ...args], { encoding: 'utf8', timeout: 90000 });
  // A deliberate viewing pause, not a page-loading synchronization mechanism.
  if (['click', 'press', 'fill', 'select'].includes(args[0])) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 700);
  return output;
}
function evaluate(expression) {
  const result = JSON.parse(browser('eval', expression, '--json'));
  assert.equal(result.success, true, result.error);
  return result.data.result;
}
function verify(name, expression) {
  assert.equal(evaluate(expression), true, name);
  checks.push(name);
  console.log(`PASS ${name}`);
}
function correctAnswer() {
  const prompt = evaluate('document.querySelector("#prompt").textContent');
  return String(prompt.startsWith('√') ? Math.sqrt(Number(prompt.slice(1))) : Number(prompt.slice(0, -1)) ** 2);
}
function answer(value) { browser('fill', '#answer', value); browser('press', 'Enter'); }
function screenshot(name) { browser('screenshot', '--full', `verification/${name}.png`); }
function audit(name) {
  const report = JSON.parse(browser('a11y', '--json'));
  assert.equal(report.success, true);
  writeFileSync(`verification/a11y-${name}.json`, JSON.stringify(report, null, 2));
  assert.equal(report.data.counts.violations, 0, `Accessibility violations: ${name}`);
  console.log(`PASS ${name} accessibility scan: zero violations (${report.data.counts.incomplete} incomplete checks)`);
}

try {
  browser('open', url);
  browser('set', 'viewport', '1440', '1100');
  browser('snapshot');
  verify('untimed mode is the default', 'document.querySelector("#mode").value === "practice"');
  screenshot('desktop-setup'); audit('setup');

  // Start with keyboard, then use Enter through the round.
  browser('focus', '#start'); browser('press', 'Enter');
  verify('question input receives keyboard focus', 'document.activeElement.id === "answer"');
  answer('');
  verify('blank input is rejected', 'document.querySelector("#answer").getAttribute("aria-invalid") === "true"');
  answer('1.5');
  verify('decimal input is rejected', 'document.querySelector("#feedback").textContent.includes("whole number")');
  answer('999');
  verify('wrong answer shows correction and locks input', 'document.querySelector("#feedback").textContent.includes("Not quite") && document.querySelector("#answer").disabled');
  verify('Next receives focus', 'document.activeElement.id === "next"');
  screenshot('desktop-feedback');
  browser('press', 'Enter');
  for (let i = 1; i < 10; i++) {
    answer(correctAnswer());
    verify(`question ${i + 1} correct feedback`, 'document.querySelector("#feedback").textContent.includes("Correct")');
    browser('press', 'Enter');
  }
  verify('completed round reports 90% and the missed answer', 'document.querySelector("#results").textContent.includes("90%") && document.querySelector("#results").textContent.includes("999")');
  verify('summary receives focus', 'document.activeElement.id === "summary-title"');
  screenshot('desktop-summary'); audit('summary');
  browser('click', '#retry');
  verify('retry contains just the missed question and no timer', 'document.querySelector("#progress").textContent.includes("1 of 1") && !document.querySelector("#clock")');
  answer(correctAnswer()); browser('press', 'Enter');
  verify('successful retry has 100% accuracy and no retry button', 'document.querySelector("#results").textContent.includes("100%") && !document.querySelector("#retry")');
  browser('click', '#again');
  browser('select', '#range', '20');
  browser('click', '#start');
  verify('restart is a fresh ten-question round', 'document.querySelector("#progress").textContent.includes("1 of 10") && document.querySelector("#feedback").textContent === ""');
  browser('click', '#leave');

  browser('set', 'viewport', '390', '844');
  verify('mobile setup has no horizontal overflow', 'document.documentElement.scrollWidth <= innerWidth');
  screenshot('mobile-setup');
  browser('click', '#start');
  answer('999');
  verify('mobile feedback has no horizontal overflow', 'document.documentElement.scrollWidth <= innerWidth');
  screenshot('mobile-feedback');
  browser('click', '#leave');
  browser('set', 'viewport', '320', '720');
  verify('320px setup has no horizontal overflow', 'document.documentElement.scrollWidth <= innerWidth');

  browser('set', 'media', 'dark', 'reduced-motion');
  browser('reload');
  verify('reduced motion defaults snowfall to off', '!document.querySelector("#snow").checked');
  browser('check', '#snow');
  verify('device preference stops animation even when snow is checked', '[...document.querySelectorAll(".snowfall i")].every(el => getComputedStyle(el).animationName === "none")');
  browser('set', 'media', 'dark', 'no-preference');
  browser('reload');
  browser('uncheck', '#snow');
  verify('snow switch pauses motion', '[...document.querySelectorAll(".snowfall i")].every(el => getComputedStyle(el).animationPlayState === "paused")');
  browser('check', '#snow');
  verify('snow switch enables motion', '[...document.querySelectorAll(".snowfall i")].every(el => getComputedStyle(el).animationPlayState === "running")');

  browser('set', 'viewport', '390', '844');
  browser('select', '#mode', 'timed');
  browser('click', '#start');
  verify('timed round displays a clock', '!!document.querySelector("#clock")');
  answer('999');
  console.log('Waiting for the real 60-second round to expire during feedback…');
  browser('wait', '#results', '--timeout', '75000');
  verify('real timer ends round, preserves submitted mistake, and reports unanswered', 'document.querySelector("#results").textContent.includes("Time is up") && document.querySelector("#results").textContent.includes("9 unanswered") && !!document.querySelector("#retry")');
  screenshot('mobile-timed-summary');
  browser('click', '#retry');
  verify('retry from timed mode is untimed', '!document.querySelector("#clock")');
  answer(correctAnswer()); browser('press', 'Enter');
  browser('click', '#again');
  verify('new-round setup remains available', '!!document.querySelector("#start")');
  browser('set', 'viewport', '1280', '900');
  browser('scroll', 'up', '3000');
  const errors = JSON.parse(browser('errors', '--json'));
  assert.equal(errors.success, true);
  assert.deepEqual(errors.data.errors, [], 'No browser errors expected');
  writeFileSync('verification/browser-errors.json', JSON.stringify(errors, null, 2));
  console.log(JSON.stringify(errors));
  writeFileSync('verification/browser-checks.json', JSON.stringify({ date: new Date().toISOString(), url, checks }, null, 2));
  console.log(`Completed ${checks.length} browser assertions.`);
} finally {
  // Keep the visible browser open so the user can inspect the result.
}
