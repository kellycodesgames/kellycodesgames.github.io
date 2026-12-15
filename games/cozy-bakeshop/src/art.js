// Pictures for Cozy Bakeshop tickets. Each picture shows the situation, never the answer;
// after the ticket is answered (`revealed`), some pictures show what happened.
import { lcm } from './numbers.js';

const W = 640;
let COMPACT = false; // phone layout: fewer, bigger pieces and larger labels
const svg = (h, body, label) => `<svg viewBox="0 0 ${W} ${h}" class="${COMPACT ? 'compact' : ''}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = dollars => `${dollars < 0 ? '−' : ''}$${Math.abs(dollars).toFixed(2)}`;

// ---------- cookies ----------
const COOKIE_ART = {
  gingerbread: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s * 0.95})"><g stroke="#b8733c" stroke-width="4.6" stroke-linecap="round"><path d="M-7.6 -1.2L7.6 -1.2"/><path d="M-3 3L-4.6 8"/><path d="M3 3L4.6 8"/></g><ellipse cy="1" rx="5" ry="5.6" fill="#b8733c"/><circle cy="-6.4" r="4.8" fill="#b8733c"/><circle cx="-1.7" cy="-7.1" r=".75" fill="#3b2a24"/><circle cx="1.7" cy="-7.1" r=".75" fill="#3b2a24"/><circle cx="-3" cy="-5.5" r=".9" fill="#f2a0a8"/><circle cx="3" cy="-5.5" r=".9" fill="#f2a0a8"/><path d="M-1.6 -5.1q1.6 1.4 3.2 0" stroke="#fff" stroke-width=".7" fill="none" stroke-linecap="round"/><circle cy="0" r=".75" fill="#fff"/><circle cy="2.8" r=".75" fill="#fff"/></g>`,
  snowflake: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="8" fill="#e8f3f8" stroke="#8fb9cc"/><path d="M0-5.6V5.6M-4.8-2.8L4.8 2.8M-4.8 2.8L4.8-2.8" stroke="#6fa6bf" stroke-width="1.3" stroke-linecap="round"/></g>`,
  peppermint: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="8" fill="#fff" stroke="#d9a5ab"/><path d="M0 0L0-8A8 8 0 0 1 6.9-4zM0 0L6.9 4A8 8 0 0 1 0 8zM0 0L-6.9 4A8 8 0 0 1-6.9-4z" fill="#c8323f"/></g>`,
  linzer: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-9l2.6 5.5 6 .9-4.3 4.2 1 6L0 4.8-5.3 7.6l1-6-4.3-4.2 6-.9z" fill="#e7c48d" stroke="#b98b4e"/><path d="M0-3.2l1.1 2.3 2.4.3-1.8 1.7.4 2.5L0 2.4-2.1 3.6l.4-2.5-1.8-1.7 2.4-.3z" fill="#b8323f"/></g>`,
  candycane: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M2 9V-3a4 4 0 0 0-8 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M2 9V-3a4 4 0 0 0-8 0" fill="none" stroke="#c8323f" stroke-width="4" stroke-dasharray="2.4 2.4" stroke-linecap="butt"/></g>`,
  shortbread: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-7.5" y="-7.5" width="15" height="15" rx="2.5" fill="#f2d79c" stroke="#c9a15a"/><circle cx="-2.5" cy="-2" r="1.6" fill="#b8323f"/><circle cx="2.8" cy="1.6" r="1.6" fill="#b8323f"/><circle cx="-1.5" cy="3.6" r="1.2" fill="#b8323f"/></g>`,
};
const cookie = (id, x, y, s = 1) => (COOKIE_ART[id] ?? COOKIE_ART.snowflake)(x, y, s);

function cookieGrid(id, count, x, y, w, h, maxSize = 1.1) {
  const cols = Math.max(1, Math.ceil(Math.sqrt((count * w) / h)));
  const rows = Math.ceil(count / cols);
  const cell = Math.min(w / cols, h / rows);
  const s = Math.min(maxSize, cell / 20);
  let out = '';
  for (let i = 0; i < count; i++) out += cookie(id, x + cell * (i % cols) + cell / 2, y + cell * Math.floor(i / cols) + cell / 2, s);
  return out;
}

// ---------- Morning Orders: the order board and the Canceled pile ----------
// Before the answer the slips sit where the situation starts; after it they move one at a time
// (board → pile for cancellations, pile → board for undos and new orders) while the counter steps.
const SLIP_H = 160, PILE_SCALE = 0.5, STEP_MS = 600;

