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
const matchingPair = () => {
  const first = flakes().find(f => flakes().some(other => other !== f && value(other) === value(f)));
  return first && [first, flakes().find(other => other !== first && value(other) === value(first))];
};
const pair = () => {
  let found = matchingPair();
  for (let elapsed = 0; !found && elapsed < 10000; elapsed += 100) {
    vi.advanceTimersByTime(100);
    found = matchingPair();
  }
  return found || [];
};
const differentPair = () => {
  let found = flakes().length > 1 && [flakes()[0], flakes().find(f => value(f) !== value(flakes()[0]))];
  for (let elapsed = 0; !found?.[1] && elapsed < 10000; elapsed += 100) {
    vi.advanceTimersByTime(100);
    found = flakes().length > 1 && [flakes()[0], flakes().find(f => value(f) !== value(flakes()[0]))];
  }
  return found || [];
};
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
    expect(document.querySelectorAll('.math-flake svg')).toHaveLength(4);
    expect($('.snow-bank')).toBeNull();
  });
  it('spawns every new target in the top quarter with safe spacing', () => {
    const stage = $('#snow-window');
    const assertSpawnLayout = () => {
      const height = stage.clientHeight || 480;
      const boxes = flakes().map(f => ({
        left: Number.parseFloat(f.style.left) - Number.parseFloat(f.style.width) / 2, top: Number.parseFloat(f.style.top),
        width: Number.parseFloat(f.style.width), height: Number.parseFloat(f.style.height),
      }));
      expect(boxes.every(box => box.top <= height * 0.25)).toBe(true);
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        expect(a.left + a.width + 3 <= b.left || b.left + b.width + 3 <= a.left || a.top + a.height + 3 <= b.top || b.top + b.height + 3 <= a.top).toBe(true);
      }
    };
    assertSpawnLayout();
    vi.advanceTimersByTime(350);
    expect(flakes()).toHaveLength(5);
    assertSpawnLayout();
  });
  it('reflows active spawn origins inside the top quarter when the window resizes', () => {
    const stage = $('#snow-window');
    Object.defineProperty(stage, 'clientWidth', { configurable: true, value: 360 });
    Object.defineProperty(stage, 'clientHeight', { configurable: true, value: 420 });
    window.dispatchEvent(new Event('resize'));
    const positions = flakes().map(f => ({
      left: Number.parseFloat(f.style.left) - Number.parseFloat(f.style.width) / 2,
      top: Number.parseFloat(f.style.top), width: Number.parseFloat(f.style.width), height: Number.parseFloat(f.style.height),
    }));
    expect(positions.every(p => p.top <= 105)).toBe(true);
    for (let i = 0; i < positions.length; i++) for (let j = i + 1; j < positions.length; j++) {
      const a = positions[i], b = positions[j];
      expect(a.left + a.width + 3 <= b.left || b.left + b.width + 3 <= a.left || a.top + a.height + 3 <= b.top || b.top + b.height + 3 <= a.top).toBe(true);
    }
  });
  it('arranges settled flakes as a randomized rising jumble, not vertical columns', () => {
    const [first, other] = differentPair();
    for (let i = 0; i < 12; i++) { first.click(); other.click(); }
    const pile = [...document.querySelectorAll('.settled-flake')];
    expect(pile).toHaveLength(12);
    const positions = pile.map(f => ({
      x: Number.parseFloat(f.style.left) * ( ($('#snow-window').clientWidth || 320) / 100),
      y: Number.parseFloat(f.style.bottom), size: Number.parseFloat(f.style.width),
    }));
    expect(new Set(positions.map(p => p.x)).size).toBeGreaterThanOrEqual(10);
    expect(Math.max(...positions.map(p => p.y)) - Math.min(...positions.map(p => p.y))).toBeGreaterThan(positions[0].size * 1.5);
    for (let i = 0; i < positions.length; i++) for (let j = i + 1; j < positions.length; j++) {
      const a = positions[i], b = positions[j];
      if (Math.abs(a.y - b.y) < a.size * 0.8) expect(Math.abs(a.x - b.x)).toBeGreaterThan(a.size * 0.25);
    }
  });
  it('shows missed flakes in a bottom-up pile with their original labels and designs at live-flake scale', () => {
    const original = new Map(flakes().map(f => [f.dataset.flake, {
      label: f.querySelector('.flake-label').textContent,
      style: f.querySelector('svg').dataset.style,
      size: f.style.width,
    }]));
    vi.advanceTimersByTime(10000);
    const pile = [...document.querySelectorAll('.settled-flake')];
    expect(pile).toHaveLength(4);
    expect(new Set(pile.map(f => f.style.bottom)).size).toBeGreaterThan(1);
    expect(new Set(pile.map(f => f.style.left)).size).toBeGreaterThan(2);
    expect(pile.every(f => Number.parseFloat(f.style.width) <= 76)).toBe(true);
    for (const f of pile) {
      expect(f.querySelector('.flake-label').textContent).toBe(original.get(f.dataset.source).label);
      expect(f.querySelector('svg').dataset.style).toBe(original.get(f.dataset.source).style);
      expect(f.style.width).toBe(original.get(f.dataset.source).size);
      expect(f.style.height).toBe(original.get(f.dataset.source).size);
    }
  });
  it('endless starts with four flakes, reports its range, and continues past twelve pairs', () => {
    dispose();
    dispose = mountSnowdrift($('#game'), { endless: true, now: () => Date.now(), random: () => 0.37 });
    expect(flakes()).toHaveLength(4);
    expect($('#level-info').textContent).toContain('0–5');
    expect($('#match-count').textContent).toContain('0');
    for (let i = 0; i < 10; i++) pair().forEach(f => f.click());
    expect($('#level-info').textContent).toContain('0–15');
    expect(flakes()).toHaveLength(0); // Continuous spawning waits for its next randomized interval.
    for (let i = 0; i < 2; i++) pair().forEach(f => f.click());
    expect($('#drift-result')).toBeNull();
    expect(flakes()).toHaveLength(0); // The pair was cleared; new flakes arrive individually.
    pair().forEach(f => f.click());
    expect($('#match-count').textContent).toBe('13');
    expect($('#drift-result')).toBeNull();
    expect(flakes()).toHaveLength(0); // Matching continues without a batch reset.
  });
  it('five clean matches visibly clear bonus pile flakes and announce the result', () => {
    dispose();
    dispose = mountSnowdrift($('#game'), { endless: true, now: () => Date.now(), random: () => 0.37 });
    for (let i = 0; i < 12; i++) {
      const [first, other] = differentPair();
      first.click(); other.click();
    }
    for (let i = 0; i < 5; i++) pair().forEach(f => f.click());
    expect(document.querySelectorAll('.settled-flake')).toHaveLength(3);
    expect($('#streak-count').textContent).toContain('5');
    expect($('#snowdrift-feedback').textContent).toContain('4 extra');
  });
  it('gives each falling flake an independently drifting path', () => {
    const before = flakes().map(f => f.style.left);
    vi.advanceTimersByTime(1800);
    const after = flakes().map(f => f.style.left);
    expect(after.slice(0, before.length).every((position, i) => position !== before[i])).toBe(true);
    expect(new Set(after).size).toBeGreaterThan(1);
    expect(new Set(flakes().map(f => f.style.top)).size).toBeGreaterThan(3);
  });
  it('shows four tappable flakes, instructions, drift and pair goal', () => {
    expect(flakes()).toHaveLength(4);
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
    expect(flakes()).toHaveLength(2);
    expect($('#match-count').textContent).toContain('1 / 12');
    expect($('#snowdrift-feedback').textContent).toContain('Match');
  });
  it('supports keyboard slots and rejects unequal pairs', () => {
    const [first, other] = differentPair();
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
    vi.advanceTimersByTime(60000);
    expect($('#drift-result').textContent).toContain('covered');
    expect($('#drift-review').textContent).toContain('Missed pair');
    $('#restart-drift').click();
    expect($('#drift-count').textContent).toContain('0 / 18');
    expect($('#match-count').textContent).toContain('0 / 12');
    expect(flakes()).toHaveLength(4);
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
