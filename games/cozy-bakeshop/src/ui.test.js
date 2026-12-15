// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { mountBakery } from './ui.js';
import { runBelt } from './belt.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let ui;

function mount(seed = 3) {
  ui = mountBakery(document.body, { random: seeded(seed) });
  return ui;
}
function type(text) {
  $('#answer').value = text;
  $('#answer-form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}
const step = () => ui.state.ticket.steps[ui.state.stepIndex];
const lhs = s => s.factors.map((f, i) => (i < s.negatives ? `(−${f})` : `${f}`)).join(' × ');
const rightText = s => (s.kind === 'equation' ? `${lhs(s)} = ${s.answer}` : String(s.answer));
function answerRight() { while (!ui.state.done) type(rightText(step())); }
function next() { $('#next').click(); }

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
});
afterEach(() => {
  ui?.dispose();
  vi.useRealTimers();
});

describe('Cozy Bakeshop screens', () => {
  it('starts a shift at Morning Orders: a picture, the ticket, and one box for the whole equation', () => {
    mount();
    $('#start-shift').click();
    expect($('#intro').hidden).toBe(true);
    expect($('#play').hidden).toBe(false);
    expect($('#ticket-art svg')).not.toBeNull();
    expect($('#ticket-prompt').textContent.length).toBeGreaterThan(20);
    expect($('#step-label').textContent).toMatch(/whole equation/i);
    expect($$('#keys button').map(b => b.dataset.insert)).toEqual(['−', '×', '(', ')', '=']);
    expect($('.stop.now').dataset.station).toBe('orders');
    expect($('#ticket-count').textContent).toBe('Ticket 1 of 6');
    expect($('#balance').textContent).toBe('$0.00');
  });

  it('the keys type symbols into the answer box', () => {
    mount();
    $('#start-shift').click();
    $('#answer').value = '3';
    $$('#keys button').find(b => b.dataset.insert === '×').click();
    expect($('#answer').value).toBe('3×');
  });

  it('a right equation shows the explanation and earns a tip', () => {
    mount();
    $('#start-shift').click();
    type(rightText(step()));
    expect($('#feedback').textContent).toContain(ui.state.ticket.explain);
    expect($('#feedback').textContent).toMatch(/Right/);
    expect($('#balance').textContent).toBe('$1.00');
    expect($('#next').hidden).toBe(false);
    expect($('#answer').disabled).toBe(true);
  });

  it('a wrong equation says what is off and shows one that works', () => {
    mount();
    $('#start-shift').click();
    const s = step();
    type(`${lhs(s)} = ${s.answer + 1}`);
    expect($('#feedback').textContent).toMatch(/setup is right/);
    expect($('#feedback').textContent).toContain(ui.state.ticket.equation);
  });

  it('an incomplete equation gets a hint, not a penalty', () => {
    mount();
    $('#start-shift').click();
    type(lhs(step()));
    expect($('#feedback').textContent).toMatch(/whole equation/);
    expect(ui.state.done).toBe(false);
  });

  it('shows the station number and a progress dot for each ticket', () => {
    mount();
    $('#start-shift').click();
    expect($('#station-number').textContent).toBe('Station 1 of 3');
    expect($$('#progress-dots .dot')).toHaveLength(6);
    expect($$('#progress-dots .dot.now')).toHaveLength(1);
    answerRight();
    expect($$('#progress-dots .dot.right')).toHaveLength(1);
    next();
    type(`${lhs(step())} = ${step().answer + 1}`);
    expect($$('#progress-dots .dot.wrong')).toHaveLength(1);
    expect($$('#progress-dots .dot')[2].classList.contains('now')).toBe(false);
    next();
    expect($$('#progress-dots .dot')[2].classList.contains('now')).toBe(true);
  });

  it('the Menu button asks first, then goes back to the start screen', () => {
    mount();
    $('#start-shift').click();
    $('#menu-button').click();
    expect($('#leave-confirm').hidden).toBe(false);
    $('#leave-no').click();
    expect($('#leave-confirm').hidden).toBe(true);
    expect($('#play').hidden).toBe(false);
    $('#menu-button').click();
    $('#leave-yes').click();
    expect($('#intro').hidden).toBe(false);
    expect($('#play').hidden).toBe(true);
    expect($('#intro').textContent).toMatch(/minutes/);
  });

  it('undoing cancellations: canceled slips start in the Canceled pile, move back to the board one at a time, and the counter climbs', () => {
    for (let seed = 1; seed < 200; seed++) {
      mount(seed);
      $('[data-practice="orders"]').click();
      while (ui.state.status === 'playing' && ui.state.ticket.kind !== 'undo') { answerRight(); next(); }
      if (ui.state.status !== 'playing') { ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML; continue; }
      const n = ui.state.ticket.visual.slips;
      expect($$('#ticket-art .slip').length).toBeGreaterThan(1);
      expect($$('#ticket-art .slip').every(s => s.dataset.place === 'pile')).toBe(true);
      answerRight();
      expect($$('#ticket-art .slip').every(s => s.dataset.place === 'board')).toBe(true);
      expect($('#ticket-art .counter-value').textContent).toBe('0');
      vi.advanceTimersByTime(n * 700 + 1500);
      expect($('#ticket-art .counter-value').textContent).toBe(`+${ui.state.ticket.steps[0].answer}`);
      return;
    }
    throw new Error('no undo ticket found');
  });

  it('canceled orders: slips start on the board and move to the Canceled pile; the counter drops', () => {
    mount();
    $('[data-practice="orders"]').click();
    while (ui.state.ticket.kind !== 'cancel') { answerRight(); next(); }
    expect($$('#ticket-art .slip').length).toBeGreaterThan(1);
    expect($$('#ticket-art .slip').every(s => s.dataset.place === 'board')).toBe(true);
    answerRight();
    expect($$('#ticket-art .slip').every(s => s.dataset.place === 'pile')).toBe(true);
    vi.advanceTimersByTime(ui.state.ticket.visual.slips * 700 + 1500);
    expect($('#ticket-art .counter-value').textContent).toBe(`−${Math.abs(ui.state.ticket.steps[0].answer)}`);
  });

  it('the bake counter shows "?" until the ticket is answered', () => {
    mount();
    $('#start-shift').click();
    expect($('#ticket-art').textContent).toContain('?');
    answerRight();
    vi.advanceTimersByTime(8000);
    expect($('#ticket-art .counter-value').textContent).not.toContain('?');
  });

  it('register: typed math shows its worked-out value with $ or %', () => {
    mount(12);
    $('[data-practice="register"]').click();
    const seen = new Set();
    for (let i = 0; i < 6; i++) {
      const { unit, answer } = step();
      seen.add(unit);
      expect($('#money-prefix').hidden).toBe(true);
      const input = $('#answer');
      input.value = `${answer} * 1`;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      expect($('#math-preview').textContent).toMatch(unit === 'money' ? /\$/ : /%/);
      answerRight(); next();
    }
    expect(seen.has('money')).toBe(true);
  });

  it('register: a percent answer typed as math previews with a % sign', () => {
    let checked = false;
    for (let seed = 1; seed < 80 && !checked; seed++) {
      mount(seed);
      $('[data-practice="register"]').click();
      while (ui.state.status === 'playing' && !checked) {
        const { unit, answer } = step();
        if (unit === 'percent') {
          $('#answer').value = `${answer} * 1`;
          $('#answer').dispatchEvent(new Event('input', { bubbles: true }));
          expect($('#math-preview').textContent).toBe(`= ${answer}%`);
          checked = true;
        } else { answerRight(); next(); }
      }
      ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
    }
    expect(checked).toBe(true);
  });

  it('decorating line: decorations land only after the answer', () => {
    for (let seed = 1; seed < 60; seed++) {
      mount(seed);
      $('[data-practice="packing"]').click();
      while (ui.state.status === 'playing' && ui.state.ticket.visual.type !== 'belt') { answerRight(); next(); }
      if (ui.state.status !== 'playing') { ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML; continue; }
      expect($$('#ticket-art .decoration')).toHaveLength(0);
      expect($$('#ticket-art .belt-cookie').length).toBeGreaterThan(10);
      answerRight();
      vi.advanceTimersByTime(60000); // let the belt run to the end
      expect($$('#ticket-art .decoration').length).toBeGreaterThan(0);
      expect($('#ticket-art .both')).not.toBeNull();
      return;
    }
    throw new Error('no belt ticket found');
  });

  it('gift boxes: the boxes fill after the answer', () => {
    for (let seed = 1; seed < 60; seed++) {
      mount(seed);
      $('[data-practice="packing"]').click();
      while (ui.state.status === 'playing' && ui.state.ticket.visual.type !== 'boxes') { answerRight(); next(); }
      if (ui.state.status !== 'playing') { ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML; continue; }
      expect($$('#ticket-art .box.filled')).toHaveLength(0);
      answerRight();
      expect($$('#ticket-art .box.filled').length).toBeGreaterThan(0);
      return;
    }
    throw new Error('no box ticket found');
  });

  it('a station break between stations, and a summary at the end', () => {
    mount();
    $('#start-shift').click();
    for (let i = 0; i < 6; i++) { answerRight(); next(); }
    expect($('#station-break').hidden).toBe(false);
    expect($('#station-break').textContent).toContain('Register');
    $('#continue').click();
    expect($('.stop.now').dataset.station).toBe('register');
    for (let i = 0; i < 12; i++) { answerRight(); next(); if (!$('#station-break').hidden) $('#continue').click(); }
    expect($('#summary').hidden).toBe(false);
    expect($('#summary').textContent).toContain('$22.50');
    $('#again').click();
    expect($('#intro').hidden).toBe(false);
  });

  it('Holiday Rush: a timer, lives and a streak; time running out costs a life', () => {
    mount();
    $('#start-rush').click();
    expect($('#rush-hud').hidden).toBe(false);
    expect($('#lives').textContent).toBe('❤❤❤');
    vi.advanceTimersByTime(46000);
    expect($('#feedback').textContent).toMatch(/Time’s up/);
    expect($('#lives').textContent).toBe('❤❤♡');
    next();
    answerRight();
    expect($('#streak').textContent).toBe('1');
  });

  it('hints without penalty for answers that are not numbers', () => {
    mount();
    $('[data-practice="packing"]').click();
    type('lots');
    expect($('#feedback').textContent).toMatch(/Type a number/);
    expect(ui.state.done).toBe(false);
  });

  it('Register: the math typed so far is worked out live', () => {
    mount();
    $('[data-practice="register"]').click();
    $('#answer').value = '24 × 0.5';
    $('#answer').dispatchEvent(new Event('input', { bubbles: true }));
    expect($('#math-preview').textContent).toBe('= $12.00');
    $('#answer').value = '24 ×';
    $('#answer').dispatchEvent(new Event('input', { bubbles: true }));
    expect($('#math-preview').textContent).toBe('');
  });

  it('Holiday Rush: Register tickets are multiple choice', () => {
    mount(9);
    $('#start-rush').click();
    for (let i = 0; i < 30 && ui.state.ticket.station !== 'register'; i++) { answerRight(); next(); }
    expect(ui.state.ticket.station).toBe('register');
    expect($('#answer-form').hidden).toBe(true);
    const buttons = $$('#choices button');
    expect(buttons).toHaveLength(4);
    const right = buttons.find(b => Math.round(Number(b.dataset.value) * 100) === Math.round(ui.state.ticket.steps[0].answer * 100));
    right.click();
    expect($('#feedback').textContent).toMatch(/Right/);
    expect(buttons.every(b => b.disabled)).toBe(true);
  });

  it('Holiday Rush: a wrong pick is marked "Your answer", the right one "Answer", and the mistake is explained', () => {
    mount(9);
    $('#start-rush').click();
    for (let i = 0; i < 30 && ui.state.ticket.station !== 'register'; i++) { answerRight(); next(); }
    const answer = ui.state.ticket.steps[0].answer;
    const wrong = ui.state.ticket.choices.find(c => Math.round(c.value * 100) !== Math.round(answer * 100));
    const buttons = $$('#choices button');
    const picked = buttons.find(b => Number(b.dataset.value) === wrong.value);
    const right = buttons.find(b => Math.round(Number(b.dataset.value) * 100) === Math.round(answer * 100));
    picked.click();
    expect(picked.classList.contains('picked')).toBe(true);
    expect(picked.classList.contains('wrong')).toBe(true);
    expect(picked.textContent).toMatch(/Your answer/);
    expect(right.classList.contains('right')).toBe(true);
    expect(right.textContent).toMatch(/✓ Answer/);
    expect($('#feedback').textContent).toContain(wrong.why);
  });

  it('Holiday Rush: the timer goes calm → warning → urgent, glows the ticket, and ticks in the last seconds', () => {
    const starts = [];
    class FakeAudio {
      constructor() { this.currentTime = 0; this.destination = {}; }
      createOscillator() { return { type: '', frequency: { value: 0 }, connect: g => g, start: () => starts.push(1), stop() {} }; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: d => d }; }
    }
    vi.stubGlobal('AudioContext', FakeAudio);
    mount(9);
    $('#start-rush').click();
    expect($('#rush-hud').dataset.stage).toBe('calm');
    vi.advanceTimersByTime(30000);
    expect($('#rush-hud').dataset.stage).toBe('warn');
    expect(starts).toHaveLength(0);
    vi.advanceTimersByTime(13000);
    expect($('#rush-hud').dataset.stage).toBe('urgent');
    expect($('article.ticket').classList.contains('urgent')).toBe(true);
    expect(starts.length).toBeGreaterThanOrEqual(3);
    vi.advanceTimersByTime(5000);
    expect($('article.ticket').classList.contains('urgent')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('Holiday Rush: each new ticket shows the clock getting shorter (−2s)', () => {
    mount(9);
    $('#start-rush').click();
    expect($('.time-drop')).toBeNull();
    answerRight(); next();
    expect($('.time-drop').textContent).toBe('−2s');
  });

  it('decorating line: decorations fall out of the nozzle onto the cookie passing under it', () => {
    const box = document.createElement('div');
    document.body.append(box);
    let sawFalling = false, sawSqueeze = false;
    const run = runBelt(box, { every: [2, 3], decorations: ['sprinkles', 'silver stars'], upTo: 6 });
    for (let t = 0; t < 4000 && !run.done; t += 16) {
      vi.advanceTimersByTime(16);
      if (box.querySelector('.falling')) sawFalling = true;
      if (box.querySelector('.nozzle.squeeze')) sawSqueeze = true;
    }
    expect(sawFalling).toBe(true);
    expect(sawSqueeze).toBe(true);
    expect(run.done).toBe(true);
    expect(box.querySelector('.falling')).toBeNull();
    expect(box.querySelector('.belt-cookie[data-n="6"]').classList.contains('both')).toBe(true);
  });

  it('a wrong answer plays a low, falling sound (unlike the bright tip chime); a retry a single soft note; mute silences both', () => {
    const tones = [];
    class FakeAudio {
      constructor() { this.currentTime = 0; this.destination = {}; }
      createOscillator() { const o = { type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: g => g, start: () => tones.push(o.frequency.value), stop() {} }; return o; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: d => d }; }
    }
    vi.stubGlobal('AudioContext', FakeAudio);
    localStorage.removeItem('cozy-bakeshop-sound');
    mount();
    $('[data-practice="orders"]').click();
    const s = step();
    type(`${s.factors[0] + 1} × ${s.factors.slice(1).join(' × ')} = 1`);
    expect(ui.state.done).toBe(true);
    expect(tones).toHaveLength(2);
    expect(tones.every(f => f < 500)).toBe(true);
    expect(tones[1]).toBeLessThan(tones[0]);
    next(); tones.length = 0;
    answerRight();
    expect(tones.length).toBeGreaterThan(0);
    expect(tones.every(f => f > 1000)).toBe(true);
    ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
    let retried = false;
    for (let seed = 1; seed < 80 && !retried; seed++) {
      mount(seed);
      $('[data-practice="packing"]').click();
      while (ui.state.status === 'playing' && ui.state.ticket.kind !== 'boxes') { answerRight(); next(); }
      if (ui.state.status === 'playing') {
        tones.length = 0;
        type(String(step().answer + 1));
        expect(ui.state.done).toBe(false);
        expect(tones).toHaveLength(1);
        expect(tones[0]).toBeLessThan(500);
        $('#sound-toggle').click();
        tones.length = 0;
        while (!ui.state.done) type(String(step().answer + 1));
        expect(tones).toHaveLength(0);
        retried = true;
      }
      ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
    }
    expect(retried).toBe(true);
    localStorage.removeItem('cozy-bakeshop-sound');
    vi.unstubAllGlobals();
  });

  it('a tip you earn drops a coin into your tip jar, with a sound you can turn off', () => {
    mount();
    $('#start-shift').click();
    expect($('.balance-label').textContent).toMatch(/Your tip jar/);
    answerRight();
    expect($('.coin')).not.toBeNull();
    expect($('#sound-toggle').getAttribute('aria-pressed')).toBe('true');
    $('#sound-toggle').click();
    expect($('#sound-toggle').getAttribute('aria-pressed')).toBe('false');
  });

  it('Packing: a wrong number of boxes is tried, the leftovers show, and the student tries again', () => {
    for (let seed = 1; seed < 80; seed++) {
      mount(seed);
      $('[data-practice="packing"]').click();
      while (ui.state.status === 'playing' && ui.state.ticket.kind !== 'boxes') { answerRight(); next(); }
      if (ui.state.status !== 'playing') { ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML; continue; }
      const counts = ui.state.ticket.visual.items.map(i => i.count);
      let n = ui.state.ticket.steps[0].answer + 1;
      while (counts.every(c => c % n === 0)) n++;
      type(String(n));
      expect($('#feedback').textContent).toMatch(/left over/);
      expect($('#feedback').textContent).toMatch(/2 tries left/);
      expect($$('#ticket-art .leftover').length).toBeGreaterThan(0);
      expect($('#answer').disabled).toBe(false);
      expect($('#next').hidden).toBe(true);
      type(String(ui.state.ticket.steps[0].answer));
      expect($('#feedback').textContent).toMatch(/Right/);
      return;
    }
    throw new Error('no boxes ticket');
  });

  it('Decorating line: the belt runs to the student’s cookie; Jump to end skips ahead', () => {
    for (let seed = 1; seed < 120; seed++) {
      mount(seed);
      $('[data-practice="packing"]').click();
      while (ui.state.status === 'playing' && ui.state.ticket.kind !== 'belt') { answerRight(); next(); }
      if (ui.state.status !== 'playing') { ui.dispose(); document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML; continue; }
      answerRight();
      expect($('#ticket-art .belt-run')).not.toBeNull();
      expect($('#feedback').textContent).toBe(''); // the result shows when the belt stops
      $('#jump-end').click();
      expect($('#ticket-art .belt-run.done')).not.toBeNull();
      expect($('#feedback').textContent).toMatch(/Right/);
      expect($('#ticket-art .belt-cookie.target.both')).not.toBeNull();
      return;
    }
    throw new Error('no belt ticket');
  });
});
