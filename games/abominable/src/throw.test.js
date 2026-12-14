// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { mountAbominable } from './ui.js';

const $ = selector => document.querySelector(selector);
const choices = () => [...document.querySelectorAll('#choices [data-choice]')];
let ui;
function start() {
  ui = mountAbominable(document.body, { random: () => 0.37 });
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

it('gives a full eight seconds, then the yeti’s snowball splats the player', () => {
  start();
  const word = ui.game.current.word;
  vi.advanceTimersByTime(7999);
  expect(ui.game.hearts).toBe(3);
  vi.advanceTimersByTime(40);
  expect(ui.game.hearts).toBe(2);
  expect($('#fight-feedback').textContent).toContain('Too slow');
  expect($('#fight-feedback').textContent).toContain(`${word.word} means`);
  expect(choices()[ui.game.current.answerIndex].classList.contains('correct')).toBe(true);
});

it('keeps counting down after a timeout until three splats end the round, then restarts fresh', () => {
  start();
  vi.advanceTimersByTime(3 * 8000 + 3 * 2500);
  expect(ui.game.status).toBe('lost');
  $('#try-again').click();
  $('#start-fight').click();
  expect(ui.game.hearts).toBe(3);
  expect($('#throw-clock').textContent).toBe('8s');
});

it('the timer waits while the right word is being shown, then restarts at eight seconds', () => {
  start();
  choices()[ui.game.current.answerIndex].click();
  vi.advanceTimersByTime(9000); // reveal pause, then a fresh 8 s turn has started partway
  expect(ui.game.hearts).toBe(3);
  expect(ui.game.turn).toBe(2);
});

it('pause freezes choices and the clock, and resume keeps the time left', () => {
  start();
  vi.advanceTimersByTime(3500);
  $('#pause-fight').click();
  expect($('#throw-clock').textContent).toBe('Paused');
  choices()[ui.game.current.answerIndex].click();
  vi.advanceTimersByTime(12000);
  expect(ui.game.hits).toBe(0);
  expect(ui.game.hearts).toBe(3);
  $('#pause-fight').click();
  vi.advanceTimersByTime(4400);
  expect(ui.game.hearts).toBe(3);
  vi.advanceTimersByTime(200);
  expect(ui.game.hearts).toBe(2);
});

it('stops ticking after it is closed', () => {
  start();
  ui.dispose();
  vi.advanceTimersByTime(20000);
  expect(ui.game.hearts).toBe(3);
});
