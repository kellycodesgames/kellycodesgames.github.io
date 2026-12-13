// Problems adapted from the Hunter-style bank because the same skills are on the SHSAT.
// Each keeps its checked answer, solution and named mistakes. To make 4 choices, one wrong choice is
// dropped: a choice not tied to a named mistake if there is one, otherwise the last one listed.
// "fill" turns the problem into a fill-in question (its wrong answers become the mistakes to recognize).
import { TOPICS as T } from './helpers.mjs';

const HUNTER = '../../study-desk/bank-source/';
const files = ['problems-01-20.mjs', 'problems-021-040.mjs', 'problems-041-060.mjs', 'problems-061-080.mjs', 'problems-081-100.mjs', 'problems-101-120.mjs'];
const hunter = new Map();
for (const f of files) for (const p of (await import(HUNTER + f)).problems) hunter.set(p.id, p);
for (const p of (await import(HUNTER + 'problems-replacements.mjs')).problems) hunter.set(p.id, p); // approved replacements

// [Hunter id, SHSAT topic, options]
const PICKS = [
  ['HM001', T.NUM], ['HM002', T.PCT], ['HM005', T.NUM], ['HM010', T.STAT], ['HM013', T.GEO],
  ['HM016', T.STAT], ['HM017', T.RATIO], ['HM020', T.ALG], ['HM023', T.PCT], ['HM026', T.SENSE, { fill: true }],
  ['HM029', T.STAT], ['HM030', T.STAT], ['HM034', T.GEO, { fill: true }], ['HM036', T.RATIO], ['HM037', T.RATIO],
  ['HM038', T.ALG], ['HM043', T.PCT], ['HM047', T.SENSE], ['HM052', T.GEO], ['HM053', T.GEO],
  ['HM056', T.ALG], ['HM057', T.PCT], ['HM060', T.ALG, { fill: true }], ['HM061', T.NUM], ['HM062', T.PCT],
  ['HM066', T.RATIO], ['HM074', T.GEO], ['HM075', T.RATIO], ['HM081', T.NUM], ['HM082', T.PCT],
  ['HM085', T.SENSE], ['HM086', T.ALG], ['HM090', T.STAT], ['HM093', T.GEO], ['HM094', T.GEO],
  ['HM095', T.RATIO], ['HM097', T.STAT, { fill: true }], ['HM100', T.ALG], ['HM102', T.NUM], ['HM108', T.SENSE],
  ['HM112', T.GEO], ['HM114', T.ALG], ['HM119', T.ALG], ['HM120', T.ALG],
];

export const problems = PICKS.map(([hid, topic, opt = {}], i) => {
  const h = hunter.get(hid);
  if (!h) throw new Error(`no Hunter problem ${hid}`);
  let wrong = [...h.wrong];
  if (!opt.fill) {
    const drop = wrong.findIndex(w => !w.why);
    wrong.splice(drop >= 0 ? drop : wrong.length - 1, 1);
  }
  const p = { ...h, id: 'SH' + String(i + 1).padStart(3, '0'), from: hid, topic, wrong };
  if (opt.fill) { p.type = 'fill'; delete p.order; if (p.shortcut && p.shortcut.kind !== 'math') delete p.shortcut; }
  if (p.order) p.order = p.order.filter(v => [h.answer(), ...wrong.map(w => w.value())].some(x => x === v));
  return p;
});
