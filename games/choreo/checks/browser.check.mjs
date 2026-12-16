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
    for (const m of ['pairs']) assert.ok(await page.isDisabled(`#moves [data-move="${m}"]`), `${m} is "coming soon"`);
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
    assert.ok(await page.locator('#closeup .hair.short').count() >= 1);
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

describe('Choreo Twizzles', () => {
  const tw = page => page.evaluate(() => { const r = window.choreo.tw.round(); return JSON.parse(JSON.stringify(r)); });
  const settle = page => page.waitForFunction(() => !window.choreo.tw.moving(), null, { timeout: 15000 });
  const task = r => r.tasks[r.next];
  async function solve(page, how = 'number') {
    const r = await tw(page), t = task(r);
    if (t.kind === 'rule') {
      await page.fill('#tw-rule-a', String(r.step));
      if (r.level > 1) await page.fill('#tw-rule-b', String(r.start));
      await page.click('#tw-rule-check');
    } else {
      const v = r.start + r.step * t.n;
      await page.fill('#tw-answer', how === 'working' ? `${r.step} × ${t.n} + ${r.start}` : String(v));
      await page.press('#tw-answer', 'Enter');
    }
    await page.waitForFunction(k => window.choreo.tw.round().next === k, r.next + 1);
  }
  async function openTwizzles(query) {
    const page = await open(query);
    await page.click('#moves [data-move="twizzles"]');
    return page;
  }

  it('the Twizzles button opens the twizzle controls at level 1 (start 0 m, 3 m per twizzle)', async () => {
    const page = await openTwizzles();
    assert.equal(await page.getAttribute('#moves [data-move="twizzles"]', 'aria-pressed'), 'true');
    assert.ok(await page.isVisible('#tw-make'));
    assert.ok(await page.isHidden('#make'), 'spin controls hidden');
    assert.equal(await page.textContent('#tw-start-value'), '0');
    assert.equal(await page.textContent('#tw-step-value'), '3');
    assert.match(await page.textContent('#rink .ruler'), /30 m/, 'twizzle 10 fits in 30 m, so the ruler shows 30 m');
    await shot(page, 'tw-1-start');
    await page.close();
  });

  it('skating shows twizzles 1–4 with their working, and asks about twizzle 5', async () => {
    const page = await openTwizzles();
    await page.click('#tw-skate');
    assert.equal(await page.locator('#program .known').count(), 4);
    const fourth = await page.textContent('#program .known >> nth=3');
    assert.match(fourth, /12 m/);
    assert.match(fourth, /3 × 4/);
    assert.match(await page.textContent('#tw-ask'), /twizzle 5\b/i);
    await page.close();
  });

  it('each twizzle is exactly one full turn while travelling the step, and the close-up matches', async () => {
    const page = await openTwizzles('?checks&seed=3&unlock');
    await page.click('#levels [data-level="2"]');
    await page.click('#tw-start-up'); // start 2 m
    await page.click('#tw-step-up');  // 4 m per twizzle
    await page.evaluate(() => {
      window.trace = { bad: 0, back: 0, last: null };
      (function f() {
        const a = window.choreo.tw.angle(), c = Number(document.getElementById('closeup').dataset.angle);
        if (Math.abs(a - c) > 0.01) window.trace.bad++;
        if (window.trace.last !== null && a < window.trace.last - 0.01) window.trace.back++;
        window.trace.last = a; requestAnimationFrame(f);
      })();
    });
    await page.click('#tw-skate'); await settle(page);
    assert.equal(await page.evaluate(() => window.choreo.tw.pos()), 2 + 4 * 4);
    assert.equal(await page.evaluate(() => window.choreo.tw.angle()), 90 + 4 * 360);
    await solve(page); await settle(page);
    assert.equal(await page.evaluate(() => window.choreo.tw.pos()), 2 + 4 * 5);
    assert.equal(await page.evaluate(() => window.choreo.tw.angle()), 90 + 5 * 360);
    const trace = await page.evaluate(() => window.trace);
    assert.equal(trace.bad, 0, 'close-up angle always equals the rink skater');
    assert.equal(trace.back, 0, 'never turns backwards');
    await shot(page, 'tw-2-moving');
    await page.close();
  });

  it('typed working counts; a wrong number says so and stays put', async () => {
    const page = await openTwizzles();
    await page.click('#tw-skate');
    await page.fill('#tw-answer', '14'); await page.click('#tw-check');
    assert.match(await page.textContent('#tw-feedback'), /not quite/i);
    assert.equal((await tw(page)).next, 0);
    await solve(page, 'working');
    assert.equal((await tw(page)).next, 1);
    await page.close();
  });

  it('level 1: after twizzle 10 the rule has one blank; finishing opens level 2', async () => {
    const page = await openTwizzles();
    await page.click('#tw-skate');
    for (let i = 0; i < 3; i++) await solve(page);
    assert.ok(await page.isVisible('#tw-rule-form'));
    assert.ok(await page.isHidden('#tw-rule-b'), 'level 1 has no "+ start" blank');
    await shot(page, 'tw-3-rule');
    await solve(page);
    await solve(page);
    assert.match(await page.textContent('#tw-feedback'), /rink/);
    assert.ok(await page.isVisible('#done'));
    await page.click('#next-level');
    assert.equal(await page.textContent('#tw-start-value'), '1');
    await page.close();
  });

  it('level 3: the rule comes first (two blanks), and the far twizzle offers 4 choices', async () => {
    const page = await openTwizzles('?checks&seed=3&unlock');
    await page.click('#levels [data-level="3"]');
    await page.click('#tw-skate');
    assert.ok(await page.isVisible('#tw-rule-b'));
    for (let i = 0; i < 3; i++) await solve(page);
    assert.equal(await page.locator('#tw-choices button').count(), 4);
    await shot(page, 'tw-4-choices');
    const r = await tw(page);
    await page.click(`#tw-choices button[data-value="${r.start + r.step * r.far}"]`);
    assert.ok(await page.isVisible('#done'));
    await page.close();
  });

  it('two hints, then Show me', async () => {
    const page = await openTwizzles();
    await page.click('#tw-skate');
    assert.ok(await page.isHidden('#tw-show-me'));
    await page.click('#tw-hint'); await page.click('#tw-hint');
    assert.match(await page.textContent('#tw-hint-text'), /Add 3 m to 12 m/);
    await page.click('#tw-show-me');
    assert.equal((await tw(page)).next, 1);
    await page.close();
  });

  it('switching back to Spins brings the spin controls back', async () => {
    const page = await openTwizzles();
    await page.click('#moves [data-move="spins"]');
    assert.ok(await page.isVisible('#make'));
    assert.ok(await page.isHidden('#tw-make'));
    await page.close();
  });
});

