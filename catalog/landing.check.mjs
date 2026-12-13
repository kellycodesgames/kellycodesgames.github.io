// Browser checks for the arcade landing page (the banner and the game cards).
// Run from the repository root: NODE_PATH="$(npm root -g)" node --test catalog/landing.check.mjs
// Named *.check.mjs so the Vitest run in GitHub Actions does not pick it up. It uses a tiny
// built-in server that stands in for Vite (CSS imported from JavaScript).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../', import.meta.url));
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

async function landing(viewport) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/`);
  await page.waitForSelector('.game-card-link');
  await page.waitForFunction(() => [...document.images].every(i => i.complete));
  return page;
}

describe('Arcade landing page', () => {
  it('has a banner with the title and the winter room picture', async () => {
    const page = await landing({ width: 1280, height: 900 });
    assert.equal((await page.textContent('.hero h1')).trim(), 'Snowday Arcade');
    assert.match(await page.textContent('.hero p'), /\S/, 'intro line');
    const art = await page.$eval('.hero img', i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt') }));
    assert.match(art.src, /winter-room\.svg/);
    assert.ok(art.ok, 'banner picture loads');
    assert.equal(art.alt, '', 'decorative picture is skipped by screen readers');
    await page.close();
  });

  it('keeps the banner modest: under a third of a laptop screen', async () => {
    const page = await landing({ width: 1280, height: 800 });
    const h = await page.$eval('.hero', e => e.getBoundingClientRect().height);
    assert.ok(h < 800 / 3, `banner is ${Math.round(h)}px tall`);
    await page.close();
  });

  it('gives Snowfall its own snowflake cover, not the winter room', async () => {
    const page = await landing({ width: 1280, height: 900 });
    const img = await page.$eval('.game-card-link[data-game="snowday-math"] img', i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 }));
    assert.match(img.src, /snowfall-cover\.svg/);
    assert.ok(img.ok, 'cover loads');
    await page.close();
  });

  it('leaves the picture the Snowfall game uses exactly as it was', () => {
    const committed = execFileSync('git', ['show', '6483006:games/snowday-math/assets/winter-room.svg'], { cwd: ROOT });
    assert.ok(fs.readFileSync(path.join(ROOT, 'games/snowday-math/assets/winter-room.svg')).equals(committed));
  });

  for (const [name, viewport] of [['a laptop', { width: 1280, height: 900 }], ['a phone', { width: 390, height: 844 }]]) {
    it(`on ${name}, every card's button sits inside its card and nothing scrolls sideways`, async () => {
      const page = await landing(viewport);
      const bad = await page.$$eval('.game-card-link', cards => cards.filter(c => c.querySelector('.game-action').getBoundingClientRect().bottom > c.getBoundingClientRect().bottom + 0.5).map(c => c.dataset.game));
      assert.deepEqual(bad, []);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
      await page.close();
    });
  }

  it('on a phone, the picture sits above the title', async () => {
    const page = await landing({ width: 390, height: 844 });
    const [img, h1] = await Promise.all(['.hero img', '.hero h1'].map(s => page.$eval(s, e => e.getBoundingClientRect().top)));
    assert.ok(img < h1);
    await page.close();
  });

  for (const [name, viewport] of [['a laptop', { width: 1280, height: 900 }], ['a phone', { width: 390, height: 844 }]]) {
    it(`on ${name}, every card picture fills the whole top strip of its card, at least 150px tall`, async () => {
      const page = await landing(viewport);
      const cards = await page.$$eval('.game-card-link', cards => cards.map(c => {
        const img = c.querySelector('img'), r = img.getBoundingClientRect(), card = c.getBoundingClientRect();
        return { game: c.dataset.game, fit: getComputedStyle(img).objectFit, width: Math.round(r.width), cardWidth: Math.round(card.width - 2), height: Math.round(r.height) };
      }));
      for (const c of cards) {
        assert.equal(c.fit, 'cover', `${c.game}: picture fills the strip (no side bands)`);
        assert.ok(c.width >= c.cardWidth, `${c.game}: picture spans the card (${c.width} of ${c.cardWidth}px)`);
        assert.ok(c.height >= 150, `${c.game}: strip is ${c.height}px tall`);
      }
      await page.close();
    });
  }

  it('on a laptop, every game card is the same size', async () => {
    const page = await landing({ width: 1280, height: 900 });
    const sizes = await page.$$eval('.game-card-link', cards => cards.map(c => { const r = c.getBoundingClientRect(); return `${c.dataset.game}: ${Math.round(r.width)}×${Math.round(r.height)}`; }));
    const unique = new Set(sizes.map(s => s.split(': ')[1]));
    assert.equal(unique.size, 1, sizes.join(', '));
    await page.close();
  });

  it('had no script errors', () => assert.deepEqual(errors, []));
});
