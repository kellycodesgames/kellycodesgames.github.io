// Real UI verification. Always visible; no clock jumps or injected game state.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const session = 'snowdrift-finish';
const url = process.env.GAME_URL || 'http://127.0.0.1:5173/games/snowday-math/';
const checks = [];
const styles = new Set();
mkdirSync('verification', { recursive: true });
function browser(...args) {
  const output = execFileSync('agent-browser', ['--session', session, '--headed', ...args], { encoding: 'utf8', timeout: 80000 });
  if (['click', 'select', 'check', 'uncheck'].includes(args[0])) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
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
  return read(`[...document.querySelectorAll('.math-flake')].map(f => { const box=f.getBoundingClientRect(); return {id:f.dataset.flake,slot:Number(f.dataset.slot),label:f.querySelector('.flake-label').textContent,style:Number(f.querySelector('svg').dataset.style),width:box.width,height:box.height}; })`)
    .map(f => {
      styles.add(f.style);
      return { ...f, value: f.label.startsWith('√') ? Math.sqrt(Number(f.label.slice(1))) : f.label.endsWith('²') ? Number(f.label.slice(0, -1)) ** 2 : Number(f.label) };
    });
}
function screenshot(name) { browser('screenshot', '--full', `verification/snowdrift-${name}.png`); }
function start(mode = 'snowdrift') {
  browser('open', url); browser('wait', '#mode');
  browser('select', '#mode', mode); browser('click', '#start'); browser('wait', '.math-flake');
}
function pressSlots(slots) {
  // Batch native keys so late-level 6.5s falls are not dominated by CLI startup.
  browser('batch', '--bail', 'focus #snow-window', ...slots.map(slot => `press ${slot + 1}`));
}
function matchingPairs() {
  const flakes = info(); const seen = new Set(); const slots = [];
  for (const a of flakes) {
    if (seen.has(a.value)) continue;
    const b = flakes.find(f => f.id !== a.id && f.value === a.value);
    if (!b) continue; // Its partner is still on the way.
    seen.add(a.value); slots.push(a.slot, b.slot);
  }
  return slots;
}
function clearSnowfall() {
  let slots = matchingPairs();
  if (!slots.length) {
    browser('wait', '--fn', '(() => { const v=t=>t.startsWith("√")?Math.sqrt(Number(t.slice(1))):t.endsWith("²")?Number(t.slice(0,-1))**2:Number(t); const f=[...document.querySelectorAll(".math-flake")].map(e=>v(e.querySelector(".flake-label").textContent)); return f.some(a=>f.some(b=>a===b&&f.indexOf(a)!==f.lastIndexOf(a))); })()', '--timeout', '8000');
    slots = matchingPairs();
  }
  assert.ok(slots.length, 'At least one equal-value pair is visible');
  pressSlots(slots);
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
}
function matchOne() {
  const slots = matchingPairs();
  if (slots.length) { pressSlots(slots.slice(0, 2)); return; }
  clearSnowfall();
}
function wrongPairs(count) {
  let flakes = info();
  if (!flakes.some(a => flakes.some(b => b.value !== a.value))) {
    browser('wait', '--fn', '(() => { const v=t=>t.startsWith("√")?Math.sqrt(Number(t.slice(1))):t.endsWith("²")?Number(t.slice(0,-1))**2:Number(t); const f=[...document.querySelectorAll(".math-flake")].map(e=>v(e.querySelector(".flake-label").textContent)); return f.some(a=>f.some(b=>a!==b)); })()', '--timeout', '8000');
    flakes = info();
  }
  const a = flakes[0]; const b = flakes.find(f => f.value !== a.value);
  assert.ok(b, 'An unequal target is visible for a deliberate mistake');
  pressSlots(Array.from({ length: count }, () => [a.slot, b.slot]).flat());
}
const targetsFit = `(() => { const stage=document.querySelector('#snow-window').getBoundingClientRect(); const boxes=[...document.querySelectorAll('.math-flake')].map(f=>f.getBoundingClientRect()); return boxes.every((a,i)=>a.width>=44&&a.height>=44&&a.left>=stage.left&&a.right<=stage.right&&a.top>=stage.top&&a.bottom<=stage.bottom&&boxes.every((b,j)=>i===j||a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)); })()`;
const spawnOriginsFit = `(() => { const stage=document.querySelector('#snow-window').getBoundingClientRect(); return [...document.querySelectorAll('.math-flake')].every(f=>{ const size=f.getBoundingClientRect().width, x=Number(f.dataset.spawnLeft), y=Number(f.dataset.spawnTop); return Number.isFinite(x)&&Number.isFinite(y)&&y<=stage.height*.25&&x-size/2>=0&&x+size/2<=stage.width; }); })()`;
const labelsFit = `(() => [...document.querySelectorAll('.math-flake,.settled-flake')].every(f => { const label=f.querySelector('.flake-label'); const box=f.getBoundingClientRect(), text=label.getBoundingClientRect(), style=getComputedStyle(label); return text.left>=box.left&&text.right<=box.right&&style.backgroundColor!=='rgba(0, 0, 0, 0)'&&style.color==='rgb(255, 253, 244)'; }))()`;

