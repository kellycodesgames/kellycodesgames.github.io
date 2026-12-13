// Browser checks for Study Desk, run in a real (hidden) Chromium browser with Playwright.
//
// Run from the repository root:
//   NODE_PATH="$(npm root -g)" node --test games/study-desk/checks/browser.check.mjs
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

// ?checks exposes the session and lets checks pretend time has passed; &first=HMxxx forces the first problem.
async function open(query = '?checks', options = {}, beforeLoad, beforeLoadArg) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options });
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  if (beforeLoad) await page.addInitScript(beforeLoad, beforeLoadArg);
  await page.goto(`${base}/games/study-desk/${query}`);
  await page.waitForSelector('#start');
  return page;
}
async function begin(page, count = 3, timer = 'on') {
  await page.check(`input[name=count][value="${count}"]`);
  await page.check(`input[name=timer][value=${timer}]`);
  await page.click('#start');
  await page.waitForSelector('#work:not([hidden])');
}
const current = page => page.evaluate(() => { const s = window.studyDesk.session; const p = s.current.problem; return { id: p.id, topic: p.topic, answer: p.answer, wrong: p.choices.find(c => !c.correct && c.mistake)?.letter, number: s.number, answered: s.answered.length }; });
const visible = (page, sel) => page.isVisible(sel);

