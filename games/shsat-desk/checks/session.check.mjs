// Checks for the session rules the SHSAT Study Desk adds: fill-in answers, E–H letters and a separate
// seen-problem list. Run from the repository root: node --test games/shsat-desk/checks/session.check.mjs
// (Named *.check.mjs so the Vitest run in GitHub Actions does not pick it up.)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSession, answer, readTyped, displayLetter, bankLetter } from '../../study-desk/src/session.js';
import { loadSeen, saveSeen, SEEN_KEY } from '../../study-desk/src/seen-store.js';
import { BANK } from '../src/bank.js';

const FILL = { id: 'SH900', topic: 'Numbers and operations', type: 'fill', stem: 'x', answer: '-0.5', shown: '−0.5', solution: 's', shortcut: null,
  mistakes: [{ value: '-4.9', why: 'Treated − (−2.2) as − 2.2' }, { value: '8.7', why: 'Dropped the negative sign' }] };
const MC = { id: 'SH901', topic: 'Percents', type: 'mc', stem: 'y', answer: 'B', solution: 's', shortcut: null,
  choices: [{ letter: 'A', text: '1', correct: false, mistake: 'm1' }, { letter: 'B', text: '2', correct: true, mistake: null }, { letter: 'C', text: '3', correct: false, mistake: 'm3' }, { letter: 'D', text: '4', correct: false, mistake: null }] };
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

describe('fill-in answers', () => {
  it('reads typed numbers the way students write them', () => {
    for (const t of ['-0.5', '−0.5', '-.5', ' -0.50 ', '⁻0.5']) assert.equal(readTyped(t), -0.5, t);
    assert.equal(readTyped('140'), 140);
    assert.equal(readTyped('1,250'), 1250);
    for (const t of ['', '  ', 'abc', '1/2', '--3', '3-']) assert.equal(readTyped(t), null, t);
  });
  it('a right typed answer is correct', () => {
    const s = createSession({ bank: [FILL, MC], count: 3, first: 'SH900', random: () => 0 });
    const r = answer(s, '-.5', 30000);
    assert.equal(r.correct, true); assert.equal(r.answer, '-0.5'); assert.equal(r.chosen, '-.5'); assert.equal(r.mistake, null);
  });
  it('a typed answer that matches a known mistake names that mistake', () => {
    const s = createSession({ bank: [FILL, MC], count: 3, first: 'SH900', random: () => 0 });
    const r = answer(s, '-4.9', 30000);
    assert.equal(r.correct, false); assert.equal(r.mistake, 'Treated − (−2.2) as − 2.2');
  });
  it('any other wrong typed answer is wrong with no named mistake', () => {
    const s = createSession({ bank: [FILL, MC], count: 3, first: 'SH900', random: () => 0 });
    const r = answer(s, '3', 30000);
    assert.equal(r.correct, false); assert.equal(r.mistake, null);
  });
  it('a blank or non-number answer is refused, and the problem stays open', () => {
    const s = createSession({ bank: [FILL, MC], count: 3, first: 'SH900', random: () => 0 });
    assert.throws(() => answer(s, '  ', 1000), RangeError);
    assert.throws(() => answer(s, 'abc', 1000), RangeError);
    assert.equal(s.current.answered, false);
  });
});

describe('E–H letters on even-numbered questions', () => {
  it('odd questions show A–D; even questions show E–H; Hunter stays A–E', () => {
    const shsat = { letters: n => (n % 2 ? 'ABCD' : 'EFGH') };
    assert.equal(displayLetter(shsat, 1, 'B'), 'B');
    assert.equal(displayLetter(shsat, 2, 'B'), 'F');
    assert.equal(displayLetter(shsat, 4, 'D'), 'H');
    assert.equal(bankLetter(shsat, 2, 'F'), 'B');
    assert.equal(bankLetter(shsat, 3, 'C'), 'C');
    assert.equal(bankLetter(shsat, 2, 'B'), null, 'B is not a choice on an even question');
    assert.equal(displayLetter({}, 2, 'E'), 'E');
    assert.equal(bankLetter({}, 2, 'E'), 'E');
  });
});

describe('separate seen-problem lists', () => {
  it('the SHSAT list uses its own key and keeps only SHSAT ids; the Hunter list is unchanged', () => {
    const st = memory();
    saveSeen(st, new Set(['HM001']));
    saveSeen(st, new Set(['SH004', 'SH010']), { key: 'shsatDesk.seenProblems.v1' });
    assert.deepEqual([...loadSeen(st)], ['HM001']);
    assert.equal(SEEN_KEY, 'studyDesk.seenProblems.v1');
    assert.deepEqual([...loadSeen(st, { key: 'shsatDesk.seenProblems.v1', pattern: /^SH\d{3}$/ })], ['SH004', 'SH010']);
    st.setItem('shsatDesk.seenProblems.v1', JSON.stringify(['SH004', 'HM001', 7]));
    assert.deepEqual([...loadSeen(st, { key: 'shsatDesk.seenProblems.v1', pattern: /^SH\d{3}$/ })], ['SH004']);
  });
});

describe('the built SHSAT bank', () => {
  it('has 120 problems: 4-choice multiple choice plus about 10% fill-in', () => {
    assert.equal(BANK.length, 120);
    const fills = BANK.filter(p => p.type === 'fill');
    assert.ok(fills.length >= 10 && fills.length <= 15, `${fills.length} fill-ins`);
    for (const p of BANK.filter(q => q.type === 'mc')) assert.equal(p.choices.length, 4, p.id);
    for (const p of fills) assert.notEqual(readTyped(p.answer), null, p.id);
  });
});
