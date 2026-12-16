// Browser checks for Choreo, run in a real (hidden) Chromium browser with Playwright.
//
// Run from the repository root:
//   NODE_PATH="$(npm root -g)" node --test games/choreo/checks/browser.check.mjs
// Set SHOTS=<folder> to save screenshots.
//
// Playwright is not a dependency of this repository (same arrangement as Frost's checks).
// A tiny built-in web server stands in for Vite.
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const SHOTS = process.env.SHOTS;

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

let server, browser, base;
const errors = [];
before(async () => { server = await serve(); base = `http://127.0.0.1:${server.address().port}`; browser = await chromium.launch(); });
after(async () => { await browser?.close(); server?.close(); });

async function open(query = '?checks&seed=3', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, ...options });
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.goto(`${base}/games/choreo/${query}`);
  await page.waitForSelector('#controls');
  return page;
}
const round = page => page.evaluate(() => window.choreo.round());
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
const rightAnswer = page => page.evaluate(() => window.choreo.answerFor(window.choreo.round()));
async function answerAll(page) {
  for (let i = 0; i < 4; i++) {
    const dir = await rightAnswer(page);
    await page.click(`#compass button[data-dir="${dir}"]`);
    await page.waitForFunction(k => window.choreo.round().next === k, i + 1);
  }
}