browser('open', url);
browser('set', 'viewport', '1280', '1050');
browser('set', 'media', 'dark', 'no-preference');
start();
verify('short game keeps four to six SVG snowflakes with an empty 18-flake pile', 'document.querySelectorAll(".math-flake svg").length >= 4 && document.querySelectorAll(".math-flake svg").length <= 6 && document.querySelector("#drift-count").textContent === "0 / 18" && !document.querySelector(".snow-bank")');
verify('targets use transparent backgrounds instead of tiles', '[...document.querySelectorAll(".math-flake")].every(f=>getComputedStyle(f).backgroundColor === "rgba(0, 0, 0, 0)")');
verify('desktop targets fit without overlap', targetsFit);
verify('all spawn origins are randomized within the top quarter', spawnOriginsFit);
const before = read('document.querySelector(".math-flake").style.top');
const leftBefore = read('[...document.querySelectorAll(".math-flake")].map(f=>f.style.left)');
browser('wait', '--fn', `document.querySelector('.math-flake').style.top !== ${JSON.stringify(before)}`);
browser('wait', '1200');
verify('rapid individual spawns maintain four to six spaced flakes from top-quarter origins', `document.querySelectorAll('.math-flake').length>=4 && document.querySelectorAll('.math-flake').length<=6 && ${spawnOriginsFit} && ${targetsFit}`);
verify('flakes drift independently rather than following fixed vertical lanes', `[...document.querySelectorAll('.math-flake')].filter((f,i)=>f.style.left!==${JSON.stringify(leftBefore)}[i]).length>=4`);
verify('flakes occupy staggered fall heights instead of aligned rows', 'new Set([...document.querySelectorAll(".math-flake")].map(f=>f.style.top)).size>=4');
verify('drifting targets remain separate and in the window', targetsFit);
verify('number and root labels are contained in high-contrast badges', labelsFit);
screenshot('desktop-playing');
browser('click', '#pause-drift');
const frozen = read('document.querySelector(".math-flake").style.top');
browser('wait', '700');
verify('pause freezes positions, keeps flakes visible, and disables targets', `document.querySelector('.math-flake').style.top === ${JSON.stringify(frozen)} && [...document.querySelectorAll('.math-flake')].every(f=>f.disabled&&getComputedStyle(f).visibility!=='hidden')`);
browser('click', '#pause-drift');
let flakes = info();
browser('click', `[data-flake="${flakes[0].id}"]`);
verify('pointer click visibly selects a snowflake', 'document.querySelectorAll(".math-flake[aria-pressed=true]").length === 1');
const partner = flakes.find(f => f.id !== flakes[0].id && f.value === flakes[0].value);
const matchedIds = [flakes[0].id, partner.id];
browser('click', `[data-flake="${partner.id}"]`);
verify('pointer match clears a pair', `document.querySelector("#match-count").textContent === "1 / 12" && ${JSON.stringify(matchedIds)}.every(id=>!document.querySelector('[data-flake="'+id+'"]'))`);