describe('Choreo Jumps', () => {
  const jr = page => page.evaluate(() => JSON.parse(JSON.stringify(window.choreo.jp.round())));
  const settle = page => page.waitForFunction(() => !window.choreo.jp.moving(), null, { timeout: 30000 });
  const angle = page => page.evaluate(() => window.choreo.jp.angle());
  async function openJumps(query) {
    const page = await open(query);
    await page.click('#moves [data-move="jumps"]');
    return page;
  }
  async function pick(page, jump, size) {
    await page.click(`#jp-practice [data-jump="${jump}"]`);
    await page.click(`#jp-sizes [data-size="${size}"]`);
  }
  function traceTurns(page) {
    return page.evaluate(() => {
      window.trace = { bad: 0, last: null, back: 0, poses: [] };
      (function f() {
        const a = window.choreo.jp.angle(), c = Number(document.getElementById('closeup').dataset.angle);
        const p = document.querySelector('#closeup .figure')?.dataset.pose;
        if (Math.abs(a - c) > 0.01) window.trace.bad++;
        if (window.trace.last !== null && a < window.trace.last - 0.01) window.trace.back++;
        if (p && window.trace.poses[window.trace.poses.length - 1] !== p) window.trace.poses.push(p);
        window.trace.last = a; requestAnimationFrame(f);
      })();
    });
  }

  it('opens on Practice jumps: two groups of jumps, the notebook, no level bar', async () => {
    const page = await openJumps();
    assert.equal(await page.getAttribute('#jp-modes [data-mode="practice"]', 'aria-pressed'), 'true');
    assert.equal(await page.locator('#jp-same button').count(), 5);
    assert.equal(await page.locator('#jp-opp button').count(), 2);
    assert.match(await page.textContent('#jp-same'), /Toe loop.*Salchow.*Loop.*Flip.*Lutz/s);
    assert.match(await page.textContent('#jp-opp'), /Waltz jump.*Axel/s);
    assert.ok(await page.isHidden('#levels'));
    assert.ok(await page.isVisible('#notebook'));
    assert.ok(await page.isHidden('#program'));
    assert.ok(await page.isHidden('#make') && await page.isHidden('#tw-make'));
    await page.close();
  });

  it('Preview: a double axel turns exactly 2½ turns from facing N, through knee bend, air and landing', async () => {
    const page = await openJumps();
    await pick(page, 'axel', 'double');
    assert.equal(await angle(page), 0, 'axel takes off facing forwards (N)');
    await traceTurns(page);
    await page.click('#jp-preview'); await settle(page);
    assert.equal(await angle(page), 5 * 180);
    const t = await page.evaluate(() => window.trace);
    assert.equal(t.bad, 0, 'close-up matches the rink');
    assert.equal(t.back, 0);
    assert.deepEqual(t.poses.filter(p => p !== 'ready'), ['crouch', 'air', 'land']);
    await shot(page, 'jp-1-preview');
    await page.close();
  });

  it('backward jumps start facing S; the waltz jump is single only', async () => {
    const page = await openJumps();
    for (const [j, want] of [['toe loop', 180], ['salchow', 180], ['loop', 180], ['flip', 180], ['lutz', 180], ['waltz', 0], ['axel', 0]]) {
      await page.click(`#jp-practice [data-jump="${j}"]`);
      assert.equal(await angle(page), want, j);
    }
    await page.click('#jp-practice [data-jump="waltz"]');
    for (const z of ['double', 'triple', 'quad']) assert.ok(await page.isDisabled(`#jp-sizes [data-size="${z}"]`), z);
    await page.close();
  });

  it('a combination needs 2 jumps; triple axel + double toe loop lands the opposite way', async () => {
    const page = await openJumps();
    await pick(page, 'axel', 'triple'); await page.click('#jp-add');
    await page.click('#jp-answers [data-answer="opposite"]');
    assert.match(await page.textContent('#jp-feedback'), /at least 2/);
    await pick(page, 'toe loop', 'double'); await page.click('#jp-add');
    assert.match(await page.textContent('#jp-combo'), /Triple axel \+ Double toe loop/);
    await page.click('#jp-answers [data-answer="opposite"]');
    await settle(page);
    assert.equal(await angle(page), 11 * 180);
    assert.match(await page.textContent('#jp-feedback'), /5½ turns/);
    assert.match(await page.textContent('#notebook'), /Triple axel \+ Double toe loop\s*5½\s*opposite way\s*✓/);
    assert.match(await page.textContent('#jp-score'), /1 of 1/);
    await shot(page, 'jp-2-combo');
    await page.close();
  });

  describe('Full program', () => {
    const pg = page => page.evaluate(() => JSON.parse(JSON.stringify(window.choreo.pg.round())));
    const pgSettle = page => page.waitForFunction(() => !window.choreo.pg.moving(), null, { timeout: 40000 });
    async function openProgram(query) {
      const page = await openJumps(query);
      await page.click('#jp-modes [data-mode="program"]');
      return page;
    }

    it('shows the program as moves and asks for the final facing; level 1 uses N, E, S, W', async () => {
      const page = await openProgram();
      assert.ok(await page.isVisible('#pg-section'));
      assert.ok(await page.isHidden('#jp-practice'));
      assert.ok(await page.isVisible('#program'));
      assert.ok(await page.isHidden('#notebook'));
      assert.match(await page.textContent('#levels'), /Level 1.*Level 2.*Level 3/s);
      assert.equal(await page.locator('#program li.move').count(), 3);
      assert.match(await page.textContent('#pg-ask'), /face at the end/);
      for (const d of ['NE', 'SE', 'SW', 'NW']) assert.ok(await page.isDisabled(`#pg-compass [data-dir="${d}"]`), d);
      await shot(page, 'pg-1-start');
      await page.close();
    });

    it('a right answer plays the program: the skater turns exactly the total, ending the right way', async () => {
      const page = await openProgram('?checks&seed=3&unlock');
      await page.click('#levels [data-level="2"]');
      const r = await pg(page);
      const end = await page.evaluate(() => window.choreo.pg.end());
      const total = await page.evaluate(() => window.choreo.pg.totalEighths());
      await page.click(`#pg-compass [data-dir="${end}"]`);
      await pgSettle(page);
      assert.equal(await angle(page), total * 45);
      assert.match(await page.textContent('#pg-feedback'), /Yes!/);
      assert.ok(await page.isVisible('#pg-next'));
      assert.equal(r.program.moves.length, 4);
      await shot(page, 'pg-2-played');
      await page.close();
    });

    it(`three programs solved open the next level`, async () => {
      const page = await openProgram('?checks&seed=5');
      for (let i = 0; i < 3; i++) {
        const end = await page.evaluate(() => window.choreo.pg.end());
        await page.click(`#pg-compass [data-dir="${end}"]`);
        await pgSettle(page);
        if (i < 2) await page.click('#pg-next');
      }
      assert.ok(await page.isEnabled('#levels [data-level="2"]'));
      assert.match(await page.textContent('#pg-feedback'), /Level 2 is open/);
      await page.close();
    });

    it('level 3: pick the missing spin from 4 choices', async () => {
      const page = await openProgram('?checks&seed=7&unlock');
      await page.click('#levels [data-level="3"]');
      assert.equal(await page.locator('#pg-options button').count(), 4);
      assert.ok(await page.isHidden('#pg-compass'));
      assert.equal(await page.locator('#program li.gap-move').count(), 1);
      const r = await pg(page);
      await page.click(`#pg-options button[data-index="${r.program.answer}"]`);
      await pgSettle(page);
      assert.match(await page.textContent('#pg-feedback'), /Yes!/);
      await shot(page, 'pg-3-missing');
      await page.close();
    });

    it('two hints, then Show me', async () => {
      const page = await openProgram();
      assert.ok(await page.isHidden('#pg-show-me'));
      await page.click('#pg-hint');
      assert.match(await page.textContent('#pg-hint-text'), /Add up the turns/);
      await page.click('#pg-hint');
      await page.click('#pg-show-me');
      await pgSettle(page);
      assert.match(await page.textContent('#pg-feedback'), /ends facing/);
      await page.close();
    });
  });

  it('switching to Spins and back works', async () => {
    const page = await openJumps();
    await page.click('#moves [data-move="spins"]');
    assert.ok(await page.isVisible('#make'));
    assert.ok(await page.isHidden('#jp-panel'));
    assert.ok(await page.isVisible('#program'));
    assert.ok(await page.isHidden('#notebook'));
    assert.ok(await page.isVisible('#levels'));
    assert.equal(await page.getAttribute('#closeup .figure', 'data-pose'), 'spin');
    await page.close();
  });
});

describe('after Twizzles', () => { it('had no script errors', () => assert.deepEqual(errors, [])); });