function slipBody(v, w) {
  let s = `<rect width="${w}" height="${SLIP_H}" rx="5" fill="#fff" stroke="#d8c3ad"/><circle cx="${w / 2}" cy="8" r="4.5" fill="${v.stamp === 'new' ? '#2f6b55' : '#b8323f'}"/>`;
  if (v.price != null) {
    s += `<text x="${w / 2}" y="36" text-anchor="middle" class="art-small">1 tin</text>${cookie(v.cookie, w / 2, 60, 1.3)}<g transform="translate(${w / 2 - 28} 84)"><path d="M0 0h46l10 11-10 11H0z" fill="#fff6d8" stroke="#b98b4e"/><text x="23" y="16" text-anchor="middle" class="art-price">${money(v.price)}</text></g>`;
  } else if (v.boxesPerSlip) {
    s += `<text x="${w / 2}" y="32" text-anchor="middle" class="art-small">${v.boxesPerSlip}${COMPACT ? '' : ' boxes'}</text>`;
    for (let b = 0; b < v.boxesPerSlip; b++) {
      const bx = 8 + (b % 2) * (w / 2 - 4), by = 42 + Math.floor(b / 2) * 44;
      s += `<rect x="${bx}" y="${by}" width="${w / 2 - 12}" height="36" rx="4" fill="#fdf3e7" stroke="#c4a88f"/>${cookie(v.cookie, bx + (w / 2 - 12) / 2, by + 14, .8)}<text x="${bx + (w / 2 - 12) / 2}" y="${by + 32}" text-anchor="middle" class="art-tiny">${v.perBox}</text>`;
    }
  } else {
    s += `<text x="${w / 2}" y="32" text-anchor="middle" class="art-small">${COMPACT ? `× ${v.perSlip}` : `${v.perSlip} cookies`}</text>`;
    s += cookieGrid(v.cookie, Math.min(v.perSlip, 24), 6, 40, w - 12, 100, 1.05);
  }
  return s;
}

function stampFor(v, w) {
  const y = v.price != null || v.boxesPerSlip ? 128 : 88;
  if (v.stamp === 'new') return `<g class="stamp"><g transform="rotate(-12 ${w / 2} ${SLIP_H - 22})"><rect x="${w / 2 - 26}" y="${SLIP_H - 32}" width="52" height="22" rx="4" fill="#ffffffcc" stroke="#2f6b55" stroke-width="2.5"/><text x="${w / 2}" y="${SLIP_H - 16}" text-anchor="middle" class="stamp-text new">NEW</text></g></g>`;
  const word = v.price != null ? 'REFUND' : 'CANCELED';
  return `<g class="stamp"><g transform="rotate(-14 ${w / 2} ${y + 12})"><rect x="4" y="${y}" width="${w - 8}" height="24" rx="4" fill="#ffffffcc" stroke="#b8323f" stroke-width="3"/><text x="${w / 2}" y="${y + 17}" text-anchor="middle" class="stamp-text">${word}</text></g></g>`;
}

