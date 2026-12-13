// Study Desk · SHSAT: the shared Study Desk page with the SHSAT-style bank.
// Like the SHSAT, odd-numbered questions use the letters A–D and even-numbered questions use E–H.
import { BANK } from './bank.js';
import { startDesk } from '../../study-desk/src/desk.js';

startDesk({
  bank: BANK,
  seenStore: { key: 'shsatDesk.seenProblems.v1', pattern: /^SH\d{3}$/ },
  letters: number => (number % 2 ? 'ABCD' : 'EFGH'),
});