describe('Choreo page', () => {
  it('loads with the rink, the close-up in its corner, and Spins chosen', async () => {
    const page = await open();
    assert.equal(await page.title(), 'Choreo · Snowday Arcade');
    assert.ok(await page.isVisible('#rink'));
    const rink = await page.locator('.rink-wrap').boundingBox();
    const close = await page.locator('#closeup').boundingBox();
    assert.ok(close.x > rink.x + rink.width / 2 && close.y < rink.y + rink.height / 3, 'close-up sits in the top-right corner of the rink');
    assert.equal(await page.getAttribute('#moves [data-move="spins"]', 'aria-pressed'), 'true');
    for (const m of ['twizzles', 'jumps', 'pairs']) assert.ok(await page.isDisabled(`#moves [data-move="${m}"]`), `${m} is "coming soon"`);
    await shot(page, '1-start');
    await page.close();
  });

  it('level 1 offers quarter turns and only N, E, S, W on the compass', async () => {
    const page = await open();
    assert.equal(await page.textContent('#turn-value'), '1/4');
    await page.click('#skate');
    for (const d of ['NE', 'SE', 'SW', 'NW']) assert.ok(await page.isDisabled(`#compass [data-dir="${d}"]`), `${d} is off`);
    for (const d of ['N', 'E', 'S', 'W']) assert.ok(await page.isVisible(`#compass [data-dir="${d}"]`));
    await page.close();
  });

  it('skating shows spins 1–4 in the program, then asks about spin 5', async () => {
    const page = await open();
    await page.click('#skate');
    assert.equal(await page.locator('#program .known').count(), 4);
    assert.match(await page.textContent('#ask'), /spin 5\b/i);
    assert.equal(await page.textContent('#program .known >> nth=3'), 'Nspin 4');
    await shot(page, '2-skated');
    await page.close();
  });

  it('a wrong answer says so and stays on the same spin', async () => {
    const page = await open();
    await page.click('#skate');
    await page.click('#compass [data-dir="W"]');
    assert.match(await page.textContent('#feedback'), /not quite/i);
    assert.equal((await round(page)).next, 0);
    await page.close();
  });

  it('two hints, then Show me', async () => {
    const page = await open();
    await page.click('#skate');
    assert.ok(await page.isHidden('#show-me'));
    await page.click('#hint'); await page.click('#hint');
    assert.match(await page.textContent('#hint-text'), /turn 1\/4 clockwise/i);
    await page.click('#show-me');
    assert.equal((await round(page)).next, 1);
    await page.close();
  });

  it('answering all four opens level 2 (three-quarter turns)', async () => {
    const page = await open();
    await page.click('#skate');
    await answerAll(page);
    assert.ok(await page.isVisible('#done'));
    await shot(page, '3-done');
    await page.click('#next-level');
    assert.equal(await page.textContent('#turn-value'), '3/4');
    assert.equal(await page.getAttribute('#levels [data-level="2"]', 'aria-pressed'), 'true');
    await page.close();
  });

  it('level 3 uses all 8 compass directions', async () => {
    const page = await open('?checks&seed=3&unlock');
    await page.click('#levels [data-level="3"]');
    for (const d of ['N', 'NE', 'SE', 'NW']) assert.ok(await page.isEnabled(`#compass [data-dir="${d}"]`));
    await page.click('#skate');
    await shot(page, '4-level3');
    await page.close();
  });

  it('the costume can be a dress or trousers and a shirt', async () => {
    const page = await open();
    assert.equal(await page.getAttribute('#closeup', 'data-costume'), 'dress');
    await page.click('#costume [data-costume="trousers"]');
    assert.equal(await page.getAttribute('#closeup', 'data-costume'), 'trousers');
    assert.equal(await page.getAttribute('#costume [data-costume="trousers"]', 'aria-pressed'), 'true');
    await shot(page, '5-trousers');
    await page.close();
  });

  it('fits a phone screen without sideways scrolling', async () => {
    const page = await open('?checks&seed=3', { viewport: { width: 390, height: 844 } });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(wide <= 390, `page is ${wide}px wide`);
    await shot(page, '6-phone');
    await page.close();
  });

  it('on a phone, the rink stays in view while answering', async () => {
    const page = await open('?checks&seed=3', { viewport: { width: 390, height: 844 } });
    await page.click('#skate');
    await page.locator('#hint').scrollIntoViewIfNeeded();
    const rink = await page.locator('#rink').boundingBox();
    const hint = await page.locator('#hint').boundingBox();
    assert.ok(rink.y >= -2 && rink.y + rink.height <= 844, `rink top at ${Math.round(rink.y)}`);
    assert.ok(hint.y + hint.height <= 844, 'hint button visible too');
    const compass = await page.locator('#compass').boundingBox();
    assert.ok(compass.y >= rink.y + rink.height, 'compass is not hidden under the rink');
    await shot(page, '7-phone-answering');
    await page.close();
  });

  it('shows plain instructions and that spins go clockwise', async () => {
    const page = await open();
    assert.match(await page.textContent('#how-to'), /Skate it!/);
    assert.match(await page.textContent('#how-to'), /clockwise/i);
    assert.ok(await page.isVisible('#rink .clockwise-cue'), 'clockwise arrow drawn on the rink');
    assert.ok(await page.isVisible('#turn-pie'), 'turn size shown as a slice of a circle');
    await page.click('#skate');
    assert.match(await page.textContent('#predict-how'), /tap/i);
    await page.close();
  });

  it('level 1 offers 1/4, 1/2 and 1 whole turn', async () => {
    const page = await open();
    const seen = [];
    for (let i = 0; i < 3; i++) { seen.push(await page.textContent('#turn-value')); await page.click('#turn-up'); }
    assert.deepEqual(seen, ['1/4', '1/2', '1']);
    await page.close();
  });

  it('the skater turns exactly the right amount, and the close-up always matches the rink', async () => {
    const page = await open('?checks&seed=3&unlock');
    await page.click('#levels [data-level="3"]');
    await page.click('#turn-up'); // 3/8 of a turn = 135° per spin
    // Every frame: the close-up and the rink must show the same angle, and it may only grow (clockwise).
    await page.evaluate(() => {
      window.trace = { bad: [], back: 0, last: null };
      (function f() {
        const a = window.choreo.angle(), c = Number(document.getElementById('closeup').dataset.angle);
        if (Math.abs(a - c) > 0.01) window.trace.bad.push([a, c]);
        if (window.trace.last !== null && a < window.trace.last - 0.01) window.trace.back++;
        window.trace.last = a;
        requestAnimationFrame(f);
      })();
    });
    const settle = () => page.waitForFunction(() => !window.choreo.moving(), null, { timeout: 15000 });
    await page.click('#skate'); await settle();
    assert.equal(await page.evaluate(() => window.choreo.angle()), 4 * 135, 'spins 1–4: 4 × 135°');
    for (const [n, total] of [[5, 5], [6, 6], [10, 10]]) {
      await page.click(`#compass [data-dir="${await rightAnswer(page)}"]`); await settle();
      assert.equal(await page.evaluate(() => window.choreo.angle()), total * 135, `after spin ${n}`);
    }
    const far = (await round(page)).targets[3];
    await page.click(`#compass [data-dir="${await rightAnswer(page)}"]`); await settle();
    assert.equal(await page.evaluate(() => window.choreo.angle()), far * 135, `after spin ${far}: ${far} × 135°`);
    assert.match(await page.textContent('#closeup-text'), new RegExp(`Spin ${far}\\b`));
    const trace = await page.evaluate(() => window.trace);
    assert.deepEqual(trace.bad, [], 'close-up angle always equals rink angle');
    assert.equal(trace.back, 0, 'never turns anticlockwise');
    await page.close();
  });

  it('the close-up view matches the facing direction (seen from the south side)', async () => {
    const page = await open();
    await page.click('#skate');
    await page.waitForFunction(() => !window.choreo.moving(), null, { timeout: 15000 });
    assert.equal(await page.getAttribute('#closeup', 'data-facing'), 'N'); // 4 quarter turns from N
    assert.equal(await page.locator('#closeup .eye').count(), 0, 'facing N = back to us, no face');
    await page.click('#compass [data-dir="E"]');
    await page.waitForFunction(() => !window.choreo.moving(), null, { timeout: 15000 });
    assert.equal(await page.getAttribute('#closeup', 'data-facing'), 'E');
    await page.close();
  });

  it('trousers costume has short hair with no bun', async () => {
    const page = await open();
    assert.equal(await page.locator('#closeup .bun').count(), 1);
    await page.click('#costume [data-costume="trousers"]');
    assert.equal(await page.locator('#closeup .bun').count(), 0);
    assert.equal(await page.locator('#closeup .hair.short').count(), 1);
    await page.close();
  });

  it('on the landing page, Choreo\'s card is as tall as the others, whatever the font', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
    // The landing page imports its CSS through Vite; stand in for that here.
    await page.route(/\.css$/, async route => {
      if (route.request().resourceType() !== 'script') return route.continue();
      const css = fs.readFileSync(path.join(ROOT, new URL(route.request().url()).pathname), 'utf8');
      await route.fulfill({ contentType: 'text/javascript', body: `const s = document.createElement('style'); s.textContent = ${JSON.stringify('${css}')}; document.head.append(s);`.replace(JSON.stringify('${css}'), JSON.stringify(css)) });
    });
    await page.goto(`${base}/`);
    await page.waitForSelector('a[href="/games/choreo/"]');
    for (const font of ['Arial', 'Liberation Sans', 'DejaVu Sans']) {
      await page.addStyleTag({ content: `:root { font-family: '${font}' !important; }` });
      const cards = await page.$$eval('.game-card-link', els => els.map(e => { const r = e.getBoundingClientRect(); return { id: e.dataset.game, top: Math.round(r.top), height: Math.round(r.height) }; }));
      const choreo = cards.find(c => c.id === 'choreo');
      for (const c of cards.filter(c => c.top === choreo.top)) assert.equal(choreo.height, c.height, `${font}: choreo vs ${c.id}`);
    }
    await page.close();
  });

  it('had no script errors', () => assert.deepEqual(errors, []));
});