// Natural landings must retain the actual flake labels, drawings, and identity.
start();
const originals = info();
assert.ok(originals.length >= 4 && originals.length <= 6);
console.log(`Waiting for the initial ${originals.length}-flake cohort to settle (about 10 seconds)…`);
browser('wait', '--fn', `(() => { const ids=[...document.querySelectorAll('.settled-flake')].map(f=>f.dataset.source); return ${JSON.stringify(originals.map(f=>f.id))}.every(id=>ids.includes(id)); })()`, '--timeout', '20000');
browser('click', '#pause-drift');
const settled = read('[...document.querySelectorAll(".settled-flake")].map(f=>({id:f.dataset.source,label:f.querySelector(".flake-label").textContent,style:Number(f.querySelector("svg").dataset.style),bottom:f.style.bottom,width:f.getBoundingClientRect().width,height:f.getBoundingClientRect().height}))');
const landedOriginals = settled.filter(f => originals.some(o => o.id === f.id));
assert.equal(landedOriginals.length, originals.length);
for (const f of landedOriginals) {
  const original = originals.find(o => o.id === f.id);
  assert.ok(original); assert.equal(f.label, original.label); assert.equal(f.style, original.style);
  assert.equal(f.width, original.width); assert.equal(f.height, original.height);
}
assert.ok(new Set(landedOriginals.map(f => f.bottom)).size >= 2);
verify('pile labels stay readable when paused', `${labelsFit} && getComputedStyle(document.querySelector('#window-overlay')).backgroundColor === 'rgba(0, 0, 0, 0)'`);
checks.push(`${landedOriginals.length} real landings retain identity, style, labels, staggered pile positions, and exact target dimensions`);
console.log('PASS real landings retain identity, style, labels, dimensions, and randomized pile positions');
screenshot('desktop-pile');
// Resume and let the same real stack reach the top without artificial time jumps.
browser('click', '#pause-drift');
browser('wait', '#drift-result', '--timeout', '60000');
verify('a full real-flake pile ends the short game at eighteen', 'document.querySelectorAll(".settled-flake").length === 18 && document.querySelector("#drift-count").textContent === "18 / 18" && document.querySelector("#drift-result").textContent.includes("covered")');
screenshot('desktop-loss');
browser('click', '#restart-drift');
verify('restart empties the pile and streak', '!document.querySelector(".settled-flake") && document.querySelector("#streak-count").textContent === "0"');
while (read('Number(document.querySelector("#match-count").textContent.split(" /")[0])') < 12) clearSnowfall();
verify('short game wins after twelve keyboard matches', 'document.querySelector("#match-count").textContent === "12 / 12" && document.querySelector("#drift-result").textContent.includes("clear") && !document.querySelector(".math-flake")');
screenshot('desktop-win');

start('snowdrift-endless');
verify('endless begins slowly with two pairs and bases zero to five', 'document.querySelectorAll(".math-flake").length === 4 && document.querySelector("#level-info").textContent.includes("0–5") && document.querySelector("#level-info").textContent.includes("18.0s")');
console.log('Making twelve deliberate wrong pairs to test visible bonus clearing…');
wrongPairs(12);
verify('wrong pairs pile copies and reset the streak', 'document.querySelectorAll(".settled-flake").length === 12 && document.querySelector("#streak-count").textContent === "0"');
screenshot('bonus-before');
for (let i = 0; i < 4; i++) matchOne();
verify('four clean matches remove four ordinary pile flakes', 'document.querySelectorAll(".settled-flake").length === 8 && document.querySelector("#streak-count").textContent === "4"');
matchOne();
verify('fifth clean match immediately clears one ordinary and four bonus flakes', 'document.querySelectorAll(".settled-flake").length === 3 && document.querySelector("#streak-count").textContent === "5" && document.querySelector("#snowdrift-feedback").textContent.includes("4 extra")');
screenshot('bonus-after');
matchOne(); // Finish this snowfall so unequal targets are available again.
wrongPairs(1);
verify('a wrong pair breaks an established clean streak', 'document.querySelector("#streak-count").textContent === "0"');
while (read('Number(document.querySelector("#match-count").textContent)') < 38) {
  clearSnowfall();
  verify(`endless progression at ${read('document.querySelector("#match-count").textContent')} pairs`, '!document.querySelector("#drift-result") && document.querySelectorAll(".math-flake").length <= 6');
}
browser('wait', '--fn', 'document.querySelectorAll(".math-flake").length === 6', '--timeout', '15000');
verify('endless reaches three pairs, bases thirty, and the 6.5-second speed cap', 'document.querySelectorAll(".math-flake").length === 6 && document.querySelector("#level-info").textContent.includes("0–30") && document.querySelector("#level-info").textContent.includes("6.5s")');
flakes = info();
assert.ok(flakes.every(f => f.value <= 900 && f.value >= 0));
console.log(`Observed ${styles.size} of 12 randomly selected drawings.`);
screenshot('endless-level-eight');
browser('click', '#pause-drift');

