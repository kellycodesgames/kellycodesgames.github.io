// Browser checks for Frost, run in a real (hidden) Chromium browser with Playwright.
//
// Run from the repository root:
//   NODE_PATH="$(npm root -g)" node --test games/frost-patterns/checks/browser.check.mjs
// Set SHOTS=<folder> to save screenshots.
//
// Playwright is not a dependency of this repository (same arrangement as Prime Slalom's checks).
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

async function open(query = '?checks&seed=4', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, ...options });
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  // Web fonts are not reachable from the check machine; skip them so pages load quickly.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  await page.goto(`${base}/games/frost-patterns/${query}`);
  await page.waitForSelector('#forge');
  return page;
}
const forge = page => page.evaluate(() => window.frostPatterns.forge());
// Screenshots wait for the grow animations to finish.
const shot = async (page, name) => { if (!SHOTS) return; await page.waitForTimeout(1600); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
async function predictAll(page, { shotPrefix } = {}) {
  for (let i = 0; i < 4; i++) {
    const f = await forge(page);
    assert.match(await page.textContent('#ask'), new RegExp(`term ${f.targets[i]}\\b`, 'i'));
    await page.fill('#guess', String(f.answers[i]));
    await page.click('#reveal');
    await page.waitForFunction(k => window.frostPatterns.forge().next === k, i + 1);
    if (shotPrefix && i === 2) await shot(page, `${shotPrefix}-jump`);
  }
  await page.waitForSelector('#done:not([hidden])');
}

describe('Frost page', () => {
  it('loads with a title, a link back to the arcade, and the five kinds of pattern', async () => {
    const page = await open('');
    assert.match(await page.title(), /^Frost ·/);
    assert.equal(await page.textContent('h1'), 'Frost');
    assert.equal(await page.textContent('#forge-title'), 'PATTERNS');
    assert.equal(await page.getAttribute('a.arcade-link', 'href'), '/');
    assert.deepEqual(await page.locator('#kinds button').allTextContents(), ['Adding', 'Repeating', 'Squares', 'Triangles', 'Expanding']);
    assert.equal(await page.getAttribute('#kinds button[data-kind=adding]', 'aria-pressed'), 'true');
    assert.deepEqual(await page.locator('#modes button:not([disabled])').allTextContents(), ['Make your own']);
    assert.deepEqual(await page.locator('#modes button').allTextContents(), ['Make your own', 'Fill in the rule', 'Write the rule']);
    assert.doesNotMatch(await page.textContent('body'), /spell/i, 'no "spell" wording anywhere');
    await page.close();
  });

  it('dials: the rule follows the dials, the icicles grow, and four predictions finish the pattern', async () => {
    const page = await open();
    for (let i = 0; i < 3; i++) await page.click('#step-up');
    const f = await forge(page);
    assert.equal(await page.textContent('#rule'), f.rule);
    assert.equal(await page.locator('#art [data-term]').count(), 0, 'no icicles until the rule is cast');
    await shot(page, '1-dials');
    await page.click('#grow');
    await page.waitForSelector('#predict:not([hidden])');
    assert.equal(await page.locator('#art [data-term]').count(), 5);
    assert.equal(await page.locator('#art [data-ghost]').count(), 1);
    await shot(page, '2-predict');

    await page.fill('#guess', '-12345');
    await page.click('#reveal');
    assert.match(await page.textContent('#feedback'), /not yet/i);
    await page.click('#hint');
    assert.ok((await page.textContent('#hint-text')).length > 5);

    await predictAll(page, { shotPrefix: '3-dials' });
    assert.equal(await page.locator('#art [data-term]').count(), 9, 'terms 1-7, the jump and the far jump');
    await shot(page, '4-done');
    assert.doesNotMatch(await page.textContent('body'), /spell/i, 'no "spell" wording anywhere');
    assert.equal(await page.isEnabled('#modes button[data-mode=fill]'), true, 'finishing unlocks Fill in the rule');
    await page.close();
  });

  it('fill in the rule: shows icicles first, then takes the two blanks', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#modes button[data-mode=fill]');
    assert.equal(await page.locator('#art [data-term]').count(), 5);
    const f = await forge(page);
    await page.fill('#blank-a', String(f.formula.a + 1));
    await page.fill('#blank-b', String(f.formula.b));
    await page.click('#check-rule');
    assert.match(await page.textContent('#feedback'), /n = 1/);
    await page.fill('#blank-a', String(f.formula.a));
    await page.click('#check-rule');
    await page.waitForSelector('#predict:not([hidden])');
    await shot(page, '5-fill');
    await page.close();
  });

  it('write the rule: takes a typed formula, with on-screen n + − keys', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#modes button[data-mode=write]');
    const { formula: { a, b } } = await forge(page);
    await page.type('#rule-text', String(a));
    await page.click('#rule-keys button[data-key=n]');
    if (b !== 0) {
      await page.click(`#rule-keys button[data-key="${b < 0 ? '−' : '+'}"]`);
      await page.type('#rule-text', String(Math.abs(b)));
    }
    await page.press('#rule-text', 'Enter');
    await page.waitForSelector('#predict:not([hidden])');
    await page.close();
  });

  it('repeating, dials: build a block on the keypad, see hanging crystals and the ring, then predict', async () => {
    const page = await open();
    await page.click('#kinds button[data-kind=repeating]');
    assert.equal(await page.getAttribute('#kinds button[data-kind=repeating]', 'aria-pressed'), 'true');
    assert.equal(await page.isVisible('#block-keys'), true);
    for (const d of '1428577') await page.click(`#block-keys button[data-key="${d}"]`);
    await page.click('#block-back');
    assert.equal(await page.textContent('#rule'), '142857 repeats every 6 terms');
    await shot(page, '7-repeat-dials');
    await page.click('#grow');
    await page.waitForSelector('#predict:not([hidden])');
    assert.equal(await page.locator('#art [data-term]').count(), 8);
    assert.equal(await page.locator('#art [data-ghost]').count(), 1);
    assert.equal(await page.locator('#art [data-spot]').count(), 6, 'the crystal ring has one spot per crystal in the block');
    await shot(page, '8-repeat-predict');
    await predictAll(page, { shotPrefix: '9-repeat' });
    await shot(page, '10-repeat-done');
    assert.match(await page.textContent('#trail'), /× 6 \+/);
    assert.equal(await page.locator('#art [data-spot].lit').count(), 1, 'the far jump lights its spot on the ring');
    assert.equal(await page.isEnabled('#modes button[data-mode=fill]'), true);
    await page.click('#kinds button[data-kind=adding]');
    assert.equal(await page.isEnabled('#modes button[data-mode=fill]'), false, 'each kind unlocks on its own');
    await page.close();
  });

  it('repeating, fill and write: say how often it repeats, or type the block', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#kinds button[data-kind=repeating]');
    await page.click('#modes button[data-mode=fill]');
    let f = await forge(page);
    assert.ok(await page.locator('#art [data-term]').count() >= f.block.length + 2);
    await page.fill('#blank-every', String(f.block.length));
    await page.click('#check-rule');
    await page.waitForSelector('#predict:not([hidden])');
    await shot(page, '11-repeat-fill');
    await page.click('#modes button[data-mode=write]');
    f = await forge(page);
    await page.fill('#rule-text', f.block.join(''));
    await page.press('#rule-text', 'Enter');
    await page.waitForSelector('#predict:not([hidden])');
    assert.doesNotMatch(await page.textContent('body'), /spell/i);
    assert.doesNotMatch(await page.textContent('body'), /\bblock\b|\bdials?\b/i, 'no "block" or "dials" wording');
    assert.doesNotMatch(await page.textContent('#art'), /block/i);
    await page.close();
  });

  it('squares, dials: size and extras set the rule; figures are drawn tile by tile', async () => {
    const page = await open();
    await page.click('#kinds button[data-kind=squares]');
    await page.click('#side-up'); await page.click('#side-up');
    for (let i = 0; i < 3; i++) await page.click('#extra-up');
    assert.equal(await page.textContent('#rule'), 'term n = (n + 2)² + 3');
    await page.click('#grow');
    await page.waitForSelector('#predict:not([hidden])');
    // Only the latest figures fit with crystals big enough to see; earlier ones collapse into "⋯ 1–k".
    assert.ok(await page.locator('#art [data-term]').count() >= 2);
    assert.equal(await page.locator('#art [data-term="5"]').count(), 1, 'the latest figure is shown');
    assert.equal(await page.locator('#art [data-ghost]').count(), 1);
    assert.equal(await page.locator('#art [data-term="5"] .tile').count(), 49, 'figure 5 is 7 by 7 crystals');
    assert.equal(await page.locator('#art [data-term="5"] .tile.new-layer').count(), 13, 'its newest layer (7 + 6) glows');
    assert.equal(await page.locator('#art [data-term="5"] .extra-tile').count(), 3);
    const crystal = await page.locator('#art [data-term="5"] .tile').first().boundingBox();
    assert.ok(crystal.width >= 18, `crystals are ${crystal.width.toFixed(1)}px wide`);
    const extra = await page.locator('#art [data-term="5"] .extra-tile').first().boundingBox();
    assert.ok(Math.abs(extra.width - crystal.width) <= crystal.width * 0.1, `extra crystals ${extra.width.toFixed(1)}px vs ${crystal.width.toFixed(1)}px`);
    await shot(page, '12-squares-predict');
    await predictAll(page, { shotPrefix: '13-squares' });
    await shot(page, '14-squares-done');
    await page.close();
  });

  it('squares, fill and write: blanks inside the square, or a typed rule in any equal form', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#kinds button[data-kind=squares]');
    await page.click('#modes button[data-mode=fill]');
    let f = await forge(page);
    await page.fill('#blank-d', String(f.side - 1));
    await page.fill('#blank-c', String(f.extra));
    await page.click('#check-rule');
    await page.waitForSelector('#predict:not([hidden])');
    await page.click('#modes button[data-mode=write]');
    f = await forge(page);
    const d = f.side - 1;
    await page.click('#rule-keys button[data-key="("]');
    await page.type('#rule-text', `n + ${d}`);
    await page.click('#rule-keys button[data-key=")"]');
    await page.click('#rule-keys button[data-key="²"]');
    await page.type('#rule-text', ` + ${f.extra}`);
    await page.press('#rule-text', 'Enter');
    await page.waitForSelector('#predict:not([hidden])');
    await shot(page, '15-squares-write');
    await page.close();
  });

  it('help when stuck: "Show me" appears after both hints, gives the working, and the far jump offers a fresh pattern', async () => {
    const page = await open();
    await page.click('#grow');
    await page.waitForSelector('#predict:not([hidden])');
    assert.equal(await page.isVisible('#show-me'), false, 'no Show me before the hints');
    await page.click('#hint'); await page.click('#hint');
    assert.equal(await page.isVisible('#show-me'), true);
    await page.click('#show-me');
    await page.waitForFunction(() => window.frostPatterns.forge().next === 1);
    assert.equal(await page.textContent('#steps li:first-child b'), 'shown');
    assert.match(await page.textContent('#trail'), /=/);
    for (let i = 1; i < 3; i++) {
      const f = await forge(page);
      await page.fill('#guess', String(f.answers[i]));
      await page.click('#reveal');
      await page.waitForFunction(k => window.frostPatterns.forge().next === k, i + 1);
    }
    await page.click('#hint'); await page.click('#hint'); await page.click('#show-me');
    await page.waitForSelector('#done:not([hidden])');
    assert.equal(await page.isVisible('#fresh'), true);
    assert.match(await page.textContent('#done'), /one just like it/i);
    assert.equal(await page.isEnabled('#modes button[data-mode=fill]'), false, 'a shown far jump does not unlock');
    await shot(page, '16-show-me-done');
    await page.click('#fresh');
    await page.waitForSelector('#predict:not([hidden])');
    const f = await forge(page);
    assert.equal(f.mode, 'dials');
    assert.deepEqual(f.targets.slice(0, 3), [6, 7, 10]);
    assert.equal(await page.locator('#art [data-term]').count(), 5);
    await page.close();
  });

  it('the first game-made pattern of a kind is gentle', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#modes button[data-mode=fill]');
    const f = await forge(page);
    assert.ok(f.start >= 1 && f.start <= 10 && f.step >= 2 && f.step <= 5, `start ${f.start}, step ${f.step}`);
    await page.close();
  });

  it('triangles, make your own: rows and extras set the rule; star snowflakes with the newest row glowing', async () => {
    const page = await open();
    await page.click('#kinds button[data-kind=triangles]');
    assert.equal(await page.getAttribute('#kinds button[data-kind=triangles]', 'aria-pressed'), 'true');
    await page.click('#side-up'); await page.click('#side-up');
    await page.click('#extra-up'); await page.click('#extra-up');
    assert.equal(await page.textContent('#side-value'), '3 rows');
    assert.equal(await page.textContent('#rule'), 'term n = (n + 2)(n + 3) ÷ 2 + 2');
    await page.click('#grow');
    await page.waitForSelector('#predict:not([hidden])');
    assert.equal(await page.locator('#art [data-term="5"] .flake').count(), 28, 'figure 5 has 7 rows: 28 snowflakes');
    assert.equal(await page.locator('#art [data-term="5"] .flake.new-layer').count(), 7, 'its newest row glows');
    assert.equal(await page.locator('#art [data-term="5"] .extra-tile').count(), 2);
    assert.equal(await page.locator('#art [data-ghost]').count(), 1);
    await shot(page, '17-triangles-predict');
    for (let i = 0; i < 3; i++) {
      const f = await forge(page);
      await page.fill('#guess', String(f.answers[i]));
      await page.click('#reveal');
      await page.waitForFunction(k => window.frostPatterns.forge().next === k, i + 1);
    }
    await page.click('#hint'); await page.click('#hint');
    assert.equal(await page.locator('#art [data-hint-picture]').count(), 1, 'the second far-jump hint shows two copies making a rectangle');
    await shot(page, '18-triangles-hint');
    const f = await forge(page);
    await page.fill('#guess', String(f.answers[3]));
    await page.click('#reveal');
    await page.waitForSelector('#done:not([hidden])');
    await shot(page, '19-triangles-done');
    assert.doesNotMatch(await page.textContent('body'), /spell|\bblock\b|\bdials?\b/i);
    await page.close();
  });

  it('triangles, fill and write: three blanks, or a typed rule with the on-screen keys', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#kinds button[data-kind=triangles]');
    await page.click('#modes button[data-mode=fill]');
    let f = await forge(page);
    const d = f.side - 1;
    await page.fill('#blank-td', String(d));
    await page.fill('#blank-te', String(d + 1));
    await page.fill('#blank-tc', String(f.extra));
    await page.click('#check-rule');
    await page.waitForSelector('#predict:not([hidden])');
    await shot(page, '20-triangles-fill');
    await page.click('#modes button[data-mode=write]');
    f = await forge(page);
    const d2 = f.side - 1;
    assert.equal(await page.isVisible('#rule-keys button[data-key="÷"]'), true);
    await page.type('#rule-text', 'n');
    await page.click('#rule-keys button[data-key="("]');
    await page.type('#rule-text', 'n + 1');
    await page.click('#rule-keys button[data-key=")"]');
    await page.click('#rule-keys button[data-key="÷"]');
    await page.type('#rule-text', '2');
    if (d2 !== 0 || f.extra !== 0) {
      await page.fill('#rule-text', `(n + ${d2})(n + ${d2 + 1}) ÷ 2 + ${f.extra}`);
    }
    await page.press('#rule-text', 'Enter');
    await page.waitForSelector('#predict:not([hidden])');
    await page.close();
  });

  it('expanding, make your own: tips and ×2/×3 set the rule; jumps ask for just the power', async () => {
    const page = await open();
    await page.click('#kinds button[data-kind=expanding]');
    await page.click('#tips-up'); await page.click('#tips-up');
    await page.click('#mult-up');
    assert.equal(await page.textContent('#tips-value'), '3');
    assert.equal(await page.textContent('#mult-value'), '× 3');
    assert.match(await page.innerHTML('#rule'), /term n = 3 × 3<sup>n − 1<\/sup>/, 'the exponent is a real superscript');
    await page.click('#grow');
    await page.waitForSelector('#predict:not([hidden])');
    // The latest three terms are drawn big; earlier ones collapse into "⋯ 1–2".
    assert.equal(await page.locator('#art [data-term]').count(), 3);
    assert.match(await page.textContent('#art'), /1–2/);
    assert.equal(await page.locator('#art [data-term="3"] .tip').count(), 27, 'term 3: 3 tips, split into 3, then 3 again');
    const tip = await page.locator('#art [data-term="3"] .tip').first().boundingBox();
    assert.ok(tip.width >= 7, `tips are ${tip.width.toFixed(1)}px wide`);
    assert.equal(await page.isVisible('#guess-prefix'), false, 'next two are plain numbers');
    await shot(page, '21-expanding-predict');
    for (let i = 0; i < 2; i++) {
      const f = await forge(page);
      await page.fill('#guess', String(f.answers[i]));
      await page.click('#reveal');
      await page.waitForFunction(k => window.frostPatterns.forge().next === k, i + 1);
    }
    assert.equal(await page.isVisible('#guess-prefix'), true);
    assert.equal(await page.textContent('#guess-prefix'), 'term 10 = 3 × 3');
    await page.fill('#guess', String(3 * 3 ** 9));
    await page.click('#reveal');
    assert.match(await page.textContent('#feedback'), /just the power/i);
    await page.fill('#guess', '9');
    await page.click('#reveal');
    await page.waitForFunction(() => window.frostPatterns.forge().next === 3);
    await shot(page, '22-expanding-far');
    const f = await forge(page);
    await page.fill('#guess', String(f.answers[3]));
    await page.click('#reveal');
    await page.waitForSelector('#done:not([hidden])');
    assert.match(await page.innerHTML('#trail'), /<sup>9<\/sup>/);
    await shot(page, '23-expanding-done');
    assert.doesNotMatch(await page.textContent('body'), /spell|\bblock\b|\bdials?\b|doubling/i);
    await page.close();
  });

  it('expanding, fill and write: two blanks, or a typed rule with ^ and ×', async () => {
    const page = await open('?checks&seed=4&unlock');
    await page.click('#kinds button[data-kind=expanding]');
    await page.click('#modes button[data-mode=fill]');
    let f = await forge(page);
    await page.fill('#blank-xa', String(f.tips));
    await page.fill('#blank-xr', String(f.mult));
    await page.click('#check-rule');
    await page.waitForSelector('#predict:not([hidden])');
    await shot(page, '24-expanding-fill');
    await page.click('#modes button[data-mode=write]');
    f = await forge(page);
    await page.type('#rule-text', String(f.tips));
    await page.click('#rule-keys button[data-key="×"]');
    await page.type('#rule-text', String(f.mult));
    await page.click('#rule-keys button[data-key="^"]');
    await page.click('#rule-keys button[data-key="("]');
    await page.type('#rule-text', 'n − 1');
    await page.click('#rule-keys button[data-key=")"]');
    await page.press('#rule-text', 'Enter');
    await page.waitForSelector('#predict:not([hidden])');
    await page.close();
  });

  it('fits a phone screen without sideways scrolling', async () => {
    const page = await open('?checks&seed=4', { viewport: { width: 390, height: 844 } });
    await page.click('#grow');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(wide <= 390, `page is ${wide}px wide`);
    const smallest = await page.evaluate(() => Math.min(...[...document.querySelectorAll('#art .badge-text')].map(t => t.getBoundingClientRect().height)));
    assert.ok(smallest >= 15, `icicle numbers are ${smallest.toFixed(1)}px tall on a phone`);
    await page.focus('#guess');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const art = await page.evaluate(() => { const r = document.querySelector('#art').getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
    assert.ok(art.bottom > 100 && art.top < 844, 'the icicle window stays in view while typing an answer');
    await shot(page, '6-phone');
    await page.close();
  });

  it('had no page errors', () => assert.deepEqual(errors, []));
});
