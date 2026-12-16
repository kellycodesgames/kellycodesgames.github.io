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

describe('Integer Shredder in a browser', () => {
  it('has a card on the arcade landing page', async () => {
    const page = await browser.newPage();
    await page.goto(`${base}/`);
    await page.waitForSelector('a[href="/games/integer-shredder/"]');
    await page.close();
  });

  it('Level 1: a wrong move explains where it lands, then the right move lands the trick', async () => {
    const page = await open();
    await start(page, 1);
    const { round } = await game(page);
    const wrong = (round.answer + 1) % 3;
    await page.keyboard.press(String(wrong + 1));
    await page.waitForSelector('.answer.wrong');
    assert.match(await page.textContent('#feedback'), /lands on|past the lip/);
    assert.equal(await page.isDisabled(`.answer >> nth=${wrong}`), true);
    await page.waitForFunction(() => !window.__shred.busy); // the rider jumps back before the next pick counts
    await page.keyboard.press(String(round.answer + 1));
    await page.waitForSelector('.answer.right');
    assert.match(await page.textContent('#feedback'), /Landed it!/);
    assert.equal((await game(page)).results[0], 'done');
    await page.close();
  });

  it('Level 1: plays all 10 tricks, with double-sign moves at the end, then offers Level 2', async () => {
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
    assert.equal(await page.isVisible('#next-level'), true);
    await page.click('#next-level');
    assert.match(await page.textContent('#level-label'), /LEVEL 2/);
    await page.close();
  });

  it('Level 2: names points and plots runs through all 10 rounds', async () => {
    const page = await open('?checks&seed=5');
    await start(page, 2);
    for (let i = 0; i < 10; i++) {
      const g = await game(page);
      if (g.kind === 'name') {
        await page.click(`.answer >> nth=${g.round.answer}`);
        assert.match(await page.textContent('#feedback'), /Trick landed!/);
      } else {
        assert.equal(g.kind, 'run');
        for (const p of g.round.points) await tap(page, p);
        assert.equal(await page.locator('#grid-layer .marker').count(), g.round.points.length);
        await page.click('#ride');
        assert.match(await page.textContent('#feedback'), /Clean run!/);
      }
      await page.click('#next');
    }
    await page.waitForSelector('#end-panel:not([hidden])');
    assert.match(await page.textContent('#end-text'), /10 of 10/);
    assert.match(await page.textContent('#end-text'), /Frontside 900/);
    assert.equal(await page.isVisible('#next-level'), false);
    await page.close();
  });

  it('Level 2: a wrong name marks that point on the pipe and names the slip', async () => {
    const page = await open('?checks&seed=5');
    await start(page, 2);
    const { round } = await game(page);
    const swapped = round.choices.findIndex(c => c.x === round.point.y && c.y === round.point.x);
    await page.keyboard.press(String(swapped + 1));
    assert.match(await page.textContent('#feedback'), /swapped/);
    assert.equal(await page.locator('#grid-layer .wrong-spot').count(), 1);
    await page.close();
  });

  it('Level 2: a point in the wrong place is refused with a tip; a trick on the wall is caught; arrow keys and Enter work', async () => {
    const page = await open('?checks&seed=5');
    await start(page, 2);
    await page.click(`.answer >> nth=${(await game(page)).round.answer}`);
    await page.click('#next');
    const { round } = await game(page);
    const [a, b, c] = round.points;
    await tap(page, { x: -a.x || 1, y: a.y });
    assert.match(await page.textContent('#feedback'), /sign of x|Not quite/);
    assert.equal((await game(page)).gateIndex, 0);
    assert.equal((await game(page)).streak, 0);
    await page.focus('#pipe-art');
    const steps = (n, plus, minus) => Array(Math.abs(n)).fill(n > 0 ? plus : minus);
    for (const key of [...steps(a.x, 'ArrowRight', 'ArrowLeft'), ...steps(a.y, 'ArrowUp', 'ArrowDown')]) await page.keyboard.press(key);
    await page.keyboard.press('Enter');
    assert.equal((await game(page)).gateIndex, 1);
    await tap(page, b);
    assert.equal(c.kind, 'trick');
    await tap(page, { x: b.x, y: c.y });                 // the trick put on the wall, not in the air
    assert.match(await page.textContent('#feedback'), /in the air, past the lip/);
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

  it('fits a phone screen without sideways scrolling', async () => {
    const page = await open('?checks&seed=4', { viewport: { width: 320, height: 640 } });
    await start(page, 2);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.close();
  });

  it('logs no page errors', () => assert.deepEqual(errors, []));
});
