// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { mountAbominable } from './ui.js';

const $ = selector => document.querySelector(selector);
let ui;
function start(random) {
  ui = mountAbominable(document.body, { random: () => random });
  $('#start-fight').click();
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
});
afterEach(() => {
  ui?.dispose();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('gives a full eight seconds with stationary words, then charges one incoming hit', () => {
  start(.99);
  expect($('.incoming-snowball').textContent).toBe(ui.game.targets[2].word.word);
  expect($('#throw-clock').textContent).toBe('8s');
  vi.advanceTimersByTime(7999);
  expect(ui.game.playerHits).toBe(0);
  vi.advanceTimersByTime(40);
  expect(ui.game.playerHits).toBe(1);
  expect(ui.game.turn).toBe(2);
  vi.advanceTimersByTime(16100);
  expect(ui.game.status).toBe('lost');
  $('#try-again').click();
  $('#start-fight').click();
  expect(ui.game.playerHits).toBe(0);
});

it('lets nonmatching balls pass without damage and deals a fresh clue', () => {
  start(.25);
  vi.advanceTimersByTime(8100);
  expect(ui.game.turn).toBe(2);
  expect(ui.game.playerHits).toBe(0);
  expect(ui.game.hits).toBe(0);
});

it('pauses both selection and the clock, then resumes without resetting the deadline', () => {
  start(.99);
  vi.advanceTimersByTime(3500);
  $('#pause-fight').click();
  $('.incoming-snowball').click();
  vi.advanceTimersByTime(12000);
  expect(ui.game.turn).toBe(1);
  $('#pause-fight').click();
  vi.advanceTimersByTime(4600);
  expect(ui.game.playerHits).toBe(1);
});

it('does not reset time after a wrong yeti guess or tick after disposal', () => {
  start(.25);
  vi.advanceTimersByTime(6800);
  $('.incoming-snowball').click();
  vi.advanceTimersByTime(1300);
  expect(ui.game.turn).toBe(2);
  ui.dispose();
  vi.advanceTimersByTime(20000);
  expect(ui.game.turn).toBe(2);
});
