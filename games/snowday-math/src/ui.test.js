// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountGame } from './ui.js';
let dispose;
const $ = selector => document.querySelector(selector);
const click = selector => $(selector).click();
const answer = value => {
  $('#answer').value = value;
  $('#answer-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};
function correctAnswer() {
  const prompt = $('#prompt').textContent;
  return String(prompt.startsWith('√') ? Math.sqrt(Number(prompt.slice(1))) : Number(prompt.slice(0, -1)) ** 2);
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
  document.body.innerHTML = '<div id="app"></div>';
  dispose = mountGame($('#app'), { now: () => Date.now(), random: () => 0.37 });
});
afterEach(() => { dispose(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('student interface', () => {
  it('keeps mode directions separate from the board and updates them on exit', () => {
    $('#mode').value = 'snowdrift';
    click('#start');
    expect($('.room-panel #snowdrift-rules')?.textContent).toContain('12 pairs');
    expect($('.drift-controls #exit-drift')).toBeTruthy();
    click('#exit-drift');
    expect($('#snowdrift-rules')).toBeNull();
    expect($('.room-panel').textContent).toContain('Practice');
  });
  it('offers endless play with an explained automatic range through thirty', () => {
    $('#mode').value = 'snowdrift-endless';
    expect($('#mode').value).toBe('snowdrift-endless');
    $('#mode').dispatchEvent(new Event('change'));
    expect($('#range').disabled).toBe(true);
    expect($('#range-help').textContent).toContain('900');
    click('#start');
    expect(document.querySelectorAll('.math-flake')).toHaveLength(3);
    click('#exit-drift');
    $('#mode').value = 'practice';
    $('#mode').dispatchEvent(new Event('change'));
    expect($('#range').disabled).toBe(false);
  });
  it('offers Snowdrift alongside practice and returns to setup', () => {
    const scheduled = vi.spyOn(globalThis, 'setInterval');
    const cleared = vi.spyOn(globalThis, 'clearInterval');
    $('#mode').value = 'snowdrift';
    expect($('#mode').value).toBe('snowdrift');
    click('#start');
    expect(document.querySelectorAll('.math-flake')).toHaveLength(3);
    click('#exit-drift');
    expect($('#start')).not.toBeNull();
    expect(cleared).toHaveBeenCalledWith(scheduled.mock.results[0].value);
  });
  it('defaults to untimed practice with visible setup and no timer', () => {
    expect($('#mode').value).toBe('practice');
    expect($('#range').value).toBe('12');
    expect($('#start').textContent).toContain('Start');
    expect($('#clock')).toBeNull();
  });
  it('explains invalid input then locks the first valid answer and focuses Next', () => {
    click('#start');
    answer('');
    expect($('#feedback').textContent).toContain('whole number');
    expect($('#answer').getAttribute('aria-invalid')).toBe('true');
    answer(correctAnswer());
    expect($('#feedback').textContent).toContain('Correct');
    expect($('#answer').disabled).toBe(true);
    expect(document.activeElement).toBe($('#next'));
    click('#next');
    expect($('#progress').textContent).toContain('2 of 10');
    expect(document.activeElement).toBe($('#answer'));
  });
  it('completes a round, shows mistakes, retries them untimed, and restarts cleanly', () => {
    click('#start');
    for (let i = 0; i < 10; i++) {
      answer(i === 0 ? '999' : correctAnswer());
      click('#next');
    }
    expect($('#results').textContent).toContain('90%');
    expect($('#results').textContent).toContain('999');
    expect(document.activeElement).toBe($('#summary-title'));
    click('#retry');
    expect($('#progress').textContent).toContain('1 of 1');
    expect($('#clock')).toBeNull();
    answer(correctAnswer()); click('#next');
    expect($('#results').textContent).toContain('100%');
    expect($('#retry')).toBeNull();
    click('#again');
    expect($('#mode').value).toBe('practice');
    click('#start');
    expect($('#progress').textContent).toContain('1 of 10');
  });
  it('ends a timed round with no answers and offers a new round', () => {
    $('#mode').value = 'timed';
    click('#start');
    expect($('#clock').textContent).toContain('60');
    vi.advanceTimersByTime(60000);
    expect($('#results').textContent).toContain('Time is up');
    expect($('#results').textContent).toContain('No answers yet');
    expect($('#results').textContent).toContain('10 unanswered');
    expect($('#retry')).toBeNull();
    expect($('#again')).not.toBeNull();
  });
  it('respects reduced motion by default and updates the snowfall control', () => {
    expect($('#snow').checked).toBe(false);
    click('#snow');
    expect($('.study-room').classList.contains('snowing')).toBe(true);
    click('#snow');
    expect($('.study-room').classList.contains('snowing')).toBe(false);
  });
  it('can return to setup without carrying over answers', () => {
    click('#start'); answer('999'); click('#leave');
    expect($('#start')).not.toBeNull();
    click('#start');
    expect($('#feedback').textContent).toBe('');
  });
});
