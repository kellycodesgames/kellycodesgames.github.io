// Builds the SHSAT-style bank from the problem files and checks every problem. Exits with an error if any check fails.
// Usage: node build.mjs [output.json] [output.js]
// output.js writes the bank as a JavaScript module (export const BANK = …) for the SHSAT Study Desk page.
//
// Two kinds of problems:
//   multiple choice: the right answer plus exactly 3 wrong choices (4 in all), like the SHSAT.
//   fill-in (type: 'fill'): the student types the answer, like the SHSAT grid-in questions. Its
//     "wrong" list holds common wrong answers, so the feedback can name the mistake behind one.
// Letters: the bank stores A–D. The page shows E–H instead on even-numbered questions, as the test does.
import { writeFileSync } from 'node:fs';
import { Frac } from './helpers.mjs';
import { n } from './helpers.mjs';
import { checkShortcut } from '../../study-desk/bank-source/checks.mjs';

const fileArg = process.argv.find(a => a.startsWith('--files='));
const FILES = fileArg ? fileArg.slice(8).split(',') : ['problems-reused.mjs', 'problems-new-1.mjs', 'problems-new-2.mjs', 'problems-new-3.mjs', 'problems-new-4.mjs'];
const problems = [];
for (const f of FILES) problems.push(...(await import(`./${f}`)).problems);

const LETTERS = ['A', 'B', 'C', 'D'];
const num = v => (v instanceof Frac ? v.value : Number(v));
const plain = v => n(v).replace(/,/g, '').replace('−', '-'); // the typed form of a number: -1.5
const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);

const bank = problems.map(p => {
  const format = p.format || (p.order ? v => String(v) : v => n(v));
  let answer;
  try { answer = p.answer(); } catch (e) { fail(p.id, `answer code failed: ${e.message}`); }
  const numeric = !p.order;
  if (answer === undefined || answer === null || (numeric && Number.isNaN(num(answer)))) fail(p.id, 'answer could not be computed');
  let wrong = [];
  try { wrong = p.wrong.map(w => ({ why: w.why, value: w.value() })); } catch (e) { fail(p.id, `a wrong choice failed: ${e.message}`); }
  if (!p.stem || !p.solution || !p.topic) fail(p.id, 'missing stem, solution or topic');
  if (wrong.filter(w => w.why).length < 2) fail(p.id, 'fewer than 2 wrong answers come from a named mistake');
  if (wrong.some(w => (numeric ? Math.abs(num(w.value) - num(answer)) < 1e-12 : w.value === answer))) fail(p.id, 'a wrong answer equals the right answer');
  const base = { id: p.id, from: p.from || null, topic: p.topic, stem: p.stem, figure: p.figure || null, solution: p.solution, shortcut: p.shortcut ? { kind: p.shortcut.kind, note: p.shortcut.note } : null };

  if (p.type === 'fill') {
    const typed = plain(answer);
    if (!/^-?\d*\.?\d+$/.test(typed)) fail(p.id, `fill-in answer ${typed} is not a plain number`);
    if (typed.length > 5) fail(p.id, `fill-in answer ${typed} does not fit the 5-box answer grid`);
    if (Math.abs(Number(typed) - num(answer)) > 1e-9) fail(p.id, `fill-in answer ${num(answer)} is not exact as typed (${typed})`);
    const mistakes = wrong.filter(w => w.why).map(w => ({ value: plain(w.value), why: w.why }));
    if (new Set(mistakes.map(m => m.value)).size !== mistakes.length) fail(p.id, 'two named mistakes give the same number');
    if (p.shortcut && p.shortcut.kind !== 'math') fail(p.id, 'a fill-in shortcut cannot test answer choices');
    for (const msg of checkShortcut(p, answer, [])) fail(p.id, msg);
    return { ...base, type: 'fill', answer: typed, shown: format(answer), mistakes };
  }

  const options = [{ value: answer, text: format(answer), correct: true, mistake: null }, ...wrong.map(w => ({ value: w.value, text: format(w.value), correct: false, mistake: w.why }))];
  if (wrong.length !== 3) fail(p.id, `has ${wrong.length} wrong choices, not 3`);
  if (new Set(options.map(o => o.text)).size !== 4) fail(p.id, `choices are not 4 different answers: ${options.map(o => o.text).join(' | ')}`);
  for (const msg of checkShortcut(p, answer, options)) fail(p.id, msg);
  if (numeric) options.sort((a, b) => num(a.value) - num(b.value));
  else {
    if (p.order.length !== 4 || options.some(o => !p.order.includes(o.value))) fail(p.id, 'order list does not match the choices');
    options.sort((a, b) => p.order.indexOf(a.value) - p.order.indexOf(b.value));
  }
  const choices = options.map((o, i) => ({ letter: LETTERS[i], text: o.text, correct: o.correct, mistake: o.mistake }));
  const correct = choices.filter(c => c.correct);
  if (correct.length !== 1) fail(p.id, `${correct.length} choices marked correct`);
  return { ...base, type: 'mc', choices, answer: correct[0]?.letter };
});

const ids = bank.map(b => b.id);
if (new Set(ids).size !== ids.length) failures.push('duplicate problem ids');
if (ids.some(id => !/^SH\d{3}$/.test(id))) failures.push('every id must look like SH001');
if (new Set(bank.map(b => b.stem)).size !== bank.length) failures.push('two problems have the same question');
const mc = bank.filter(b => b.type === 'mc'), fills = bank.filter(b => b.type === 'fill');
const letters = Object.fromEntries(LETTERS.map(l => [l, mc.filter(b => b.answer === l).length]));
if (bank.length >= 100) {
  for (const [l, c] of Object.entries(letters)) if (c < mc.length * 0.17 || c > mc.length * 0.33) failures.push(`answer letter ${l} is correct ${c} times; keep each letter between 17% and 33%`);
  if (fills.length < bank.length * 0.08 || fills.length > bank.length * 0.14) failures.push(`${fills.length} fill-in problems; aim for about 10%`);
}

const [out, outJs] = [process.argv.find(a => a.endsWith('.json')), process.argv.slice(2).find(a => a.endsWith('.js'))];
if (out) writeFileSync(out, JSON.stringify({ title: 'SHSAT-style math practice bank', count: bank.length, problems: bank }, null, 2));
if (outJs) writeFileSync(outJs, `// Generated by bank-source/build.mjs. Do not edit by hand: change the problem files and rebuild.\nexport const BANK = ${JSON.stringify(bank)};\n`);
const tally = key => bank.reduce((t, b) => ({ ...t, [key(b)]: (t[key(b)] || 0) + 1 }), {});
console.log(`${bank.length} problems checked (${mc.length} multiple choice, ${fills.length} fill-in, ${bank.filter(b => b.from).length} adapted from the Hunter bank)`);
console.log('correct letter counts:', JSON.stringify(letters));
console.log('topics:', JSON.stringify(tally(b => b.topic)));
console.log('with figures:', bank.filter(b => b.figure).length, '| with shortcuts:', bank.filter(b => b.shortcut).length, JSON.stringify(tally(b => b.shortcut?.kind || 'none')));
console.log('named mistakes:', mc.reduce((s, b) => s + b.choices.filter(c => c.mistake).length, 0), 'of', mc.length * 3, 'wrong choices');
if (failures.length) { console.log('\nFAILED CHECKS:\n' + failures.join('\n')); process.exit(1); }
console.log('ALL CHECKS PASSED');