// The hardest layout still needs large, separate targets on a narrow screen.
browser('set', 'viewport', '390', '844');
browser('check', '#low-motion');
browser('click', '#pause-drift');
browser('wait', '700');
verify('six-target mobile layout remains separate while moving', targetsFit);
verify('resized mobile spawn origins remain in the top quarter', spawnOriginsFit);
verify('all mobile math labels remain fully visible in high-contrast badges', labelsFit);
verify('390px layout has no horizontal overflow', 'document.documentElement.scrollWidth <= innerWidth');
screenshot('mobile-level-eight');
browser('click', '#pause-drift');
browser('set', 'viewport', '320', '844');
browser('wait', '300');
verify('320px layout has no horizontal overflow and targets remain separate', `document.documentElement.scrollWidth <= innerWidth && ${targetsFit} && ${spawnOriginsFit}`);
verify('320px math labels remain contained and readable', labelsFit);
browser('set', 'media', 'dark', 'reduced-motion');
browser('wait', '--fn', 'document.querySelector("#low-motion").disabled');
verify('device reduced motion requires still flakes', 'document.querySelector("#low-motion").checked && document.querySelector("#low-motion").disabled');
browser('click', '#pause-drift');
const fixed = read('document.querySelector(".math-flake").style.top');
const life = read('document.querySelector(".flake-life").style.width');
browser('wait', '400');
verify('reduced-motion targets stay still while time bars run', `document.querySelector('.math-flake').style.top === ${JSON.stringify(fixed)} && document.querySelector('.flake-life').style.width !== ${JSON.stringify(life)}`);
browser('click', '#pause-drift');
screenshot('mobile-still-paused');

// Final checks use a fresh slow game, keeping audits out of live late-level time.
start('snowdrift-endless');
verify('new endless round resets level, count, and pile', 'document.querySelectorAll(".math-flake").length === 4 && document.querySelector("#match-count").textContent === "0" && document.querySelector("#level-info").textContent.includes("Level 1") && !document.querySelector(".settled-flake")');
wrongPairs(18);
verify('endless also ends when eighteen flakes fill the window', 'document.querySelectorAll(".settled-flake").length === 18 && document.querySelector("#drift-result").textContent.includes("covered")');
screenshot('endless-mobile-loss');
browser('click', '#restart-drift');
verify('restart after endless loss returns to the initial four targets', 'document.querySelectorAll(".math-flake").length === 4 && document.querySelector("#match-count").textContent === "0"');
browser('click', '#exit-drift');
browser('select', '#mode', 'practice'); browser('click', '#start');
verify('untimed practice is still accessible', '!!document.querySelector("#answer") && !document.querySelector("#snow-window")');
browser('click', '#leave');
browser('select', '#mode', 'timed'); browser('click', '#start');
verify('timed practice is still accessible', '!!document.querySelector("#clock") && !!document.querySelector("#answer")');
browser('click', '#leave');
browser('set', 'viewport', '1280', '1050');
browser('set', 'media', 'dark', 'no-preference');
browser('select', '#mode', 'snowdrift-endless'); browser('click', '#start');
const originalTab = JSON.parse(browser('tab', '--json')).data.tabs.find(tab => tab.active).tabId;
browser('tab', 'new', 'about:blank');
const extraTab = JSON.parse(browser('tab', '--json')).data.tabs.find(tab => tab.active).tabId;
browser('tab', originalTab);
browser('wait', '--fn', 'document.querySelector("#pause-drift").textContent === "Resume"');
verify('leaving the tab automatically pauses without auto-resuming', 'document.querySelector("#pause-drift").textContent === "Resume"');
browser('tab', 'close', extraTab);
const a11y = JSON.parse(browser('a11y', '--json'));
writeFileSync('verification/snowdrift-a11y.json', JSON.stringify(a11y, null, 2));
assert.equal(a11y.success, true);
console.log('Accessibility counts:', a11y.data.counts);
assert.equal(a11y.data.counts.violations, 0);
const errors = JSON.parse(browser('errors', '--json'));
assert.deepEqual(errors.data.errors, []);
writeFileSync('verification/snowdrift-checks.json', JSON.stringify({ date: new Date().toISOString(), url, checks, observedStyles: [...styles].sort((a,b)=>a-b), errors: errors.data.errors, a11y: a11y.data.counts }, null, 2));
browser('scrollintoview', '#snow-window');
console.log(`Completed ${checks.length} assertions. Visible browser left open, game paused.`);
