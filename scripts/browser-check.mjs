// Check the shared entry point and every catalog page in a visible browser.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { games, validateCatalog } from '../games/catalog.js';

const base = process.env.ARCADE_URL || 'http://127.0.0.1:5173/';
const session = 'kelly-catalog-review';
const label = new URL(base).port === '4173' ? 'production' : 'development';
const checks = [];
mkdirSync('verification', { recursive: true });
function browser(...args) {
  const output = execFileSync('agent-browser', ['--session', session, '--headed', ...args], { encoding: 'utf8', timeout: 40000 });
  if (['click', 'select'].includes(args[0])) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
  return output;
}
function evaluate(script) {
  const response = JSON.parse(browser('eval', script, '--json'));
  assert.equal(response.success, true);
  return response.data.result;
}
function verify(name, script) {
  assert.equal(evaluate(script), true, name);
  checks.push(name); console.log(`PASS ${name}`);
}
function open(url) { browser('open', url); }
function catalog() { browser('wait', '.game-card-link'); }
function screenshot(name) { browser('screenshot', '--full', `verification/catalog-${label}-${name}.png`); }

validateCatalog(games);
open(base); catalog();
browser('set', 'viewport', '1360', '1050');
browser('snapshot');
verify('all catalog entries have cards', `document.querySelectorAll('.game-card-link').length === ${games.length}`);
verify('all catalog covers loaded', '[...document.querySelectorAll(".game-card-link img")].every(img => img.complete && img.naturalWidth > 0)');
verify('prototype status is visible', 'document.querySelector(".game-status").textContent.includes("Prototype")');
screenshot('desktop');
for (const game of games) {
  browser('click', `.game-card-link[href="${game.href}"]`);
  browser('wait', 'main');
  verify(`${game.id}: same process and expected route`, `location.origin === ${JSON.stringify(new URL(base).origin)} && location.pathname === ${JSON.stringify(game.href)}`);
  if (game.id === 'snowday-math') {
    browser('wait', '#mode');
    verify('game modes survived the move', 'document.querySelector("#mode").options.length === 4');
    verify('game artwork loaded at its nested route', 'document.querySelector(".room-art").complete && document.querySelector(".room-art").naturalWidth > 0');
    browser('select', '#mode', 'snowdrift-endless'); browser('click', '#start');
    browser('wait', '.math-flake');
    browser('click', '#pause-drift');
    verify('endless prototype starts and pauses after migration', 'document.querySelectorAll(".math-flake").length === 4 && document.querySelector("#pause-drift").textContent === "Resume"');
    screenshot('game');
    browser('set', 'viewport', '390', '844');
    verify('nested game fits at 390px', 'document.documentElement.scrollWidth <= innerWidth');
    screenshot('game-mobile');
    browser('set', 'viewport', '320', '844');
    verify('nested game fits at 320px', 'document.documentElement.scrollWidth <= innerWidth');
    browser('set', 'viewport', '1360', '1050');
  }
  browser('click', 'a[href="/"]'); catalog();
  verify(`${game.id}: return to catalog`, '!!document.querySelector("#catalog-title")');
  open(new URL(game.href, base).href);
  browser('wait', 'a[href="/"]');
  verify(`${game.id}: direct page access`, '[...document.links].some(link => link.getAttribute("href") === "/")');
  browser('click', 'a[href="/"]'); catalog();
}
for (const width of [390, 320]) {
  browser('set', 'viewport', String(width), '844');
  verify(`catalog fits at ${width}px`, 'document.documentElement.scrollWidth <= innerWidth');
  if (width === 390) screenshot('mobile');
}
browser('set', 'viewport', '1360', '1050');
browser('focus', '.game-card-link');
verify('game card accepts keyboard focus', 'document.activeElement.classList.contains("game-card-link")');
browser('press', 'Enter'); browser('wait', 'a[href="/"]');
verify('Enter opens a game from the catalog', 'location.pathname.startsWith("/games/")');
browser('click', 'a[href="/"]'); catalog();
const errors = JSON.parse(browser('errors', '--json'));
assert.deepEqual(errors.data.errors, []);
const a11y = JSON.parse(browser('a11y', '--json'));
assert.equal(a11y.success, true);
assert.equal(a11y.data.counts.violations, 0);
writeFileSync(`verification/catalog-${label}-checks.json`, JSON.stringify({ date: new Date().toISOString(), base, checks, errors: errors.data.errors, a11y: a11y.data.counts }, null, 2));
console.log(`Passed ${checks.length} checks; no browser errors. Accessibility: ${JSON.stringify(a11y.data.counts)}. Browser left open.`);