function slips(v, revealed, ticket) {
  const n = v.slips, shown = Math.min(n, COMPACT ? 4 : 8);
  const boardW = 470, gap = 8;
  const w = Math.min(96, (boardW - gap * (shown + 1)) / shown);
  const undo = v.stamp === 'undo', adding = v.stamp === 'new';
  const startInPile = undo || adding;
  const pileLabel = adding ? 'NEW ORDERS' : v.price != null ? 'REFUNDED' : 'CANCELED';
  let s = `<rect x="6" y="6" width="${W - 12}" height="318" rx="14" fill="#f1e2cf"/><text x="22" y="28" class="art-label">ORDER BOARD</text>`;
  s += `<rect x="14" y="226" width="${boardW + 4}" height="92" rx="10" fill="${adding ? '#e3efe8' : '#f6dcdc'}" stroke="${adding ? '#2f6b55' : '#b8323f'}" stroke-dasharray="6 5" stroke-width="2"/><text x="${boardW + 8}" y="${COMPACT ? 312 : 310}" text-anchor="end" class="pile-label ${adding ? 'new' : ''}">${pileLabel}</text>`;
  const board = i => [16 + gap + i * (w + gap), 38];
  const pile = i => [24 + i * (w * PILE_SCALE + 8), 233];
  const at = ([x, y], scale = 1) => `translate(${x.toFixed(1)}px, ${y}px)${scale !== 1 ? ` scale(${scale})` : ''}`;
  for (let i = 0; i < shown; i++) {
    const onBoard = at(board(i)), inPile = at(pile(i), PILE_SCALE);
    const from = startInPile ? inPile : onBoard, to = startInPile ? onBoard : inPile;
    const place = revealed ? (startInPile ? 'board' : 'pile') : (startInPile ? 'pile' : 'board');
    const style = revealed ? `--from: ${from}; --to: ${to}; --delay: ${i * STEP_MS}ms; transform: ${to};` : `transform: ${from};`;
    if (startInPile) s += `<rect x="${board(i)[0]}" y="${board(i)[1]}" width="${w}" height="${SLIP_H}" rx="5" fill="none" stroke="#c4a88f" stroke-dasharray="5 4"/>`;
    const stamp = adding || !undo ? stampFor(v, w) : `<g class="${revealed ? 'stamp falls' : 'stamp'}" style="--delay: ${i * STEP_MS}ms">${stampFor(v, w).replace(/^<g class="stamp">|<\/g>$/g, '')}</g>`;
    s += `<g class="slip${revealed ? ' moving' : ''}" data-place="${place}" style="${style}">${slipBody(v, w)}${stamp}</g>`;
  }
  if (n > shown) s += `<text x="${boardW + 10}" y="216" text-anchor="end" class="art-small">+ ${n - shown} more slips</text>`;

  // counter: "?" before the answer; after it, steps once per slip
  const answer = ticket.steps.at(-1).answer;
  const fmt = value => (v.price != null ? `${value > 0 ? '+' : value < 0 ? '−' : ''}${money(Math.abs(value))}` : `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value)}`);
  const per = answer / n;
  const steps = Array.from({ length: shown }, (_, i) => ({ at: i * STEP_MS + 550, text: fmt(per * (i + 1)), cls: per < 0 ? 'neg' : 'pos' }));
  if (n > shown) steps.push({ at: shown * STEP_MS + 550, text: fmt(answer), cls: answer < 0 ? 'neg' : 'pos' });
  steps.at(-1).text = fmt(answer);
  const label = COMPACT ? '<text y="-18" text-anchor="middle" class="art-small">CHANGE</text>' : `<text y="-24" text-anchor="middle" class="art-small">${v.price != null ? 'MONEY' : 'BAKE COUNT'}</text><text y="-10" text-anchor="middle" class="art-small">CHANGE</text>`;
  const value = revealed ? `<text y="22" text-anchor="middle" class="counter-value" data-steps='${JSON.stringify(steps)}'>${v.price != null ? '$0.00' : '0'}</text>` : '<text y="26" text-anchor="middle" class="counter-value">?</text>';
  s += `<g transform="translate(${W - 78} 160)"><circle r="62" fill="#fff" stroke="#d8c3ad" stroke-width="4"/>${label}${value}</g>`;
  return svg(330, s, `Order board with ${n} order slips`);
}

// ---------- Register scenes ----------
function counter(v) {
  let s = `<rect x="6" y="6" width="${W - 12}" height="208" rx="14" fill="#fdf3e7"/><rect x="6" y="170" width="${W - 12}" height="44" rx="0" fill="#e6cfb3"/><rect x="6" y="166" width="${W - 12}" height="8" fill="#d2b391"/>`;
  // bakery box with cookies
  s += `<g transform="translate(40 40)"><rect width="200" height="128" rx="8" fill="#fff" stroke="#d8c3ad" stroke-width="2"/><rect y="0" width="200" height="24" rx="8" fill="#b8323f"/><text x="100" y="17" text-anchor="middle" class="art-onred">${v.dozen === 1 ? '1 DOZEN' : `${v.dozen} DOZEN`}</text>${cookieGrid(v.cookie, 12, 10, 30, 180, 92, 1.4)}</g>`;
  // price tag
  s += `<g transform="translate(256 54)"><path d="M0 0h110l22 30-22 30H0z" fill="#fff6d8" stroke="#b98b4e" stroke-width="2"/><circle cx="112" cy="30" r="5" fill="#b98b4e"/><text x="12" y="40" class="art-price big">${money(v.price)}</text></g>`;
  // coupon
  if (v.percent != null) s += `<g transform="translate(424 34) rotate(5)"><rect width="176" height="78" rx="8" fill="#fdecee" stroke="#b8323f" stroke-dasharray="7 5" stroke-width="2.5"/><text x="88" y="38" text-anchor="middle" class="coupon-big">${v.percent}% OFF</text><text x="88" y="62" text-anchor="middle" class="coupon-small">SNOW DAY COUPON ✂</text></g>`;
  if (v.taxRate != null) s += `<g transform="translate(452 126)"><rect width="148" height="36" rx="6" fill="#fff" stroke="#9aa6ab"/><text x="74" y="23" text-anchor="middle" class="art-small dark">Sales tax ${v.taxRate}%</text></g>`;
  return svg(220, s, 'Cookies on the counter with a price tag');
}

