import { describe, expect, it } from 'vitest';
import { questionPool, makeRound, parseAnswer, createSession, submitAnswer, nextQuestion, expireSession, summary, retryQuestions } from './game.js';

const questions = [
  { id: 'square-3', kind: 'square', base: 3, value: 3, answer: 9, prompt: '3²', explanation: '3 × 3 = 9.' },
  { id: 'root-4', kind: 'root', base: 4, value: 16, answer: 4, prompt: '√16', explanation: '4 × 4 = 16, so √16 = 4.' },
];
const session = (options = {}) => createSession(questions, { now: 1000, ...options });

describe('question generation', () => {
  it.each([12, 20])('covers every square and principal root from 0 to %i', max => {
    const pool = questionPool(max);
    expect(pool).toHaveLength(2 * (max + 1));
    for (let base = 0; base <= max; base++) {
      expect(pool.find(q => q.id === `square-${base}`)).toMatchObject({ value: base, answer: base * base });
      expect(pool.find(q => q.id === `root-${base}`)).toMatchObject({ value: base * base, answer: base });
    }
  });
  it('makes a shuffled ten-question mixed round without repeats', () => {
    const round = makeRound(12, () => 0.37);
    expect(round).toHaveLength(10);
    expect(new Set(round.map(q => q.id)).size).toBe(10);
    expect(new Set(round.map(q => q.kind)).size).toBe(2);
    expect(round.every(q => q.base >= 0 && q.base <= 12)).toBe(true);
  });
  it('rejects unsupported ranges', () => expect(() => questionPool(500)).toThrow());
});

describe('whole-number input', () => {
  it.each([['0', 0], [' 144 ', 144], ['004', 4], ['400', 400]])('accepts %j', (input, value) => {
    expect(parseAnswer(input)).toBe(value);
  });
  it.each(['', ' ', '3.0', '-4', '+4', '1/2', '2e2', 'NaN', 'Infinity', '4 cats', '9\n9', '9007199254740992'])('rejects %j', input => {
    expect(parseAnswer(input)).toBeNull();
  });
});

describe('round lifecycle', () => {
  it('starts unanswered, untimed, and has no invented accuracy or time', () => {
    const s = session();
    expect(s.status).toBe('question');
    expect(s.deadline).toBeNull();
    expect(summary(s)).toMatchObject({ answered: 0, correct: 0, accuracy: null, meanMs: null, unanswered: 2 });
  });
  it('rejects invalid input without advancing or recording an answer', () => {
    const s = session();
    expect(submitAnswer(s, '', 2000)).toMatchObject({ accepted: false, reason: 'invalid' });
    expect(s.records).toHaveLength(0);
    expect(s.status).toBe('question');
  });
  it('records correctness and response time, but not duplicate submissions', () => {
    const s = session();
    expect(submitAnswer(s, '9', 2500)).toMatchObject({ accepted: true, correct: true });
    expect(submitAnswer(s, '8', 2600).accepted).toBe(false);
    expect(s.records).toHaveLength(1);
    expect(s.records[0]).toMatchObject({ elapsedMs: 1500, answer: 9, correct: true });
    expect(s.status).toBe('feedback');
  });
  it('does not skip unanswered questions', () => {
    const s = session();
    expect(nextQuestion(s, 2000)).toBe(false);
    expect(s.index).toBe(0);
  });
  it('excludes feedback time and completes only after final feedback', () => {
    const s = session();
    submitAnswer(s, '9', 3000);
    expect(nextQuestion(s, 13000)).toBe(true);
    submitAnswer(s, '5', 17000);
    expect(s.status).toBe('feedback');
    nextQuestion(s, 20000);
    expect(s.status).toBe('done');
    expect(summary(s)).toMatchObject({ answered: 2, correct: 1, accuracy: 50, meanMs: 3000, unanswered: 0 });
  });
  it('retries only missed submissions as a fresh untimed session', () => {
    const s = session({ durationMs: 60000 });
    submitAnswer(s, '8', 2000);
    nextQuestion(s, 3000);
    submitAnswer(s, '4', 4000);
    nextQuestion(s, 5000);
    const retry = createSession(retryQuestions(s), { now: 10000 });
    expect(retry.questions).toEqual([questions[0]]);
    expect(retry.records).toEqual([]);
    expect(retry.deadline).toBeNull();
    expect(s.records).toHaveLength(2);
  });
  it('restarting does not share answer records', () => {
    const s = session();
    submitAnswer(s, '0', 2000);
    expect(session().records).toEqual([]);
  });
  it('rejects an empty session', () => expect(() => createSession([])).toThrow());
});

describe('clock boundaries (explicit controlled timestamps)', () => {
  it('expires at exactly the deadline, even if no timer callback ran', () => {
    const s = session({ durationMs: 60000 });
    expect(expireSession(s, 60999)).toBe(false);
    expect(submitAnswer(s, '9', 61000)).toMatchObject({ accepted: false, reason: 'expired' });
    expect(s.status).toBe('done');
    expect(summary(s)).toMatchObject({ answered: 0, accuracy: null, unanswered: 2 });
  });
  it('allows an answer just before the deadline', () => {
    const s = session({ durationMs: 60000 });
    expect(submitAnswer(s, '9', 60999).accepted).toBe(true);
    expect(expireSession(s, 61000)).toBe(true);
    expect(summary(s).correct).toBe(1);
  });
  it('expires during feedback without adding unsubmitted answers to mistakes', () => {
    const s = session({ durationMs: 60000 });
    submitAnswer(s, '8', 2000);
    expect(nextQuestion(s, 62000)).toBe(false);
    expect(s.status).toBe('done');
    expect(retryQuestions(s)).toEqual([questions[0]]);
    expect(summary(s).unanswered).toBe(1);
  });
  it('does not expire untimed sessions or change completed sessions', () => {
    const s = session();
    expect(expireSession(s, 9999999)).toBe(false);
    submitAnswer(s, '9', 2000);
    nextQuestion(s, 3000);
    submitAnswer(s, '4', 4000);
    nextQuestion(s, 5000);
    expect(expireSession(s, 9999999)).toBe(false);
    expect(submitAnswer(s, '4', 9999999).accepted).toBe(false);
  });
});
