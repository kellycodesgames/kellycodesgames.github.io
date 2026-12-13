// Browser checks for Prime Slalom, run in a real (hidden) Chromium browser with Playwright.
//
// Run from the repository root:
//   NODE_PATH="$(npm root -g)" node --test games/prime-slalom/checks/browser.check.mjs
//
// Playwright is not a dependency of this repository; these checks were written for an environment
// where it is installed globally. The file is named *.check.mjs so the repository's Vitest run skips it.
// A tiny built-in web server stands in for Vite: it serves the repository and handles the two
// Vite-only features other pages use (CSS imported from JavaScript and `?raw` imports).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    const text = () => fs.readFileSync(file, 'utf8');
    if (url.searchParams.has('raw')) { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(`export default ${JSON.stringify(text())};`); }
    if (file.endsWith('.css') && req.headers['sec-fetch-dest'] === 'script') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      return res.end(`const s=document.createElement('style');s.textContent=${JSON.stringify(text())};document.head.append(s);`);
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

let server, browser, base;
const errors = [];
before(async () => { server = await serve(); base = `http://127.0.0.1:${server.address().port}`; browser = await chromium.launch(); });
after(async () => { await browser?.close(); server?.close(); });

// ?checks exposes the run for these checks; &speed=N runs the slope N times faster.
async function open(query = '?checks&speed=6', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, ...options });
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/games/prime-slalom/${query}`);
  await page.waitForSelector('#start-run');
  return page;
}
const state = page => page.evaluate(() => { const r = window.primeSlalom.run; return r && { next: r.next, over: r.over, target: r.target, time: r.time, penalties: r.penalties, level: r.level, mode: r.mode, misses: r.misses.length, rows: r.rows.length, challenge: r.challenge.key, speed: r.speed }; });
async function start(page, trail = 'green', mode = 'race') {
  await page.check('input[name=find][value=prime]');
  await page.check(`input[name=trail][value=${trail}]`);
  await page.check(`input[name=mode][value=${mode}]`);
  await page.click('#start-run');
  await page.waitForSelector('#run-panel:not([hidden])');
}
// Start a divisibility run, e.g. startDiv(page, 4).
async function startDiv(page, divisor, mode = 'race') {
  await page.check('input[name=find][value=divisible]');
  await page.check(`input[name=divisor][value="${divisor}"]`);
  await page.check(`input[name=mode][value=${mode}]`);
  await page.click('#start-run');
  await page.waitForSelector('#run-panel:not([hidden])');
}
const laneFor = (page, want) => page.evaluate(w => { const r = window.primeSlalom.run; const row = r.rows[r.next]; return row.numbers.findIndex((n, i) => (i === row.answerLane) === (w === 'right')); }, want);
// Play by pressing 1/2/3 for each row. plan[i] = 'right' | 'wrong' (missing = right).
async function playRace(page, plan = []) {
  let seen = -1;
  for (let t = 0; t < 900; t++) {
    const s = await state(page);
    if (s.over) return s;
    if (s.next !== seen && s.next < s.rows) { seen = s.next; await page.keyboard.press(String(await laneFor(page, plan[s.next] || 'right') + 1)); }
    await page.waitForTimeout(40);
  }
  throw new Error('run did not end');
}
const trailOpen = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('input[name=trail]')].map(i => [i.value, !i.disabled])));
const divisorOpen = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('input[name=divisor]')].map(i => [i.value, !i.disabled])));

describe('Prime Slalom page', () => {
  it('loads with a title and a link back to the arcade', async () => {
    const page = await open('');
    assert.match(await page.title(), /Prime Slalom/);
    assert.equal(await page.getAttribute('a.arcade-link', 'href'), '/');
    await page.close();
  });

  it('offers Easiest, More difficult and Full mountain, with Black diamond locked', async () => {
    const page = await open();
    assert.deepEqual(await trailOpen(page), { green: true, blue: true, black: false, full: true });
    const labels = await page.$$eval('input[name=trail]', inputs => inputs.map(i => i.closest('label').textContent.replace(/\s+/g, ' ').trim()));
    assert.ok(labels[0].startsWith('Easiest') && labels[1].startsWith('More difficult') && labels[2].startsWith('Black diamond') && labels[3].startsWith('Full mountain'), JSON.stringify(labels));
    assert.doesNotMatch(await page.textContent('#start-panel'), /Green circle|Blue square/);
    await page.close();
  });

  it('draws 3 flags per row with numbers students can tap (at least 44 px wide)', async () => {
    const page = await open();
    await start(page);
    const flags = await page.$$eval('#slope .row:first-of-type .flag', els => els.map(e => ({ text: e.textContent.trim(), w: e.getBoundingClientRect().width, label: e.getAttribute('aria-label') })));
    assert.equal(flags.length, 3);
    assert.ok(flags.every(f => /^\d+$/.test(f.text) && f.w >= 44 && /^Flag [123]: \d+$/.test(f.label)), JSON.stringify(flags));
    assert.equal(await page.$$eval('#slope .row', rows => rows.length), 20);
    await page.close();
  });

  it('tapping a flag, number keys and arrow keys all steer toward a flag', async () => {
    const page = await open('?checks&speed=0.2');
    await start(page);
    // Flags never stop moving, so click with the mouse at the flag's current position, as a student would.
    const box = await page.$eval('#slope .row.next .flag[data-lane="2"] .panel', e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    await page.mouse.click(box.x, box.y);
    assert.equal((await state(page)).target, 2);
    assert.equal(await page.$$eval('#slope .row.next .flag.picked', els => els.map(e => e.dataset.lane).join()), '2');
    await page.keyboard.press('1'); assert.equal((await state(page)).target, 0);
    await page.keyboard.press('ArrowRight'); assert.equal((await state(page)).target, 1);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.equal((await state(page)).target, 0);
    await page.close();
  });

  it('a wrong flag shows a pop-up listing what the number is divisible by, then hides it in a race', async () => {
    const page = await open();
    await start(page, 'blue');
    const lane = await laneFor(page, 'wrong');
    const n = await page.evaluate(l => window.primeSlalom.run.rows[0].numbers[l], lane);
    await page.keyboard.press(String(lane + 1));
    await page.waitForSelector('#popup:not([hidden])', { timeout: 10000 });
    const text = await page.textContent('#popup');
    const want = []; for (let d = 2; d < n; d++) if (n % d === 0) want.push(d);
    assert.ok(text.includes(`${n} is not prime`), text);
    assert.ok(want.every(d => new RegExp(`\\b${d}\\b`).test(text)), `${text} should list ${want}`);
    assert.match(await page.textContent('#feedback'), /not prime/);
    await page.keyboard.press('Space'); // pause, so no new wrong flags bring up new pop-ups
    await page.waitForSelector('#popup[hidden]', { state: 'attached', timeout: 4000 });
    await page.close();
  });

  it('in a race, picking the next flag does not cut the pop-up short', async () => {
    const page = await open('?checks&speed=1');
    await start(page, 'blue');
    await page.keyboard.press(String(await laneFor(page, 'wrong') + 1));
    await page.waitForSelector('#popup:not([hidden])', { timeout: 12000 });
    await page.keyboard.press(String(await laneFor(page, 'right') + 1));
    await page.waitForTimeout(300);
    assert.equal(await page.isVisible('#popup'), true);
    await page.close();
  });

  it('three wrong flags in a row: crash animation, then a Wipeout summary with numbers to review', async () => {
    const page = await open();
    await start(page, 'blue');
    const s = await playRace(page, ['wrong', 'wrong', 'wrong']);
    assert.equal(s.penalties, 9);
    assert.ok(await page.$('#skier.crashing'), 'crash animation plays');
    await page.waitForSelector('#end-panel:not([hidden])', { timeout: 4000 });
    assert.match(await page.textContent('#end-title'), /Wipeout/);
    const missed = await page.evaluate(() => new Set(window.primeSlalom.run.misses).size); // each number listed once
    assert.equal(await page.$$eval('#review li', li => li.length), missed);
    await page.click('#play-again');
    const fresh = await state(page);
    assert.deepEqual([fresh.next, fresh.penalties, fresh.over, fresh.level], [0, 0, false, 'blue']);
    await page.close();
  });

  it('with reduced motion turned on, the crash skips straight to the summary', async () => {
    const page = await open('?checks&speed=6', { reducedMotion: 'reduce' });
    await start(page, 'blue');
    await playRace(page, ['wrong', 'wrong', 'wrong']);
    await page.waitForSelector('#end-panel:not([hidden])', { timeout: 400 });
    await page.close();
  });

  it('passing More difficult (2 wrong flags) unlocks Black diamond and offers Next trail; a reload resets it', async () => {
    const page = await open();
    await start(page, 'blue');
    await playRace(page, ['wrong', 'right', 'wrong']);
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#end-title'), /passed/i);
    assert.match(await page.textContent('#unlock-note'), /Black diamond unlocked/);
    assert.equal(await page.isVisible('#next-trail'), true);
    await page.click('#change-trail');
    assert.equal((await trailOpen(page)).black, true);
    await page.click('#start-run').catch(() => {});
    await page.reload(); await page.waitForSelector('#start-run');
    assert.equal((await trailOpen(page)).black, false);
    await page.close();
  });

  it('Next trail starts a Black diamond race', async () => {
    const page = await open();
    await start(page, 'blue');
    await playRace(page);
    await page.waitForSelector('#next-trail:visible');
    await page.click('#next-trail');
    const s = await state(page);
    assert.deepEqual([s.level, s.mode, s.over], ['black', 'race', false]);
    await page.close();
  });

  it('3 wrong flags (not in a row) finishes without passing', async () => {
    const page = await open();
    await start(page, 'blue');
    await playRace(page, ['wrong', 'wrong', 'right', 'wrong']);
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.doesNotMatch(await page.textContent('#end-title'), /passed/i);
    assert.equal(await page.isVisible('#next-trail'), false);
    await page.close();
  });

  it('practice waits for a pick; arrows alone do not ski on, Enter does; the pop-up stays until the next pick', async () => {
    const page = await open();
    await start(page, 'green', 'practice');
    await page.waitForTimeout(2500);
    assert.equal((await state(page)).next, 0);
    assert.equal((await state(page)).time, 0);
    const lane = await laneFor(page, 'wrong');
    const cur = (await state(page)).target;
    for (let i = 0; i < Math.abs(lane - cur); i++) await page.keyboard.press(lane > cur ? 'ArrowRight' : 'ArrowLeft');
    await page.waitForTimeout(1500);
    assert.equal((await state(page)).next, 0, 'arrows alone do not ski on');
    assert.match(await page.textContent('#feedback'), /Enter/);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.primeSlalom.run.next === 1, null, { timeout: 8000 });
    await page.waitForTimeout(3500);
    assert.equal(await page.isVisible('#popup'), true, 'pop-up still showing in practice');
    await page.keyboard.press(String(await laneFor(page, 'right') + 1));
    assert.equal(await page.isVisible('#popup'), false, 'next pick hides it');
    await page.close();
  });

  it('Pause, Space and leaving the tab all stop the clock', async () => {
    const page = await open('?checks&speed=1');
    await start(page);
    await page.waitForTimeout(500);
    await page.click('#pause');
    const t1 = (await state(page)).time; await page.waitForTimeout(600);
    assert.equal((await state(page)).time, t1);
    await page.click('#pause'); await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    const t2 = (await state(page)).time; await page.waitForTimeout(600);
    assert.equal((await state(page)).time, t2);
    await page.keyboard.press('Space'); await page.waitForTimeout(300);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const t3 = (await state(page)).time; await page.waitForTimeout(600);
    assert.equal((await state(page)).time, t3);
    await page.close();
  });

  it('Full mountain announces each new trail on the slope', async () => {
    const page = await open('?checks&speed=8');
    await start(page, 'full');
    const seen = new Set();
    for (let t = 0; t < 600 && seen.size < 3; t++) {
      const txt = await page.evaluate(() => { const b = document.querySelector('#banner'); return b && !b.hidden ? b.textContent : ''; });
      for (const w of ['Easiest', 'More difficult', 'Black diamond']) if (txt.includes(w)) seen.add(w);
      const s = await state(page);
      if (s.over) break;
      await page.keyboard.press(String(await laneFor(page, 'right') + 1));
      await page.waitForTimeout(40);
    }
    assert.deepEqual([...seen].sort(), ['Black diamond', 'Easiest', 'More difficult']);
    await page.close();
  });

  it('fits a phone screen without sideways scrolling', async () => {
    const page = await open('?checks&speed=1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await start(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
    const w = await page.$eval('#slope .row.next .flag', e => e.getBoundingClientRect().width);
    assert.ok(w >= 44, `flag tap target ${w}px`);
    await page.close();
  });

  it('lets students choose divisibility, with divisors grouped by level and the hard ones locked', async () => {
    const page = await open();
    await page.check('input[name=find][value=divisible]');
    assert.equal(await page.isVisible('#divisor-choices'), true);
    assert.equal(await page.isVisible('#trail-choices'), false);
    assert.deepEqual(await divisorOpen(page), { 2: true, 5: true, 10: true, 3: true, 9: true, 4: true, 6: false, 8: false, 7: false, 11: false });
    const groups = await page.$$eval('#divisor-choices .tier-row', rows => rows.map(r => r.textContent.replace(/\s+/g, ' ').trim()));
    assert.ok(/^Easiest/.test(groups[0]) && /^More difficult/.test(groups[1]) && /^Black diamond/.test(groups[2]) && /^Double black diamond/.test(groups[3]), JSON.stringify(groups));
    await page.check('input[name=find][value=prime]');
    assert.equal(await page.isVisible('#trail-choices'), true);
    await page.close();
  });

  it('a ÷4 run has exactly one multiple of 4 per row, and a wrong flag shows the remainder and the divisibility tip', async () => {
    const page = await open();
    await startDiv(page, 4);
    const s = await state(page);
    assert.deepEqual([s.challenge, s.level], ['div-4', 'blue']);
    const rows = await page.evaluate(() => window.primeSlalom.run.rows.map(r => r.numbers));
    assert.ok(rows.every(nums => nums.filter(n => n % 4 === 0).length === 1));
    assert.match(await page.textContent('#course-label'), /÷4/);
    const lane = await laneFor(page, 'wrong');
    const n = await page.evaluate(l => window.primeSlalom.run.rows[0].numbers[l], lane);
    await page.keyboard.press(String(lane + 1));
    await page.waitForSelector('#popup:not([hidden])', { timeout: 10000 });
    const pop = await page.textContent('#popup');
    assert.ok(pop.includes(`${n} is not divisible by 4`) && pop.includes(`${n} ÷ 4 = ${Math.floor(n / 4)} remainder ${n % 4}`), pop);
    assert.match(await page.textContent('#feedback'), /last two digits/);
    await page.close();
  });

  it('passing a More difficult divisibility race unlocks Black diamond (÷6, ÷8 and Black diamond primes), and Next level starts ÷6', async () => {
    const page = await open();
    await startDiv(page, 3);
    await playRace(page, ['wrong']);
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#unlock-note'), /Black diamond unlocked/);
    assert.match(await page.textContent('#next-trail'), /÷6/);
    await page.click('#change-trail');
    assert.deepEqual(await divisorOpen(page), { 2: true, 5: true, 10: true, 3: true, 9: true, 4: true, 6: true, 8: true, 7: false, 11: false });
    assert.equal((await trailOpen(page)).black, true);
    await page.close();
  });

  it('passing a Black diamond race unlocks Double black diamond (÷7 and ÷11)', async () => {
    const page = await open('?checks&speed=8');
    await startDiv(page, 9); await playRace(page);
    await page.waitForSelector('#next-trail:visible');
    await page.click('#next-trail');
    assert.equal((await state(page)).challenge, 'div-6');
    await playRace(page);
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#unlock-note'), /Double black diamond unlocked/);
    await page.click('#change-trail');
    await page.check('input[name=find][value=divisible]');
    assert.equal((await divisorOpen(page))[7], true);
    assert.equal((await divisorOpen(page))[11], true);
    await page.close();
  });

  it('the speed meter rises after 3 right in a row and falls after a miss', async () => {
    const page = await open('?checks&speed=4');
    await start(page, 'green');
    const meter = () => page.$eval('#speed-meter', m => Number(m.value));
    const at0 = await meter();
    let seen = -1, plan = ['right', 'right', 'right', 'wrong'], afterThree = null;
    for (let t = 0; t < 900; t++) {
      const s = await state(page);
      if (s.next === 3 && afterThree === null) afterThree = await meter();
      if (s.next >= 4) break;
      if (s.next !== seen) { seen = s.next; await page.keyboard.press(String(await laneFor(page, plan[s.next]) + 1)); }
      await page.waitForTimeout(30);
    }
    const afterMiss = await meter();
    assert.ok(afterThree > at0, `meter ${at0} → ${afterThree} after 3 right`);
    assert.ok(afterMiss < afterThree, `meter ${afterThree} → ${afterMiss} after a miss`);
    await page.close();
  });

  it('appears on the arcade landing page with its cover art', async () => {
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/`);
    const card = page.locator('a[href="/games/prime-slalom/"]');
    await card.first().waitFor({ timeout: 5000 });
    assert.match(await card.first().textContent(), /Prime Slalom/);
    const img = await page.$eval('a[href="/games/prime-slalom/"] img', i => ({ ok: i.complete && i.naturalWidth > 0, src: i.getAttribute('src') }));
    assert.ok(img.ok, `cover loads: ${img.src}`);
    await page.close();
  });

  it('had no script errors on any page', () => {
    assert.deepEqual(errors, []);
  });
});