function receipt(v) {
  let s = `<rect x="6" y="6" width="${W - 12}" height="208" rx="14" fill="#fdf3e7"/>`;
  s += `<g transform="translate(44 30)">${cookieGrid(v.cookie, 12, 0, 0, 170, 150, 1.6)}</g>`;
  s += `<g transform="translate(300 18)"><path d="M0 0h250v178l-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-10 8z" fill="#fff" stroke="#d8c3ad"/>
    <text x="16" y="28" class="mono small">COZY BAKESHOP</text><text x="16" y="58" class="mono">${v.dozen} doz cookies</text><text x="234" y="58" text-anchor="end" class="mono">${money(v.price)}</text>
    <text x="16" y="84" class="mono">Sales tax ${v.taxRate}%</text><text x="234" y="84" text-anchor="end" class="mono">?</text>
    <line x1="16" y1="100" x2="234" y2="100" stroke="#c9b29e" stroke-dasharray="4 4"/><text x="16" y="124" class="mono bold">TOTAL</text><text x="234" y="124" text-anchor="end" class="mono bold">?</text></g>`;
  return svg(220, s, 'A receipt with sales tax');
}

function tipjar(v) {
  let s = `<rect x="6" y="6" width="${W - 12}" height="208" rx="14" fill="#fdf3e7"/>`;
  s += `<g transform="translate(60 18)"><path d="M0 0h220v178l-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8z" fill="#fff" stroke="#d8c3ad"/>
    <text x="16" y="30" class="mono small">${esc(v.customer.toUpperCase())}</text><text x="16" y="62" class="mono">cocoa + cookies</text>
    <line x1="16" y1="82" x2="204" y2="82" stroke="#c9b29e" stroke-dasharray="4 4"/><text x="16" y="108" class="mono bold">BILL</text><text x="204" y="108" text-anchor="end" class="mono bold">${money(v.price)}</text>
    <text x="16" y="138" class="mono">TIP ${v.percent}%</text><text x="204" y="138" text-anchor="end" class="mono">?</text></g>`;
  s += `<g transform="translate(380 40)"><path d="M18 0h84v14c18 8 20 28 20 56v74c0 16-10 24-28 24H26C8 168-2 160-2 144V70c0-28 2-48 20-56z" fill="#eaf5fa" stroke="#8fb9cc" stroke-width="2.5"/><rect x="14" y="-12" width="92" height="16" rx="4" fill="#c4a88f"/><text x="60" y="70" text-anchor="middle" class="jar-label">TIPS</text>`;
  for (const [cx, cy] of [[30, 150], [54, 156], [80, 148], [42, 134], [68, 132], [92, 138]]) s += `<circle cx="${cx}" cy="${cy}" r="11" fill="#e8c35a" stroke="#b9962e" stroke-width="1.5"/>`;
  s += `<g transform="translate(108 92) rotate(8)"><rect width="84" height="36" rx="6" fill="#fff" stroke="#b9962e"/><text x="42" y="24" text-anchor="middle" class="art-small dark">${v.percent}% tip</text></g></g>`;
  return svg(220, s, 'A bill and a tip jar');
}

function menu(v) {
  let s = `<rect x="6" y="6" width="${W - 12}" height="208" rx="14" fill="#2f3a36"/><rect x="16" y="16" width="${W - 32}" height="188" rx="8" fill="#334540" stroke="#8a6a4d" stroke-width="7"/>`;
  s += `<text x="${W / 2}" y="54" text-anchor="middle" class="chalk title">${esc(v.item)}</text>`;
  s += /cocoa|mocha/i.test(v.item)
    ? `<g transform="translate(70 84)"><path d="M0 0h70v64c0 16-12 24-24 24H24C12 88 0 80 0 64z" fill="#f5efe3"/><path d="M70 16c20 0 20 34 0 34" fill="none" stroke="#f5efe3" stroke-width="7"/><ellipse cx="35" cy="4" rx="33" ry="7" fill="#7a4a2a"/><circle cx="24" cy="2" r="6" fill="#fff"/><circle cx="40" cy="0" r="6" fill="#fff"/></g>`
    : `<g transform="translate(64 86)"><ellipse cx="45" cy="70" rx="45" ry="14" fill="#c8323f"/><rect y="20" width="90" height="50" fill="#c8323f"/><ellipse cx="45" cy="20" rx="45" ry="14" fill="#e25563"/><path d="M8 40h74M8 54h74" stroke="#f5efe3" stroke-width="3" stroke-dasharray="6 5"/>${cookie('linzer', 30, 18, 1.2)}${cookie('gingerbread', 56, 18, 1.2)}</g>`;
  s += `<text x="${W / 2 - 10}" y="120" text-anchor="middle" class="chalk old">${money(v.price)}</text><line x1="${W / 2 - 64}" y1="112" x2="${W / 2 + 44}" y2="112" stroke="#f0b7b7" stroke-width="3"/>`;
  s += `<text x="${W / 2 - 10}" y="176" text-anchor="middle" class="chalk new">${money(v.newPrice)}</text>`;
  s += `<text x="${W - 110}" y="140" text-anchor="middle" class="chalk arrow">${v.direction === 'up' ? '⬆' : '⬇'} ?%</text>`;
  return svg(220, s, 'A menu board with an old and a new price');
}