describe('Study Desk page', () => {
  it('loads with its title, a link back to the arcade, and the not-affiliated note', async () => {
    const page = await open('');
    assert.match(await page.title(), /Study Desk/);
    assert.equal(await page.getAttribute('a.arcade-link', 'href'), '/');
    assert.match(await page.textContent('#disclaimer'), /Practice in the style of the Hunter College High School exam; not affiliated with the school\./);
    await page.close();
  });

  it('starts a 3-problem session with a visible, running timer', async () => {
    const page = await open();
    await begin(page, 3, 'on');
    assert.match(await page.textContent('#progress'), /Problem 1 of 3/);
    assert.equal(await visible(page, '#clock'), true);
    const t1 = await page.textContent('#clock'); await page.waitForTimeout(1300);
    assert.notEqual(await page.textContent('#clock'), t1, 'clock is running');
    await page.close();
  });

  it('starts a 5-problem session with no timer shown', async () => {
    const page = await open();
    await begin(page, 5, 'off');
    assert.match(await page.textContent('#progress'), /Problem 1 of 5/);
    assert.equal(await visible(page, '#clock'), false);
    await page.close();
  });

  it('shows the problem on the booklet page with five choices, and a diagram when there is one', async () => {
    const page = await open('?checks&first=HM033');
    await begin(page);
    assert.match(await page.textContent('#q-stem'), /10-by-10 square/);
    assert.equal(await page.$$eval('#q-choices .choice', c => c.length), 5);
    assert.ok(await page.$('#q-figure svg'), 'diagram drawn');
    assert.equal(await page.$$eval('input[name=answer]', i => i.length), 5);
    await page.close();
  });

  it('asks for a choice before checking, and lets students pick by bubble, by the booklet, or with the A–E keys', async () => {
    const page = await open();
    await begin(page);
    await page.click('#check');
    assert.match(await page.textContent('#check-msg'), /Choose an answer first/);
    await page.click('label[for=bubble-B]');
    assert.equal(await page.isChecked('#bubble-B'), true);
    await page.click('#q-choices .choice[data-letter="D"]');
    assert.equal(await page.isChecked('#bubble-D'), true);
    await page.locator('body').press('c');
    assert.equal(await page.isChecked('#bubble-C'), true);
    await page.close();
  });

  it('a right answer: “Correct”, the answer circled on the booklet, then a different kind of problem', async () => {
    const page = await open();
    await begin(page);
    const p = await current(page);
    await page.check(`#bubble-${p.answer}`); await page.click('#check');
    assert.match(await page.textContent('#feedback'), /Correct/);
    assert.ok(await page.$(`#q-choices .choice[data-letter="${p.answer}"].circled`));
    assert.equal(await visible(page, '#next'), true);
    assert.equal(await visible(page, '#similar'), false);
    await page.click('#next');
    const q = await current(page);
    assert.notEqual(q.topic, p.topic);
    assert.match(await page.textContent('#progress'), /Problem 2 of 3/);
    await page.close();
  });

  it('a wrong answer: names the likely mistake in red pen, then offers a similar or a random problem', async () => {
    const page = await open();
    await begin(page);
    const p = await current(page);
    const mistake = await page.evaluate(l => window.studyDesk.session.current.problem.choices.find(c => c.letter === l).mistake, p.wrong);
    await page.check(`#bubble-${p.wrong}`); await page.click('#check');
    const fb = await page.textContent('#feedback');
    assert.match(fb, /Not quite/);
    assert.ok(fb.includes(mistake.slice(1, 25)), `feedback names the mistake: ${fb}`);
    assert.equal(await visible(page, '#pen-note'), true);
    assert.ok(await page.$(`#q-choices .choice[data-letter="${p.wrong}"].crossed`));
    assert.equal(await visible(page, '#similar'), true);
    assert.equal(await visible(page, '#random'), true);
    await page.click('#similar');
    assert.equal((await current(page)).topic, p.topic);
    await page.close();
  });

  it('“I’ve seen this problem before” swaps the problem without counting it, and remembers it', async () => {
    const page = await open();
    await begin(page);
    const p = await current(page);
    await page.click('#seen-before');
    const q = await current(page);
    assert.notEqual(q.id, p.id);
    assert.match(await page.textContent('#progress'), /Problem 1 of 3/);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('studyDesk.seenProblems.v1')));
    assert.ok(stored.includes(p.id) && stored.includes(q.id));
    await page.close();
  });

  it('avoids problems this device has already seen', async () => {
    const page = await open('?checks', {}, () => { localStorage.setItem('studyDesk.seenProblems.v1', JSON.stringify(Array.from({ length: 120 }, (_, i) => `HM${String(i + 1).padStart(3, '0')}`).filter(id => id !== 'HM077'))); });
    await begin(page);
    assert.equal((await current(page)).id, 'HM077');
    await page.close();
  });

  it('timer on: a right answer after more than 2 minutes shows the shortcut automatically', async () => {
    const page = await open('?checks&first=HM033');
    await begin(page, 3, 'on');
    await page.evaluate(() => window.studyDesk.setElapsed(130000));
    await page.check('#bubble-E'); await page.click('#check');
    assert.equal(await visible(page, '#coach'), true);
    assert.match(await page.textContent('#coach'), /Where P sits doesn’t matter/);
    assert.equal(await visible(page, '#coach-offer'), false);
    await page.close();
  });

  it('timer off: time is kept quietly, and the shortcut is offered as a choice', async () => {
    const page = await open('?checks&first=HM033');
    await begin(page, 3, 'off');
    await page.evaluate(() => window.studyDesk.setElapsed(130000));
    await page.check('#bubble-E'); await page.click('#check');
    assert.equal(await visible(page, '#coach'), false);
    assert.equal(await visible(page, '#coach-offer'), true);
    await page.click('#coach-offer');
    assert.equal(await visible(page, '#coach'), true);
    await page.close();
  });

  it('a quick right answer gets no coaching', async () => {
    const page = await open('?checks&first=HM033');
    await begin(page, 3, 'on');
    await page.check('#bubble-E'); await page.click('#check');
    assert.equal(await visible(page, '#coach'), false);
    assert.equal(await visible(page, '#coach-offer'), false);
    await page.close();
  });

  it('never doubles a period after an answer that ends in one (like “p.m.”)', async () => {
    const page = await open('?checks&first=HM036');
    await begin(page);
    await page.check('#bubble-A'); await page.click('#check');
    const fb = await page.textContent('#feedback');
    assert.match(fb, /p\.m\./);
    assert.doesNotMatch(fb, /\.\./, fb);
    await page.close();
  });

  it('ends with a summary after the chosen number of problems, and can start again', async () => {
    const page = await open();
    await begin(page, 3, 'on');
    for (let i = 0; i < 3; i++) {
      const p = await current(page);
      const letter = i === 1 ? p.wrong : p.answer;
      await page.check(`#bubble-${letter}`); await page.click('#check');
      if (i < 2) await page.click(i === 1 ? '#random' : '#next');
    }
    assert.equal(await visible(page, '#results-btn'), true);
    await page.click('#results-btn');
    await page.waitForSelector('#results:not([hidden])');
    assert.match(await page.textContent('#score'), /2 of 3/);
    assert.doesNotMatch(await page.textContent('#results-list'), /[a-z0-9)]\.\./, 'no doubled periods');
    assert.equal(await page.$$eval('#results-list li', li => li.length), 3);
    await page.click('#again');
    assert.equal(await visible(page, '#start-panel'), true);
    await page.close();
  });

  it('fits a phone screen, with answer bubbles big enough to tap', async () => {
    const page = await open('?checks', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await begin(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), 'no sideways scrolling');
    const h = await page.$eval('label[for=bubble-A]', e => e.getBoundingClientRect().height);
    assert.ok(h >= 44, `bubble row ${h}px tall`);
    await page.close();
  });

  it('appears on the arcade landing page with its cover art', async () => {
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/`);
    const card = page.locator('a[href="/games/study-desk/"]');
    await card.first().waitFor({ timeout: 5000 });
    assert.match(await card.first().textContent(), /Study Desk/);
    const ok = await page.$eval('a[href="/games/study-desk/"] img', i => i.complete && i.naturalWidth > 0);
    assert.ok(ok, 'cover loads');
    await page.close();
  });

  it('the arcade card fits its text: the "Open prototype" button sits fully inside the card', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/`);
    await page.locator('.game-card-link[data-game="study-desk"]').waitFor({ timeout: 5000 });
    const m = await page.$eval('.game-card-link[data-game="study-desk"]', card => {
      const c = card.getBoundingClientRect(), b = card.querySelector('.game-action').getBoundingClientRect();
      return { cardBottom: Math.round(c.bottom), buttonBottom: Math.round(b.bottom) };
    });
    assert.ok(m.buttonBottom <= m.cardBottom, `button bottom ${m.buttonBottom} is past card bottom ${m.cardBottom}`);
    await page.close();
  });

  it('no history yet: the "Start fresh" line is hidden', async () => {
    const page = await open('?checks', {}, () => localStorage.removeItem('studyDesk.seenProblems.v1'));
    assert.equal(await page.isVisible('#seen-reset'), false);
    await page.close();
  });

  it('"Start fresh" shows how many problems were seen and asks before clearing; Cancel keeps them', async () => {
    const page = await open('?checks', {}, () => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('studyDesk.seenProblems.v1', JSON.stringify(['HM001', 'HM002', 'HM003', 'HM004', 'HM005', 'HM006', 'HM007', 'HM008', 'HM009', 'HM010', 'HM011', 'HM012'])); } });
    assert.match(await page.textContent('#seen-reset'), /You.ve seen 12 of 120 problems\./);
    assert.equal(await page.isVisible('#reset-confirm'), false);
    await page.click('#reset-start');
    const ask = await page.textContent('#reset-confirm');
    assert.match(ask, /Are you sure\? You may see problems you.ve already done!/);
    assert.match(await page.textContent('#reset-yes'), /Yes, clear history/);
    assert.match(await page.textContent('#reset-cancel'), /Cancel/);
    await page.click('#reset-cancel');
    assert.equal(await page.isVisible('#reset-confirm'), false);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('studyDesk.seenProblems.v1'))).length, 12);
    await page.close();
  });

  it('"Yes, clear history" empties the list, hides the line, and the next session can show any problem', async () => {
    const all = Array.from({ length: 120 }, (_, i) => `HM${String(i + 1).padStart(3, '0')}`);
    const page = await open('?checks', {}, (ids) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('studyDesk.seenProblems.v1', JSON.stringify(ids)); } }, all);
    assert.match(await page.textContent('#seen-reset'), /120 of 120/);
    await page.click('#reset-start');
    await page.click('#reset-yes');
    assert.equal(await page.isVisible('#seen-reset'), false);
    const stored = await page.evaluate(() => localStorage.getItem('studyDesk.seenProblems.v1'));
    assert.ok(stored === null || JSON.parse(stored).length === 0, 'history cleared');
    await begin(page);
    const first = (await current(page)).id;
    const after = JSON.parse(await page.evaluate(() => localStorage.getItem('studyDesk.seenProblems.v1')));
    assert.deepEqual(after, [first], 'only the new problem is remembered');
    await page.close();
  });

  it('had no script errors on any page', () => {
    assert.deepEqual(errors, []);
  });
});
