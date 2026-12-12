// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { pointOnOval } from './oval.js';

it('lines up both lanes at the same start, halfway point and finish', () => {
  for (const radius of [112, 180]) {
    expect(pointOnOval(0, radius)).toMatchObject({ x: 450, y: 311 + radius });
    expect(pointOnOval(.5, radius)).toMatchObject({ x: 450, y: 311 - radius });
    expect(pointOnOval(3, radius)).toEqual(pointOnOval(0, radius));
  }
});

it('loads the illustrated race on the main page and pauses both skaters', async () => {
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.useFakeTimers();
  try {
    await import('./main.js');
    const positions = () => ['you', 'cpu'].map(id => document.querySelector(`#track svg #${id}`).getAttribute('transform'));
    const initial = positions();
    document.querySelector('#start-race').click();
    vi.advanceTimersByTime(500);
    const moving = positions();
    moving.forEach((value, i) => expect(value).not.toBe(initial[i]));
    document.querySelector('#pause').click();
    vi.advanceTimersByTime(500);
    expect(positions()).toEqual(moving);
    document.querySelector('#restart').click();
    expect(positions()).toEqual(initial);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