// ---------- Packing ----------
function boxes(v, revealed) {
  const items = v.items, n = items.length;
  const trayW = (W - 24 - (n - 1) * 12) / n;
  let s = `<rect x="6" y="6" width="${W - 12}" height="${revealed ? 288 : 248}" rx="14" fill="#fdf3e7"/>`;
  items.forEach((item, i) => {
    const x = 12 + i * (trayW + 12);
    s += `<rect x="${x}" y="14" width="${trayW}" height="128" rx="10" fill="#e9d2b8" stroke="#c4a88f"/><text x="${x + 10}" y="32" class="art-small dark">${item.count} ${esc(item.name)}</text>${cookieGrid(item.cookie, item.count, x + 8, 38, trayW - 16, 98, 1)}`;
  });
  if (!revealed) {
    for (let b = 0; b < 3; b++) s += giftBox(90 + b * 130, 160, 100, 70, false);
    s += `<text x="${90 + 3 * 130 + 30}" y="205" class="box-q">⋯</text>`;
    s += `<text x="${W / 2}" y="246" text-anchor="middle" class="art-small">How many matching boxes?</text>`;
    return svg(256, s, 'Trays of cookies and empty gift boxes');
  }
  const shown = Math.min(v.boxes, COMPACT ? 6 : 10), bw = Math.min(100, (W - 40) / shown - 8);
  for (let b = 0; b < shown; b++) {
    const x = 20 + b * (bw + 8);
    s += giftBox(x, 156, bw, 84, true, items.map(it => ({ cookie: it.cookie, n: it.perBox })));
  }
  s += `<text x="${W / 2}" y="270" text-anchor="middle" class="art-small dark">${v.boxes} boxes, each with ${items.map(it => `${it.perBox}`).join(' + ')} cookies${v.boxes > shown ? ` (showing ${shown})` : ''}</text>`;
  return svg(296, s, `${v.boxes} gift boxes`);
}

function giftBox(x, y, w, h, filled, contents = []) {
  let s = `<g class="box ${filled ? 'filled' : ''}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#fff" stroke="#2f6b55" stroke-width="2.5"/>`;
  if (filled) {
    const all = contents.flatMap(c => Array.from({ length: c.n }, () => c.cookie));
    const cols = Math.ceil(Math.sqrt(all.length * (w / h))), cell = Math.min(w / cols, h / Math.ceil(all.length / cols));
    all.forEach((id, i) => { s += cookie(id, x + cell * (i % cols) + cell / 2, y + cell * Math.floor(i / cols) + cell / 2, Math.min(.9, cell / 20)); });
  } else {
    s += `<path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#b8323f" stroke-width="4" opacity=".55"/><path d="M${x + w / 2 - 12} ${y - 8}q12 8 12 8q0 0 12-8" stroke="#b8323f" stroke-width="4" fill="none"/><text x="${x + w / 2}" y="${y + h / 2 + 7}" text-anchor="middle" class="box-q">?</text>`;
  }
  return `${s}</g>`;
}

