// Browser checks for the SHSAT Study Desk page.
// Run from the repository root: NODE_PATH="$(npm root -g)" node --test games/shsat-desk/checks/browser.check.mjs
// Named *.check.mjs so the Vitest run in GitHub Actions does not pick it up. A tiny built-in server
// stands in for Vite (CSS imported from JavaScript).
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

async function open(query = '?checks', viewport = { width: 1200, height: 900 }) {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/games/shsat-desk/${query}`);
  await page.waitForSelector('#start');
  return page;
}
async function begin(page, count = 3) {
  await page.check(`input[name=count][value="${count}"]`);
  await page.click('#start');
  await page.waitForSelector('#work:not([hidden])');
}
const current = page => page.evaluate(() => window.studyDesk.session.current.problem);
const bubbleLetters = page => page.$$eval('#bubbles .bubble', b => b.map(x => x.textContent));

describe('SHSAT Study Desk page', () => {
  it('loads with its own title, the not-affiliated note and a link back to the arcade', async () => {
    const page = await open();
    assert.match(await page.title(), /SHSAT/);
    assert.match(await page.textContent('h1'), /Study Desk/);
    assert.match(await page.textContent('#disclaimer'), /style of the NYC SHSAT; not affiliated with NYC Public Schools/);
    assert.equal(await page.getAttribute('.arcade-link', 'href'), '/');
    await page.close();
  });

  it('question 1 shows 4 choices lettered A–D on the booklet and the answer sheet', async () => {
    const page = await open('?checks&first=SH046');
    await begin(page);
    assert.deepEqual(await bubbleLetters(page), ['A', 'B', 'C', 'D']);
    assert.equal(await page.locator('#q-choices .choice').count(), 4);
    assert.match(await page.textContent('#q-choices .choice >> nth=0'), /^\(A\)/);
    assert.equal(await page.isVisible('#fill-box'), false);
    await page.close();
  });

  it('question 2 uses the letters E–H, and the E–H keys pick choices', async () => {
    const page = await open('?checks&first=SH046');
    await begin(page);
    await page.evaluate(() => { const s = window.studyDesk.session; s.bank = s.bank.filter(p => p.type === 'mc'); });
    const p = await current(page);
    await page.check(`#bubble-${p.answer}`);
    await page.click('#check');
    await page.click('#next');
    assert.equal((await current(page)).type, 'mc');
    assert.deepEqual(await bubbleLetters(page), ['E', 'F', 'G', 'H']);
    assert.match(await page.textContent('#q-choices .choice >> nth=1'), /^\(F\)/);
    await page.keyboard.press('g');
    assert.equal(await page.isChecked('#bubble-C'), true, 'G picks the third choice');
    await page.close();
  });

  it('feedback on an even question names the E–H letter the student saw', async () => {
    const page = await open('?checks&first=SH046');
    await begin(page);
    await page.evaluate(() => { const s = window.studyDesk.session; s.bank = s.bank.filter(p => p.type === 'mc'); });
    const p = await current(page);
    await page.check(`#bubble-${p.answer}`);
    await page.click('#check');
    await page.click('#next');
    const q = await current(page);
    const wrong = q.choices.find(c => !c.correct);
    await page.check(`#bubble-${wrong.letter}`);
    await page.click('#check');
    const shownWrong = 'EFGH'['ABCD'.indexOf(wrong.letter)], shownRight = 'EFGH'['ABCD'.indexOf(q.answer)];
    const text = await page.textContent('#feedback');
    assert.ok(text.includes(`You chose (${shownWrong})`), text);
    assert.ok(text.includes(`The answer is (${shownRight})`), text);
    await page.close();
  });

  it('a fill-in question shows a box to type in instead of bubbles, and checks typed numbers', async () => {
    const page = await open('?checks&first=SH045');
    await begin(page);
    assert.equal(await page.isVisible('#fill-box'), true);
    assert.equal(await page.isVisible('#bubbles'), false);
    assert.match(await page.textContent('#q-choices'), /Fill-in question/);
    await page.click('#check');
    assert.match(await page.textContent('#check-msg'), /Type your answer/);
    await page.fill('#fill-input', 'abc');
    await page.click('#check');
    assert.match(await page.textContent('#check-msg'), /Type a number/);
    await page.fill('#fill-input', '-.5');
    await page.click('#check');
    assert.match(await page.textContent('#feedback'), /^Correct! −0\.5/);
    await page.close();
  });

  it('a typed answer that matches a common mistake names it', async () => {
    const page = await open('?checks&first=SH045');
    await begin(page);
    await page.fill('#fill-input', '-4.9');
    await page.keyboard.press('Enter');
    const text = await page.textContent('#feedback');
    assert.match(text, /Not quite\. You wrote −?-?4\.9/);
    assert.match(text, /usually comes from this mistake: treated − \(−2\.2\) as − 2\.2/);
    assert.match(text, /The answer is −0\.5/);
    await page.close();
  });

  it('shows data tables as real tables', async () => {
    const page = await open('?checks&first=SH094');
    await begin(page);
    assert.equal(await page.locator('#q-figure table.fig-table th').count(), 2);
    assert.match(await page.textContent('#q-figure caption'), /QUIZ SCORES/);
    await page.close();
  });

  it('remembers seen SHSAT problems in its own list, separate from the Hunter Study Desk', async () => {
    const page = await open('?checks&first=SH046');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('studyDesk.seenProblems.v1', JSON.stringify(['HM001'])); });
    await begin(page);
    const lists = await page.evaluate(() => [localStorage.getItem('shsatDesk.seenProblems.v1'), localStorage.getItem('studyDesk.seenProblems.v1')]);
    assert.deepEqual(JSON.parse(lists[0]), ['SH046']);
    assert.deepEqual(JSON.parse(lists[1]), ['HM001']);
    await page.close();
  });

  it('fits a phone screen, even with a table or a wide figure', async () => {
    for (const id of ['SH094', 'SH084', 'SH097']) {
      const page = await open(`?checks&first=${id}`, { width: 390, height: 844 });
      await begin(page);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} scrolls sideways`);
      await page.close();
    }
  });

  it('appears on the arcade landing page with its cover art', async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/`);
    const card = page.locator('.game-card-link[data-game="shsat-desk"]');
    await card.waitFor({ timeout: 5000 });
    assert.equal(await card.getAttribute('href'), '/games/shsat-desk/');
    assert.match(await card.textContent(), /SHSAT/);
    assert.ok(await page.$eval('.game-card-link[data-game="shsat-desk"] img', i => i.complete && i.naturalWidth > 0), 'cover loads');
    const fit = await page.$eval('.game-card-link[data-game="shsat-desk"]', c => c.querySelector('.game-action').getBoundingClientRect().bottom <= c.getBoundingClientRect().bottom);
    assert.ok(fit, 'button inside the card');
    await page.close();
  });

  it('had no script errors on any page', () => assert.deepEqual(errors, []));
});
