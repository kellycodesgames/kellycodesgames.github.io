// Browser checks for Integer Shredder, run in a real (hidden) Chromium browser with Playwright.
//
// Run from the repository root:
//   NODE_PATH="$(npm root -g)" node --test games/integer-shredder/checks/browser.check.mjs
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

// ?checks turns animations off and exposes the game as window.__shred; ?seed=N makes rounds repeatable.
async function open(query = '?checks&seed=4', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, ...options });
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${base}/games/integer-shredder/${query}`);
  await page.waitForSelector('#start');
  return page;
}
const game = page => page.evaluate(() => JSON.parse(JSON.stringify({ ...window.__shred })));
async function start(page, level) {
  await page.check(`input[name=level][value="${level}"]`);
  await page.click('#start');
  await page.waitForSelector('#play-panel:not([hidden])');
}
const tap = (page, p) => page.dispatchEvent(`.cell[data-x="${p.x}"][data-y="${p.y}"]`, 'click');

async function answerRace(page) {
  const g = await game(page);
  const pt = g.round.point;
  if (await page.isVisible('#typed')) {
    await page.fill('#type-x', String(pt.x));
    await page.fill('#type-y', String(pt.y));
    await page.click('#typed button');
  } else await page.click(`.answer >> nth=${g.round.answer}`);
}

describe('Integer Shredder in a browser', () => {
  it('has a card on the arcade landing page', async () => {
    const page = await browser.newPage();
    await page.goto(`${base}/`);
    await page.waitForSelector('a[href="/games/integer-shredder/"]');
    await page.close();
  });

  it('Level 1: a wrong move says where it goes; the right move slides there and earns a trick up the wall', async () => {
    const page = await open();
    await start(page, 1);
    const { round } = await game(page);
    const wrong = (round.answer + 1) % 3;
    await page.keyboard.press(String(wrong + 1));
    await page.waitForSelector('.answer.wrong');
    assert.match(await page.textContent('#feedback'), /takes you to|past the lip/);
    await page.waitForFunction(() => !window.__shred.busy);
    await page.keyboard.press(String(round.answer + 1));
    await page.waitForSelector('.answer.right');
    assert.match(await page.textContent('#feedback'), /Straight air!/);
    assert.equal((await game(page)).results[0], 'done');
    await page.close();
  });

  it('Level 1: plays all 10 rounds, with double-sign moves at the end, then offers Level 2', async () => {
    const page = await open('?checks&seed=11');
    await start(page, 1);
    const labels = [];
    for (let i = 0; i < 10; i++) {
      const { round } = await game(page);
      labels.push(round.choices[round.answer].label);
      await page.click(`.answer >> nth=${round.answer}`);
      await page.click('#next');
    }
    assert.ok(labels.slice(7).every(l => l.includes('(')), labels.join(' '));
    assert.ok(labels.slice(0, 7).every(l => !l.includes('(')), labels.join(' '));
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#end-text'), /10 of 10/);
    assert.match(await page.textContent('#next-level'), /Level 2/);
    await page.click('#next-level');
    assert.match(await page.textContent('#level-label'), /LEVEL 2/);
    await page.close();
  });

  it('Level 2: names 10 points, with tricks only for spots in the air, then offers the race', async () => {
    const page = await open('?checks&seed=5');
    await start(page, 2);
    for (let i = 0; i < 10; i++) {
      const g = await game(page);
      const air = Math.abs(g.round.point.x) > 6;
      await page.click(`.answer >> nth=${g.round.answer}`);
      const text = await page.textContent('#feedback');
      if (air) assert.doesNotMatch(text, /Spot on/); else assert.match(text, /Spot on!/);
      await page.click('#next');
    }
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#end-text'), /10 of 10/);
    assert.match(await page.textContent('#next-level'), /race/);
    await page.close();
  });

  it('Level 2: a wrong answer names the slip', async () => {
    const page = await open('?checks&seed=5');
    await start(page, 2);
    const { round } = await game(page);
    const wrong = (round.answer + 1) % 4;
    await page.keyboard.press(String(wrong + 1));
    assert.match(await page.textContent('#feedback'), /swapped|sign|Not quite/);
    assert.equal((await game(page)).streak, 0);
    await page.close();
  });

  it('Race: drops in at the top, rides only downhill, switches to typing halfway, and finishes at the bottom', async () => {
    const page = await open('?checks&seed=8');
    await start(page, 3);
    const first = await game(page);
    assert.equal(first.race.spots[0].kind, 'dropin');
    assert.equal(first.race.spots[0].y, 20);
    assert.match(await page.textContent('#play-title'), /drop in/i);
    const modes = [];
    for (let i = 0; i < 12; i++) {
      modes.push(await page.isVisible('#typed') ? 'type' : 'choice');
      await answerRace(page);
    }
    assert.deepEqual(modes, [...Array(6).fill('choice'), ...Array(6).fill('type')]);
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#end-title'), /Finished in \d:\d\d\.\d/);
    assert.match(await page.textContent('#end-text'), /12 of 12/);
    assert.match(await page.textContent('#end-text'), /Shredding/);
    const ys = first.race.spots.map(s => s.y);
    assert.ok(ys.every((y, k) => k === 0 || y < ys[k - 1]));
    await page.close();
  });

  it('Race: a wrong answer slows the rider and skips the trick; a typo is caught without counting as wrong', async () => {
    const page = await open('?checks&seed=8');
    await start(page, 3);
    let g = await game(page);
    while (g.race.spots[g.race.i].kind !== 'trick' || g.race.i < 6) { await answerRace(page); g = await game(page); }
    const before = g.race.speed;
    await page.fill('#type-x', 'abc');
    await page.fill('#type-y', '3');
    await page.click('#typed button');
    assert.match(await page.textContent('#type-error'), /whole number/);
    assert.equal((await game(page)).race.speed, before);
    const pt = g.round.point;
    await page.fill('#type-x', String(-pt.x));
    await page.fill('#type-y', String(pt.y));
    await page.click('#typed button');
    g = await game(page);
    assert.ok(g.race.speed < before || before === 1);
    assert.equal(g.streak, 0);
    assert.match(await page.textContent('#feedback'), /sign of x.*No trick/);
    await answerRace(page);
    assert.match(await page.textContent('#banner'), /No trick/);
    await page.close();
  });

  it('streaks earn bigger tricks, and a miss starts the streak over', async () => {
    const page = await open('?checks&seed=11');
    await start(page, 1);
    assert.match(await page.textContent('#streak'), /straight air/i);
    for (let i = 0; i < 3; i++) {
      const { round } = await game(page);
      await page.click(`.answer >> nth=${round.answer}`);
      await page.click('#next');
    }
    assert.match(await page.textContent('#streak'), /Streak 3.*Frontside 180.*Next: Frontside 360/);
    const { round } = await game(page);
    await page.click(`.answer >> nth=${(round.answer + 1) % 3}`);
    assert.match(await page.textContent('#streak'), /Streak 0/);
    await page.waitForFunction(() => !window.__shred.busy);
    await page.click(`.answer >> nth=${round.answer}`);
    assert.match(await page.textContent('#banner'), /Straight air!/);
    await page.close();
  });

  it('the rider cheers a right answer and groans at a wrong one; the sound button turns sound on and off', async () => {
    const page = await open('?checks&seed=4');
    await start(page, 1);
    const { round } = await game(page);
    await page.click(`.answer >> nth=${(round.answer + 1) % 3}`);
    assert.match(await page.textContent('#bubble'), /Biffed!|Bailed!|Wipeout!|Oof!|Yard sale!/);
    assert.match(await page.getAttribute('#bubble', 'class'), /bad/);
    await page.waitForFunction(() => !window.__shred.busy);
    await page.click(`.answer >> nth=${round.answer}`);
    assert.match(await page.textContent('#bubble'), /Gnarly!|Stoked!|Rad!|Sick!|Shredded it!|Stomped it!/);
    assert.doesNotMatch(await page.getAttribute('#bubble', 'class'), /bad/);
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'true');
    await page.click('#sound');
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false');
    assert.match(await page.textContent('#sound'), /off/);
    await page.close();
  });

  it('shows a finish arch when the finish is in view', async () => {
    const page = await open('?checks&seed=8');
    await start(page, 3);
    for (let i = 0; i < 11; i++) await answerRace(page);
    assert.equal(await page.locator('.finish-arch').count(), 1);
    assert.match(await page.textContent('.finish-arch'), /FINISH/);
    await page.close();
  });

  it('fits a phone screen without sideways scrolling', async () => {
    const page = await open('?checks&seed=4', { viewport: { width: 320, height: 640 } });
    await start(page, 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.close();
  });

  it('logs no page errors', () => assert.deepEqual(errors, []));
});