const DECOR_COLORS = { 'silver stars': '#c9d3d8', 'candy holly leaves': '#3c8a5c', 'mini candy canes': '#c8323f', 'red hots': '#d0342c', 'sugar snowflakes': '#bfe3f2', gumdrops: '#e9a23b' };
const star = (cx, cy, outer, inner) => Array.from({ length: 10 }, (_, k) => {
  const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? inner : outer;
  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

function decorDots(name, count, x, y, w, h, size = 5) {
  const cols = Math.max(1, Math.ceil(Math.sqrt((count * w) / h))), cell = Math.min(w / cols, h / Math.ceil(count / cols));
  let s = '';
  for (let i = 0; i < count; i++) {
    const cx = x + cell * (i % cols) + cell / 2, cy = y + cell * Math.floor(i / cols) + cell / 2, r = Math.min(size, cell / 2.6);
    s += name === 'silver stars' || name === 'sugar snowflakes'
      ? `<polygon points="${star(cx, cy, r * 1.4, r * .6)}" fill="${DECOR_COLORS[name]}" stroke="#7d8d94" stroke-width=".8"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${DECOR_COLORS[name] ?? '#e9a23b'}" stroke="#00000033"/>`;
  }
  return s;
}

function trays(v, revealed) {
  let s = `<rect x="6" y="6" width="${W - 12}" height="${revealed ? 268 : 228}" rx="14" fill="#fdf3e7"/>`;
  v.items.forEach((item, i) => {
    const x = 20 + i * 310;
    s += `<ellipse cx="${x + 140}" cy="84" rx="140" ry="64" fill="#fff" stroke="#c4a88f" stroke-width="2"/><text x="${x + 140}" y="34" text-anchor="middle" class="art-small dark">${item.count} ${esc(item.name)}</text>${decorDots(item.name, item.count, x + 50, 44, 180, 80)}`;
  });
  if (!revealed) {
    for (let t = 0; t < 3; t++) s += `<rect class="tray" x="${90 + t * 130}" y="166" width="100" height="50" rx="8" fill="#dfe6ea" stroke="#9aa6ab" stroke-width="2"/><text x="${140 + t * 130}" y="198" text-anchor="middle" class="box-q">?</text>`;
    s += `<text x="${90 + 3 * 130 + 30}" y="200" class="box-q">⋯</text>`;
    return svg(236, s, 'Bowls of decorations and empty trays');
  }
  const shown = Math.min(v.trays, COMPACT ? 6 : 10), tw = Math.min(100, (W - 40) / shown - 8);
  for (let t = 0; t < shown; t++) {
    const x = 20 + t * (tw + 8);
    s += `<g class="box filled"><rect x="${x}" y="160" width="${tw}" height="64" rx="8" fill="#dfe6ea" stroke="#9aa6ab" stroke-width="2"/>${decorDots(v.items[0].name, v.items[0].perBox, x + 4, 164, tw / 2 - 4, 56, 5)}${decorDots(v.items[1].name, v.items[1].perBox, x + tw / 2, 164, tw / 2 - 4, 56, 5)}</g>`;
  }
  s += `<text x="${W / 2}" y="252" text-anchor="middle" class="art-small dark">${v.trays} trays, each with ${v.items[0].perBox} ${esc(v.items[0].name)} and ${v.items[1].perBox} ${esc(v.items[1].name)}</text>`;
  return svg(276, s, `${v.trays} decorated trays`);
}

const SPRINKLE = ['#e05a7a', '#4ca3c7', '#f2c94c', '#2f6b55', '#9b59b6'];
export function decoration(name, x, y, i, scale = 1.3) {
  const kinds = {
    sprinkles: () => SPRINKLE.slice(0, 4).map((c, k) => `<rect x="${x - 7 + k * 4}" y="${y - 6 + (k % 2) * 7}" width="5" height="2" rx="1" fill="${c}" transform="rotate(${k * 47} ${x} ${y})"/>`).join(''),
    'silver stars': () => `<polygon points="${star(x, y, 8, 3.4)}" fill="#a9b8bf" stroke="#4e5f67" stroke-width="1.2"/>`,
    'red hots': () => [[-4, -3], [3, -4], [0, 3], [5, 3]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="2.2" fill="#d0342c"/>`).join(''),
    'white icing': () => `<path d="M${x - 9} ${y - 2}q3-5 6 0t6 0 6 0" stroke="#7fb0c6" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x - 9} ${y - 2}q3-5 6 0t6 0 6 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    'gold sugar': () => [[-5, 2], [-2, -4], [2, 0], [5, -3], [0, 5], [4, 5]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="1.9" fill="#c8900e"/>`).join(''),
  };
  return `<g class="decoration" style="--d:${i * 60}ms"><g transform="translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})">${(kinds[name] ?? kinds.sprinkles)()}</g></g>`;
}

function belt(v, revealed, ticket) {
  const every = v.every, l = lcm(...every);
  const firstCount = COMPACT ? 8 : 14;
  const first = Array.from({ length: firstCount }, (_, k) => k + 1);
  const answer = ticket.steps[0].answer;
  const target = v.total ? l : answer;
  const needJump = revealed && target > firstCount;
  const second = needJump ? Array.from({ length: COMPACT ? 4 : 6 }, (_, k) => target - (COMPACT ? 2 : 4) + k) : [];
  let s = `<rect x="6" y="6" width="${W - 12}" height="236" rx="14" fill="#fdf3e7"/>`;
  // nozzles
  every.forEach((n, i) => {
    const cx = every.length === 1 ? W / 2 : 90 + i * ((W - 180) / (every.length - 1));
    s += `<g transform="translate(${cx} 22)"><path d="M-26 0h52l-10 30h-32z" fill="${['#f2a7b8', '#dfe6ea', '#f6d7a3'][i]}" stroke="#7a6255"/><text y="-2" text-anchor="middle" class="art-small dark" dy="-4">${esc(v.decorations[i])}</text><text y="48" text-anchor="middle" class="art-small">every ${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}</text></g>`;
  });
  // belt
  s += `<rect x="14" y="96" width="${W - 28}" height="58" rx="29" fill="#cfd6d9" stroke="#9aa6ab" stroke-width="2.5"/>`;
  for (let k = 0; k < 22; k++) s += `<line x1="${34 + k * 28}" y1="100" x2="${24 + k * 28}" y2="150" stroke="#b5bfc3" stroke-width="2"/>`;
  const numbers = needJump ? [...first.slice(0, COMPACT ? 3 : 7), null, ...second] : first;
  const step = (W - 60) / numbers.length;
  let order = 0;
  numbers.forEach((num, i) => {
    const x = 34 + i * step + step / 2 - 4, y = 125;
    if (num == null) { s += `<text x="${x}" y="${y + 6}" text-anchor="middle" class="belt-gap">⋯</text>`; return; }
    const hits = every.map(n => num % n === 0);
    const all = hits.every(Boolean);
    s += `<g class="belt-cookie${revealed && all ? ' both' : ''}"><circle cx="${x}" cy="${y}" r="${Math.min(17, step / 2 - 2)}" fill="#f2dcc0" stroke="${revealed && all ? '#b8323f' : '#c4a88f'}" stroke-width="${revealed && all ? 3.5 : 1.5}"/>`;
    if (revealed) hits.forEach((hit, k) => { if (hit) s += decoration(v.decorations[k], x + (k - (every.length - 1) / 2) * 8, y + (k % 2 ? 5 : -4), order++, Math.min(1.6, step / 28)); });
    s += `<text x="${x}" y="${y + 36}" text-anchor="middle" class="belt-num${revealed && all ? ' hit' : ''}">${num}</text></g>`;
  });
  if (!needJump && !revealed) s += `<text x="${W - 22}" y="196" text-anchor="end" class="art-small">the belt keeps going →</text>`;
  if (COMPACT && revealed) return svg(214, s, 'A decorating line with numbered cookies');
  const caption = revealed
    ? `${every.length === 2 ? 'Both' : 'All'} decorations land together on cookie ${l}, then every ${l} cookies after that.`
    : v.total ? `The line decorates ${v.total} cookies today.` : 'Which cookie gets them all first?';
  s += `<text x="${W / 2}" y="226" text-anchor="middle" class="art-small dark">${caption}</text>`;
  return svg(248, s, 'A decorating line with numbered cookies');
}

function restock(v, revealed) {
  const [a, b] = v.every, l = lcm(a, b);
  let s = `<rect x="6" y="6" width="${W - 12}" height="${revealed ? 246 : 206}" rx="14" fill="#fdf3e7"/>`;
  [[a, v.supplies[0], '#b8323f'], [b, v.supplies[1], '#2f6b55']].forEach(([n, name, color], i) => {
    const x = 30 + i * 310;
    s += `<text x="${x}" y="34" class="art-small dark">${esc(name)}: packs of ${n}</text>`;
    const packs = revealed ? l / n : 1;
    for (let p = 0; p < Math.min(packs, 8); p++) {
      const px = x + p * 34;
      s += `<g class="${revealed ? 'box filled' : ''}"><rect x="${px}" y="48" width="28" height="${revealed ? 140 : 100}" rx="5" fill="#fff" stroke="${color}" stroke-width="2"/><text x="${px + 14}" y="${revealed ? 124 : 104}" text-anchor="middle" class="pack-n" fill="${color}">${n}</text></g>`;
    }
    if (!revealed) s += `<text x="${x + 50}" y="104" class="box-q">× ?</text>`;
    else s += `<text x="${x}" y="214" class="art-small dark">${l / n} packs = ${l}</text>`;
  });
  s += `<text x="${W / 2}" y="${revealed ? 238 : 190}" text-anchor="middle" class="art-small">${revealed ? `${l} of each: the LCM of ${a} and ${b}` : 'Buy whole packs only. Same number of each.'}</text>`;
  return svg(revealed ? 252 : 212, s, 'Packs of supplies');
}

const DRAW = { slips, counter, receipt, tipjar, menu, boxes, trays, belt, restock };

/** What happens when the game tries the student's number: packed boxes plus any leftovers, or packs bought. */
export function drawAttempt(ticket, attempt, { compact = false } = {}) {
  COMPACT = compact;
  if (attempt.kind === 'restock') return restockAttempt(ticket, attempt);
  const decor = ticket.visual.type === 'trays';
  const items = attempt.items, n = attempt.n;
  const trayW = (W - 24 - (items.length - 1) * 12) / items.length;
  let s = `<rect x="6" y="6" width="${W - 12}" height="288" rx="14" fill="#fdf3e7"/>`;
  items.forEach((item, i) => {
    const x = 12 + i * (trayW + 12);
    s += `<rect x="${x}" y="14" width="${trayW}" height="96" rx="10" fill="#e9d2b8" stroke="#c4a88f"/><text x="${x + 10}" y="32" class="art-small dark">${item.left ? `${item.left} left over` : 'none left over'}</text>`;
    if (item.left) {
      s += `<g class="leftover">${decor ? decorDots(item.name, item.left, x + 10, 40, trayW - 20, 64) : cookieGrid(item.cookie, item.left, x + 10, 40, trayW - 20, 64, 1)}</g>`;
      s += `<rect x="${x + 2}" y="16" width="${trayW - 4}" height="92" rx="9" fill="none" stroke="#b8323f" stroke-width="3" stroke-dasharray="7 5"/>`;
    }
  });
  const shown = Math.min(n, compact ? 6 : 10), bw = Math.min(100, (W - 40) / shown - 8);
  for (let b = 0; b < shown; b++) {
    const x = 20 + b * (bw + 8);
    if (decor) s += `<g class="box filled"><rect x="${x}" y="130" width="${bw}" height="100" rx="8" fill="#dfe6ea" stroke="#9aa6ab" stroke-width="2"/>${items.map((it, k) => decorDots(it.name, it.per, x + 4 + k * (bw / items.length), 136, bw / items.length - 6, 88, 5)).join('')}</g>`;
    else s += giftBox(x, 130, bw, 100, true, items.map(it => ({ cookie: it.cookie, n: it.per })));
  }
  s += `<text x="${W / 2}" y="262" text-anchor="middle" class="art-small dark">${n} ${decor ? 'trays' : 'boxes'}, each with ${items.map(i => i.per).join(' + ')}${n > shown ? ` (showing ${shown})` : ''}</text>`;
  return svg(300, s, `${n} ${decor ? 'trays' : 'boxes'} packed`);
}

function restockAttempt(ticket, attempt) {
  let s = `<rect x="6" y="6" width="${W - 12}" height="246" rx="14" fill="#fdf3e7"/>`;
  attempt.packs.forEach((p, i) => {
    const x = 30 + i * 310, color = ['#b8323f', '#2f6b55'][i];
    const full = Math.floor(p.packs), part = attempt.n - full * p.size;
    s += `<text x="${x}" y="34" class="art-small dark">${esc(p.name)}: ${attempt.n} in packs of ${p.size}</text>`;
    for (let k = 0; k < Math.min(full, 8); k++) s += `<g class="box filled"><rect x="${x + k * 34}" y="48" width="28" height="140" rx="5" fill="#fff" stroke="${color}" stroke-width="2"/><text x="${x + k * 34 + 14}" y="124" text-anchor="middle" class="pack-n" fill="${color}">${p.size}</text></g>`;
    if (part) s += `<g class="leftover"><rect x="${x + Math.min(full, 8) * 34}" y="48" width="28" height="140" rx="5" fill="#fdecee" stroke="#b8323f" stroke-width="2.5" stroke-dasharray="5 4"/><text x="${x + Math.min(full, 8) * 34 + 14}" y="124" text-anchor="middle" class="pack-n" fill="#b8323f">${part}?</text></g>`;
    s += `<text x="${x}" y="214" class="art-small dark">${part ? `${full} packs make ${full * p.size}, not ${attempt.n}` : `${full} packs = ${attempt.n}`}</text>`;
  });
  return svg(256, s, 'Packs of supplies');
}

/** The picture for a ticket, as an SVG string. */
export function drawTicket(ticket, { revealed = false, compact = false } = {}) {
  COMPACT = compact;
  return DRAW[ticket.visual.type](ticket.visual, revealed, ticket);
}

export const _test = { cookie, COOKIE_ART };
