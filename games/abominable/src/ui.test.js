// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import page from '../index.html?raw';
import { mountAbominable } from './ui.js';

const $ = selector => document.querySelector(selector);
const choices = () => [...document.querySelectorAll('#choices [data-choice]')];
let ui;
function start(random = () => 0.37) {
  ui = mountAbominable(document.body, { random });
  $('#start-fight').click();
  return ui;
}
const right = () => choices()[ui.game.current.answerIndex];
const wrong = () => choices()[(ui.game.current.answerIndex + 1) % 4];
const reveal = () => vi.advanceTimersByTime(2500); // longer than any pause before the next clue

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: true })); // motion off keeps the checks simple
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML;
});
afterEach(() => {
  ui?.dispose();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Abominable interface: one yeti, one rule', () => {
  it('shows one yeti, the clue, and four word choices numbered 1–4 from left to right', () => {
    start();
    expect($('#intro').hidden).toBe(true);
    expect($('#fight').hidden).toBe(false);
    expect(document.querySelectorAll('.yeti-slot')).toHaveLength(1);
    expect($('#definition').textContent).toBe(ui.game.current.definition);
    expect(choices().map(b => b.dataset.key)).toEqual(['1', '2', '3', '4']);
    expect(choices().map(b => b.querySelector('.choice-word').textContent)).toEqual(ui.game.choices.map(w => w.word));
    expect($('#yeti-number').textContent).toBe('1');
    expect(document.querySelectorAll('#yeti-dots i.landed')).toHaveLength(0);
    expect(document.querySelectorAll('#hearts .heart.full')).toHaveLength(3);
    expect($('#throw-clock').textContent).toBe('8s');
  });

  it('does not show the old counters or the words on snowballs', () => {
    start();
    for (const id of ['#yeti-hit-count', '#vanquished-count', '#intercept-count', '#player-hit-count']) expect($(id)).toBeNull();
    expect(document.querySelector('[data-kind="snowball"]')).toBeNull();
  });

  it('a right word hits the yeti, shows its meaning, then deals the next clue', () => {
    start();
    const word = ui.game.current.word;
    right().click();
    expect(document.querySelectorAll('#yeti-dots i.landed')).toHaveLength(1);
    expect($('#fight-feedback').textContent).toContain('Hit!');
    expect($('#fight-feedback').textContent).toContain(`${word.word} means`);
    expect(right().classList.contains('correct')).toBe(true);
    expect(choices().every(b => b.disabled)).toBe(true);
    reveal();
    expect($('#definition').textContent).not.toBe(word.definition);
    expect(choices().every(b => !b.disabled)).toBe(true);
  });

  it('a wrong word costs a heart and lights up the right word with its meaning before moving on', () => {
    start();
    const word = ui.game.current.word;
    const picked = wrong();
    picked.click();
    expect(document.querySelectorAll('#hearts .heart.full')).toHaveLength(2);
    expect(picked.classList.contains('incorrect')).toBe(true);
    expect(right().classList.contains('correct')).toBe(true);
    expect($('#fight-feedback').textContent).toContain('Splat!');
    expect($('#fight-feedback').textContent).toContain(`${word.word} means`);
    expect($('#definition').textContent).toBe(word.definition); // still showing this clue
    reveal();
    expect($('#definition').textContent).not.toBe(word.definition);
  });

  it('the third hit sends the yeti off and the next one steps in', () => {
    start();
    for (let i = 0; i < 3; i++) { right().click(); reveal(); }
    expect($('#yeti-number').textContent).toBe('2');
    expect(document.querySelectorAll('#yeti-dots i.landed')).toHaveLength(0);
    expect(document.querySelectorAll('.yeti-slot')).toHaveLength(1);
  });

  it('wins after five yetis and can play again', () => {
    start();
    for (let i = 0; i < 15; i++) { right().click(); reveal(); }
    expect(ui.game.status).toBe('won');
    expect($('#victory-panel').hidden).toBe(false);
    $('#play-again').click();
    expect(ui.game.status).toBe('ready');
    expect($('#intro').hidden).toBe(false);
  });

  it('ends after three splats and can try again', () => {
    start();
    for (let i = 0; i < 3; i++) { wrong().click(); reveal(); }
    expect(ui.game.status).toBe('lost');
    expect($('#game-over-panel').hidden).toBe(false);
    expect($('#victory-panel').hidden).toBe(true);
    $('#try-again').click();
    expect($('#intro').hidden).toBe(false);
    expect($('#fight').hidden).toBe(true);
  });

  it('keys 1–4 choose the words from left to right', () => {
    start();
    const key = String(ui.game.current.answerIndex + 1);
    $('#fight-scene').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    expect(ui.game.yeti.hits).toBe(1);
  });

  it('word choices can be clicked the moment a clue appears', () => {
    start();
    right().click(); // no waiting for anything to fly in first
    expect(ui.game.hits).toBe(1);
  });

  it('the yeti holds a snowball in its throwing hand, throws it on a splat, and has a new one for the next clue', () => {
    start();
    const held = () => document.querySelector('.yeti-slot .pitch .held-ball');
    expect(held()).not.toBeNull();
    expect(held().classList.contains('thrown')).toBe(false);
    right().click(); // a right answer: the yeti keeps its snowball
    expect(held().classList.contains('thrown')).toBe(false);
    reveal();
    wrong().click(); // a splat: the snowball leaves the hand
    expect(held().classList.contains('thrown')).toBe(true);
    reveal();
    expect(held().classList.contains('thrown')).toBe(false);
  });

  it('each hit leaves a clump of snow on the yeti where it landed; the clumps stay until that yeti runs off', () => {
    start();
    const marks = () => [...document.querySelectorAll('.yeti-slot:not(.retreating) .snow-mark')].map(m => m.dataset.spot);
    expect(marks()).toEqual([]);
    right().click();
    expect(marks()).toEqual(ui.game.yeti.marks);
    expect(marks()).toHaveLength(1);
    reveal();
    expect(marks()).toHaveLength(1); // still there at the next clue
    wrong().click(); // a splat adds no snow to the yeti
    reveal();
    expect(marks()).toHaveLength(1);
    right().click(); reveal();
    expect(marks()).toHaveLength(2);
    right().click(); // third hit: it runs off
    reveal();
    expect(ui.game.yeti.number).toBe(2);
    expect(marks()).toEqual([]); // the new yeti arrives clean
  });

  it('the yeti flinches according to where it was hit', () => {
    start();
    right().click();
    const spot = ui.game.yeti.marks[0];
    const expected = { head: 'duck', belly: 'oof', 'left-shoulder': 'recoil-right', 'left-side': 'recoil-right', 'right-shoulder': 'recoil-left', 'right-side': 'recoil-left' }[spot];
    expect(document.querySelector('.yeti-slot').classList.contains(`reaction-${expected}`)).toBe(true);
  });
});
