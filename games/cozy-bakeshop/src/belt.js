// The decorating line, running: cookies ride the belt under the nozzles, and each nozzle drops its
// decoration on every nth cookie. The belt stops when cookie `upTo` has passed the last nozzle.
import { decoration } from './art.js';

const W = 640, H = 230, SPACING = 58, SPEED = SPACING * 4; // 4 cookies a second
const BELT_Y = 128, R = 19;
const LEAD = SPEED * 0.25; // a decoration leaves the nozzle a quarter second before its cookie is underneath
const NOZZLE_Y = 48;

export function runBelt(container, { every, decorations, upTo, target = upTo, count = false, compact = false, onDone = () => {} }) {
  const NS = 'http://www.w3.org/2000/svg';
  const nozzles = every.length === 3 ? [170, 300, 430] : every.length === 2 ? [220, 400] : [320];
  // Cookies ride right to left, so the leftmost nozzle is the last one they pass.
  const lastX = nozzles[0];
  const startX = W + 40;
  const endOffset = startX + (upTo - 1) * SPACING - (lastX - 50);
  const duration = (endOffset / SPEED) * 1000;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', `belt-run${compact ? ' compact' : ''}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `The decorating line running to cookie ${upTo}`);
  let html = `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="14" fill="#fdf3e7"/>`;
  html += `<rect x="10" y="${BELT_Y - 30}" width="${W - 20}" height="60" rx="30" fill="#cfd6d9" stroke="#9aa6ab" stroke-width="2.5"/>`;
  html += `<g class="belt-lines">${Array.from({ length: 26 }, (_, k) => `<line x1="${k * 28}" y1="${BELT_Y - 26}" x2="${k * 28 - 10}" y2="${BELT_Y + 26}" stroke="#b5bfc3" stroke-width="2"/>`).join('')}</g>`;
  html += `<g class="belt-cookies"></g>`;
  nozzles.forEach((x, i) => {
    html += `<g class="nozzle" data-i="${i}" transform="translate(${x} 18)"><path d="M-26 0h52l-10 30h-32z" fill="${['#f2a7b8', '#dfe6ea', '#f6d7a3'][i]}" stroke="#7a6255"/><text y="-2" text-anchor="middle" class="art-small dark" dy="4" transform="translate(0 -6)">${decorations[i]}</text><text y="48" text-anchor="middle" class="art-small">every ${every[i]}</text></g>`;
  });
  html += `<g class="drops"></g>`;
  html += `<text class="belt-status art-small dark" x="${W / 2}" y="${H - 18}" text-anchor="middle"></text>`;
  svg.innerHTML = html;
  container.replaceChildren(svg);

  const row = svg.querySelector('.belt-cookies');
  const lines = svg.querySelector('.belt-lines');
  const status = svg.querySelector('.belt-status');
  const drops = svg.querySelector('.drops');
  const nozzleEls = [...svg.querySelectorAll('.nozzle')];
  const cookies = [];
  const shownMax = upTo + 3;
  for (let k = 1; k <= shownMax; k++) {
    const g = document.createElementNS(NS, 'g');
    const all = every.every(e => k % e === 0);
    g.setAttribute('class', `belt-cookie${k === target ? ' target' : ''}`);
    g.dataset.n = String(k);
    g.innerHTML = `<circle r="${R}" fill="#f2dcc0" stroke="#c4a88f" stroke-width="1.5"/><text y="${R + 20}" text-anchor="middle" class="belt-num">${k}</text>`;
    cookies.push({ k, g, all, dropped: every.map(() => false), falling: every.map(() => null) });
    row.append(g);
  }

  let tally = 0, offset = 0, frame = 0, last = 0, finished = false;
  const place = c => {
    const x = startX + (c.k - 1) * SPACING - offset;
    c.g.setAttribute('transform', `translate(${x.toFixed(1)} ${BELT_Y})`);
    c.g.style.display = x < -40 || x > W + 60 ? 'none' : '';
    return x;
  };
  function drop(c, i) {
    c.dropped[i] = true;
    c.falling[i]?.remove();
    c.falling[i] = null;
    if (c.k % every[i] !== 0) return;
    const spread = (i - (every.length - 1) / 2) * 8;
    c.g.insertAdjacentHTML('beforeend', decoration(decorations[i], spread, i % 2 ? 5 : -4, 0, 1.4));
    if (c.dropped.every(Boolean) && c.all) {
      c.g.classList.add('both');
      c.g.querySelector('circle').setAttribute('stroke', '#b8323f');
      c.g.querySelector('circle').setAttribute('stroke-width', '3.5');
      tally += 1;
      if (count) status.textContent = `Cookies with every decoration so far: ${tally}`;
    }
  }
  function update() {
    lines.setAttribute('transform', `translate(${-(offset % 28)} 0)`);
    for (const c of cookies) {
      const x = place(c);
      nozzles.forEach((nx, i) => {
        if (c.dropped[i]) return;
        if (x <= nx) return drop(c, i);
        if (finished || c.k % every[i] !== 0 || x > nx + LEAD) return;
        // Falling from the nozzle: it lands just as the cookie arrives underneath.
        if (!c.falling[i]) {
          const spread = (i - (every.length - 1) / 2) * 8;
          const f = document.createElementNS(NS, 'g');
          f.setAttribute('class', 'falling');
          f.innerHTML = decoration(decorations[i], spread, 0, 0, 1.4);
          drops.append(f);
          c.falling[i] = f;
        }
        const p = (nx + LEAD - x) / LEAD;
        c.falling[i].setAttribute('transform', `translate(${nx} ${(NOZZLE_Y + p * (BELT_Y - NOZZLE_Y)).toFixed(1)})`);
      });
    }
    nozzleEls.forEach((n, i) => n.classList.toggle('squeeze', cookies.some(c => c.falling[i])));
  }
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    offset = endOffset;
    update();
    for (const c of cookies) c.falling.forEach((f, i) => { f?.remove(); c.falling[i] = null; });
    nozzleEls.forEach(n => n.classList.remove('squeeze'));
    svg.classList.add('done');
    const t = cookies.find(c => c.k === target);
    if (t && !count) {
      t.g.classList.add('stopped');
      t.g.insertAdjacentHTML('beforeend', `<circle r="${R + 7}" fill="none" stroke="#2f6b55" stroke-width="3" stroke-dasharray="5 4"/>`);
    }
    if (count) status.textContent = `${upTo} cookies done: ${tally} got every decoration.`;
    onDone({ tally });
  }
  function stepTo(now) {
    if (finished) return;
    offset = Math.min(endOffset, offset + ((now - last) / 1000) * SPEED);
    last = now;
    update();
    if (offset >= endOffset) finish();
    else frame = requestAnimationFrame(stepTo);
  }

  update();
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (still) finish();
  else { last = performance.now(); frame = requestAnimationFrame(stepTo); }
  return { duration, jump: finish, stop() { finished = true; cancelAnimationFrame(frame); drops.replaceChildren(); }, get done() { return finished; } };
}
