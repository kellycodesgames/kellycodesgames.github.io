// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountSnowdrift } from './snowdrift-ui.js';
let dispose;
let onExit;
const $ = selector => document.querySelector(selector);
const flakes = () => [...document.querySelectorAll('.math-flake')];
const value = flake => {
  const label = flake.querySelector('.flake-label').textContent;
  return label.startsWith('√') ? Math.sqrt(Number(label.slice(1))) : label.endsWith('²') ? Number(label.slice(0, -1)) ** 2 : Number(label);
};
const pair = () => { const first = flakes()[0]; return [first, flakes().find(f => f !== first && value(f) === value(first))]; };
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false });
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  document.body.innerHTML = '<section id="game"></section>';
  onExit = vi.fn();
  dispose = mountSnowdrift($('#game'), { now: () => Date.now(), random: () => 0.37, onExit });
});
afterEach(() => { dispose(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Snowdrift interface', () => {
  it('draws SVG flakes and has no solid snowbank', () => {
    expect(document.querySelectorAll('.math-flake svg')).toHaveLength(6);
    expect($('.snow-bank')).toBeNull();
  });
  it('shows missed flakes in a bottom-up pile with their original labels and designs', () => {
    const original = new Map(flakes().map(f => [f.dataset.flake, {
      label: f.querySelector('.flake-label').textContent,
      style: f.querySelector('svg').dataset.style,
    }]));
    vi.advanceTimersByTime(14000);
    const pile = [...document.querySelectorAll('.settled-flake')];
    expect(pile).toHaveLength(6);
    expect(new Set(pile.map(f => f.style.bottom)).size).toBe(2);
    for (const f of pile) {
      expect(f.querySelector('.flake-label').textContent).toBe(original.get(f.dataset.source).label);
      expect(f.querySelector('svg').dataset.style).toBe(original.get(f.dataset.source).style);
    }
  });
  it('endless starts with four flakes, reports its range, and continues past twelve pairs', () => {
    dispose();
    dispose = mountSnowdrift($('#game'), { endless: true, now: () => Date.now(), random: () => 0.37 });
    expect(flakes()).toHaveLength(4);
    expect($('#level-info').textContent).toContain('0–5');
    expect($('#match-count').textContent).toContain('0');
    for (let i = 0; i < 12; i++) pair().forEach(f => f.click());
    expect($('#drift-result')).toBeNull();
    expect($('#level-info').textContent).toContain('0–15');
    expect(flakes()).toHaveLength(6);
  });
  it('five clean matches visibly clear bonus pile flakes and announce the result', () => {
    dispose();
    dispose = mountSnowdrift($('#game'), { endless: true, now: () => Date.now(), random: () => 0.37 });
    for (let i = 0; i < 12; i++) {
      const first = flakes()[0]; const other = flakes().find(f => value(f) !== value(first));
      first.click(); other.click();
    }
    for (let i = 0; i < 5; i++) pair().forEach(f => f.click());
    expect(document.querySelectorAll('.settled-flake')).toHaveLength(3);
    expect($('#streak-count').textContent).toContain('5');
    expect($('#snowdrift-feedback').textContent).toContain('4 extra');
  });
  it('shows six tappable flakes, instructions, drift and pair goal', () => {
    expect(flakes()).toHaveLength(6);
    expect($('#drift-count').textContent).toContain('0 / 18');
    expect($('#match-count').textContent).toContain('0 / 12');
    expect($('#snowdrift-rules').textContent).toContain('equal');
    expect(document.activeElement).toBe($('#snow-window'));
    expect(flakes().every(f => f.tagName === 'BUTTON')).toBe(true);
  });
  it('selects and clears a tapped match with feedback', () => {
    const [first, second] = pair();
    first.click();
    expect(first.getAttribute('aria-pressed')).toBe('true');
    second.click();
    expect(flakes()).toHaveLength(4);
    expect($('#match-count').textContent).toContain('1 / 12');
    expect($('#snowdrift-feedback').textContent).toContain('Match');
  });
  it('supports keyboard slots and rejects unequal pairs', () => {
    const first = flakes()[0];
    const other = flakes().find(f => value(f) !== value(first));
    for (const f of [first, other]) $('#snow-window').dispatchEvent(new KeyboardEvent('keydown', { key: String(Number(f.dataset.slot) + 1), bubbles: true }));
    expect($('#drift-count').textContent).toContain('1 / 18');
    expect($('#snowdrift-feedback').textContent).toContain('not equal');
  });
  it('pauses and resumes without missed flakes, keeping focus on a usable control', () => {
    $('#pause-drift').click();
    expect($('#pause-drift').textContent).toContain('Resume');
    expect(flakes().every(f => f.disabled)).toBe(true);
    vi.advanceTimersByTime(30000);
    expect($('#drift-count').textContent).toContain('0 / 18');
    $('#pause-drift').click();
    expect(flakes().every(f => !f.disabled)).toBe(true);
    vi.advanceTimersByTime(1000);
    expect($('#drift-count').textContent).toContain('0 / 18');
  });
  it('automatically pauses when the tab is hidden', () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(30000);
    expect($('#pause-drift').textContent).toContain('Resume');
    expect($('#drift-count').textContent).toContain('0 / 18');
  });
  it('low-motion mode keeps positions fixed while lifetime bars decrease', () => {
    $('#low-motion').click();
    const flake = flakes()[0];
    const before = flake.style.top;
    const timeBefore = flake.querySelector('.flake-life').style.width;
    vi.advanceTimersByTime(1000);
    expect(flake.style.top).toBe(before);
    expect(flake.querySelector('.flake-life').style.width).not.toBe(timeBefore);
  });
  it('ends on a full drift, shows missed connections, and restarts cleanly', () => {
    vi.advanceTimersByTime(45000);
    expect($('#drift-result').textContent).toContain('covered');
    expect($('#drift-review').textContent).toContain('Missed pair');
    $('#restart-drift').click();
    expect($('#drift-count').textContent).toContain('0 / 18');
    expect($('#match-count').textContent).toContain('0 / 12');
    expect(flakes()).toHaveLength(6);
  });
  it('ends on twelve matches with a review and no live targets', () => {
    for (let i = 0; i < 12; i++) pair().forEach(f => f.click());
    expect($('#drift-result').textContent).toContain('clear');
    expect(flakes()).toHaveLength(0);
    expect($('#drift-review').textContent).toContain('Matched');
    expect(document.activeElement).toBe($('#drift-result'));
  });
  it('cleans up timers and returns to setup', () => {
    $('#exit-drift').click();
    expect(onExit).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(0); // Flush the simulated document's queued focus work.
    expect(vi.getTimerCount()).toBe(0);
  });
});
