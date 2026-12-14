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
    expect(document.querySelectorAll('.math-flake svg')).toHaveLength(3);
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
    expect(flakes()).toHaveLength(4);
    assertSpawnLayout();
  });
  it('falling flakes never overlap one another', () => {
    for (let step = 0; step < 40; step++) {
      vi.advanceTimersByTime(200);
      const boxes = flakes().map(f => ({ id: f.dataset.flake, left: Number.parseFloat(f.style.left) - Number.parseFloat(f.style.width) / 2, top: Number.parseFloat(f.style.top), size: Number.parseFloat(f.style.width) }));
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const apart = a.left + a.size <= b.left || b.left + b.size <= a.left || a.top + a.size <= b.top || b.top + b.size <= a.top;
        if (!apart) throw new Error(`at ${(step + 1) * 200} ms, flakes ${a.id} and ${b.id} overlap: ${JSON.stringify([a, b])}`);
      }
    }
  });
  it('falling flakes never jump upward, even as the pile grows', () => {
    const last = new Map();
    for (let step = 0; step < 140; step++) {
      vi.advanceTimersByTime(100);
      for (const f of flakes()) {
        const top = Number.parseFloat(f.style.top), before = last.get(f.dataset.flake);
        if (before !== undefined && top < before - 0.5) throw new Error(`at ${(step + 1) * 100} ms, flake ${f.dataset.flake} jumped up ${(before - top).toFixed(1)}px (pile ${document.querySelectorAll('.settled-flake').length})`);
        last.set(f.dataset.flake, top);
      }
    }
    expect(document.querySelectorAll('.settled-flake').length).toBeGreaterThan(3); // the pile did grow
  });
  it('a landing flake settles near where it fell and slides there instead of jumping', () => {
    const lastSeen = new Map();
    const checked = new Set();
    let near = 0;
    for (let step = 0; step < 140; step++) {
      for (const f of flakes()) lastSeen.set(f.dataset.flake, { x: Number.parseFloat(f.style.left), top: Number.parseFloat(f.style.top), size: Number.parseFloat(f.style.width) });
      vi.advanceTimersByTime(100);
      for (const s of document.querySelectorAll('.settled-flake')) {
        if (checked.has(s.dataset.settled) || !lastSeen.has(s.dataset.source)) continue;
        checked.add(s.dataset.settled);
        const fell = lastSeen.get(s.dataset.source);
        const width = 320; // the stage width used when the page has no layout
        const finalX = Number.parseFloat(s.style.left) / 100 * width;
        if (Math.abs(finalX - fell.x) <= 2 * fell.size) near++; // lands near where it fell (it may tumble a little)
        const fromX = Number.parseFloat(s.style.getPropertyValue('--from-x'));
        expect(Math.abs(finalX + fromX - fell.x)).toBeLessThanOrEqual(1); // and always starts its slide from there
      }
    }
    expect(checked.size).toBeGreaterThan(3);
    expect(near / checked.size).toBeGreaterThanOrEqual(0.75);
  });
  it('never piles snow above the top of the window, across many random games', () => {
    for (const start of [11, 37, 77]) {
      dispose();
      let seed = start;
      dispose = mountSnowdrift($('#game'), { now: () => Date.now(), random: () => (seed = (seed * 16807) % 2147483647) / 2147483647, onExit });
      for (let t = 0; t < 600 && !$('#drift-result'); t++) vi.advanceTimersByTime(1000);
      expect($('#drift-result').textContent).toContain('covered');
      const size = Number.parseFloat(document.querySelector('.settled-flake').style.width);
      const highest = Math.max(...[...document.querySelectorAll('.settled-flake')].map(f => Number.parseFloat(f.style.bottom) + size));
      if (highest > 480) throw new Error(`game ${start}: snow piled ${(highest - 480).toFixed(0)}px above the top of the window`);
    }
  }, 60000); // plays whole games, so it needs longer than the usual 5 seconds
  it('shows how high the snow has reached, as a percentage', () => {
    expect($('#drift-count').textContent).toBe('0%');
    vi.advanceTimersByTime(21500);
    expect(Number.parseInt($('#drift-count').textContent, 10)).toBeGreaterThan(0);
  });
  it('is covered only when the snow reaches where new flakes appear, not at a fixed number of flakes', () => {
    let most = 0;
    for (let t = 0; t < 600 && !$('#drift-result'); t++) { vi.advanceTimersByTime(1000); most = Math.max(most, document.querySelectorAll('.settled-flake').length); }
    expect($('#drift-result').textContent).toContain('covered');
    expect(most).toBeGreaterThan(18);
    const height = 480, size = Number.parseFloat(document.querySelector('.settled-flake').style.width);
    const top = Math.max(...[...document.querySelectorAll('.settled-flake')].map(f => Number.parseFloat(f.style.bottom) + 0.9 * size));
    expect(top).toBeGreaterThanOrEqual(height - 4 - size - 2); // the pile reached the spawn zone
    const highest = Math.max(...[...document.querySelectorAll('.settled-flake')].map(f => Number.parseFloat(f.style.bottom) + size));
    expect(highest).toBeLessThanOrEqual(height); // and never piled up past the top of the window
  }, 20000); // plays until the window is covered, so it needs longer than the usual 5 seconds
  it('single matches melt nothing; the fifth clean match melts the whole bottom layer, and the snow above settles straight down', () => {
    vi.advanceTimersByTime(21500);
    const snap = () => new Map([...document.querySelectorAll('.settled-flake')].map(f => [f.dataset.settled, { x: Number.parseFloat(f.style.left), bottom: Number.parseFloat(f.style.bottom), size: Number.parseFloat(f.style.width) }]));
    expect($('#melt-count').textContent).toBe('0 / 5');
    for (let i = 1; i <= 4; i++) {
      const count = document.querySelectorAll('.settled-flake').length;
      pair().forEach(f => f.click());
      expect(document.querySelectorAll('.settled-flake').length).toBe(count); // nothing melted
      expect($('#melt-count').textContent).toBe(`${i} / 5`);
    }
    const [a, b] = pair();
    const before = snap();
    a.click(); b.click();
    vi.advanceTimersByTime(50);
    const after = snap();
    expect($('#melt-count').textContent).toBe('0 / 5');
    const size = [...before.values()][0].size, groundBottom = 0.4 * size - size / 2;
    const ground = [...before].filter(([, p]) => Math.abs(p.bottom - groundBottom) < 1).map(([id]) => id);
    expect(ground.length).toBeGreaterThan(0);
    for (const id of ground) expect(after.has(id)).toBe(false); // the bottom layer melted
    for (const [id, p] of after) if (before.has(id)) {
      expect(p.bottom).toBeLessThanOrEqual(before.get(id).bottom + 0.5); // everything else moves down (or stays)
      expect(Math.abs(p.x - before.get(id).x) / 100 * 320).toBeLessThanOrEqual(0.8 * size); // with at most a small tumble
    }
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
  it('piles flakes by gravity: each rests on the ground or steadily on flakes below, as a jumble', () => {
    vi.advanceTimersByTime(21500); // two waves of missed flakes land
    const width = 320; // the stage width used when the page has no layout
    const pile = [...document.querySelectorAll('.settled-flake')].map(f => {
      const size = Number.parseFloat(f.style.width);
      return { id: f.dataset.settled, x: Number.parseFloat(f.style.left) / 100 * width, y: Number.parseFloat(f.style.bottom) + size / 2, size };
    });
    expect(pile.length).toBeGreaterThanOrEqual(10);
    const D = pile[0].size * 0.8; // flakes touch when their centers are this far apart
    for (const a of pile) {
      for (const b of pile) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(D - 1); // no flake sinks into another
      const onGround = Math.abs(a.y - D / 2) < 1;
      const supports = pile.filter(b => b !== a && b.y < a.y - 1 && Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - D) < 1.5);
      const atWall = a.x - D / 2 < 1.5 || width - a.x - D / 2 < 1.5;
      const steady = onGround || supports.some(b => Math.abs(a.x - b.x) <= 0.2 * D)
        || (supports.some(b => b.x < a.x) && supports.some(b => b.x > a.x))
        || (atWall && supports.length > 0)
        || supports.some(b => pile.some(c => c !== a && c !== b && Math.sign(c.x - a.x) !== Math.sign(b.x - a.x) && Math.abs(Math.hypot(a.x - c.x, a.y - c.y) - D) < 2)); // wedged against a neighbor
      if (!steady) throw new Error(`pile flake ${a.id} at x=${a.x.toFixed(1)}, height ${a.y.toFixed(1)} is not resting on anything steady (D=${D.toFixed(1)}; nearby: ${pile.filter(b => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < D * 1.3).map(b => `${b.x.toFixed(1)},${b.y.toFixed(1)}`).join(' ')})`);
    }
    expect(new Set(pile.map(p => Math.round(p.x / 10))).size).toBeGreaterThanOrEqual(5); // a jumble, not one column
  });
  it('shows missed flakes in a bottom-up pile with their original labels and designs at live-flake scale', () => {
    const original = new Map(flakes().map(f => [f.dataset.flake, {
      label: f.querySelector('.flake-label').textContent,
      style: f.querySelector('svg').dataset.style,
      size: f.style.width,
    }]));
    vi.advanceTimersByTime(12000);
    const pile = [...document.querySelectorAll('.settled-flake')];
    expect(pile.length).toBeGreaterThanOrEqual(2);
    expect(pile.length % 2).toBe(0);
    expect(new Set(pile.map(f => f.style.bottom)).size).toBeGreaterThan(1);
    expect(new Set(pile.map(f => f.style.left)).size).toBeGreaterThan(2);
    expect(pile.every(f => Number.parseFloat(f.style.width) <= 76)).toBe(true);
    for (const f of pile.filter(p => original.has(p.dataset.source))) {
      expect(f.querySelector('.flake-label').textContent).toBe(original.get(f.dataset.source).label);
      expect(f.querySelector('svg').dataset.style).toBe(original.get(f.dataset.source).style);
      expect(f.style.width).toBe(original.get(f.dataset.source).size);
      expect(f.style.height).toBe(original.get(f.dataset.source).size);
    }
  });
  it('endless starts with three flakes, reports its range, and continues past twelve pairs', () => {
    dispose();
    dispose = mountSnowdrift($('#game'), { endless: true, now: () => Date.now(), random: () => 0.37 });
    expect(flakes()).toHaveLength(3);
    expect($('#level-info').textContent).toContain('0–5');
    expect($('#match-count').textContent).toContain('0');
    for (let i = 0; i < 10; i++) pair().forEach(f => f.click());
    expect($('#level-info').textContent).toContain('0–15');
    expect(flakes().length).toBeLessThanOrEqual(8); // Continuous spawning waits for its next randomized interval.
    for (let i = 0; i < 2; i++) pair().forEach(f => f.click());
    expect($('#drift-result')).toBeNull();
    expect(flakes().length).toBeLessThanOrEqual(8); // The pair was cleared; new flakes arrive individually.
    pair().forEach(f => f.click());
    expect($('#match-count').textContent).toBe('13');
    expect($('#drift-result')).toBeNull();
    expect(flakes().length).toBeLessThanOrEqual(8); // Matching continues without a batch reset.
  });
  it('five clean matches melt a layer and announce it', () => {
    vi.advanceTimersByTime(52000); // let several waves of flakes land: enough snow for five layers
    expect(document.querySelectorAll('.settled-flake').length).toBeGreaterThanOrEqual(30);
    for (let i = 0; i < 5; i++) pair().forEach(f => f.click());
    expect($('#streak-count').textContent).toContain('5');
    expect($('#snowdrift-feedback').textContent).toContain('Five clean matches! The bottom layer of snow melted.');
  });
  it('gives each falling flake an independently drifting path', () => {
    const before = flakes().map(f => f.style.left);
    vi.advanceTimersByTime(1800);
    const after = flakes().map(f => f.style.left);
    expect(after.slice(0, before.length).every((position, i) => position !== before[i])).toBe(true);
    expect(new Set(after).size).toBeGreaterThan(1);
    expect(new Set(flakes().map(f => f.style.top)).size).toBeGreaterThan(3);
  });
  it('shows three tappable flakes, instructions, drift and pair goal', () => {
    expect(flakes()).toHaveLength(3);
    expect($('#drift-count').textContent).toContain('0%');
    expect($('#match-count').textContent).toContain('0 / 12');
    expect($('#snowdrift-rules').textContent).toContain('equal');
    expect(document.activeElement).toBe($('#snow-window'));
    expect(flakes().every(f => f.tagName === 'BUTTON')).toBe(true);
  });
  it('selects and clears a tapped match with feedback', () => {
    const [first, second] = pair();
    const before = flakes().length;
    first.click();
    expect(first.getAttribute('aria-pressed')).toBe('true');
    second.click();
    expect(flakes()).toHaveLength(before - 2);
    expect($('#match-count').textContent).toContain('1 / 12');
    expect($('#snowdrift-feedback').textContent).toContain('Match');
  });
  it('supports keyboard slots and rejects unequal pairs', () => {
    const [first, other] = differentPair();
    for (const f of [first, other]) $('#snow-window').dispatchEvent(new KeyboardEvent('keydown', { key: String(Number(f.dataset.slot) + 1), bubbles: true }));
    expect($('#drift-count').textContent).toContain('0%'); // no snow penalty for a wrong pair
    expect(document.querySelectorAll('.settled-flake')).toHaveLength(0); // and no copy of a flake drops into the pile
    expect($('#snowdrift-feedback').textContent).toContain('not equal');
  });
  it('pauses and resumes without missed flakes, keeping focus on a usable control', () => {
    $('#pause-drift').click();
    expect($('#pause-drift').textContent).toContain('Resume');
    expect(flakes().every(f => f.disabled)).toBe(true);
    vi.advanceTimersByTime(30000);
    expect($('#drift-count').textContent).toContain('0%');
    $('#pause-drift').click();
    expect(flakes().every(f => !f.disabled)).toBe(true);
    vi.advanceTimersByTime(1000);
    expect($('#drift-count').textContent).toContain('0%');
  });
  it('automatically pauses when the tab is hidden', () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(30000);
    expect($('#pause-drift').textContent).toContain('Resume');
    expect($('#drift-count').textContent).toContain('0%');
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
    for (let t = 0; t < 600 && !$('#drift-result'); t++) vi.advanceTimersByTime(1000);
    expect($('#drift-result').textContent).toContain('covered');
    expect($('#drift-review').textContent).toContain('Missed pair');
    $('#restart-drift').click();
    expect($('#drift-count').textContent).toContain('0%');
    expect($('#match-count').textContent).toContain('0 / 12');
    expect(flakes()).toHaveLength(3);
  }, 20000); // plays until the window is covered, so it needs longer than the usual 5 seconds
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
