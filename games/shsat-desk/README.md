# Study Desk · SHSAT

Practice math problems in the style of the NYC Specialized High Schools Admissions Test (SHSAT), 8th-grade version. This game is not affiliated with NYC Public Schools.

It is the same Study Desk as `games/study-desk` (same page code in `games/study-desk/src/desk.js`, same session rules in `games/study-desk/src/session.js`), with its own bank and three SHSAT touches:

- **4 choices**, with the letters A–D on odd-numbered questions and E–H on even-numbered questions, as on the test.
- **Fill-in questions** (about 10% of the bank), like the test's grid-in questions. Students type a number such as `16.5` or `-0.5`. If a typed answer matches a common mistake, the feedback names it.
- **A separate list of seen problems** (`shsatDesk.seenProblems.v1`, problem IDs only), so it does not mix with the Hunter Study Desk.

Everything else works like Study Desk: 3 or 5 problems, an optional timer (time is always kept quietly), "I've seen this problem before", a different topic after a right answer, a similar or random problem after a wrong one, and shortcut coaching for slow right answers.

## The bank

120 problems written to match the 2024–25 SHSAT practice tests (Forms A and B) in topic, wording and difficulty. 44 are adapted from the Hunter bank where the skills overlap (each keeps a `from` field such as `HM026`).

- `bank-source/problems-*.mjs`: the problems. Each has code that works out the answer and code that makes each named mistake.
- `bank-source/build.mjs`: checks every problem (4 different choices, one correct, at least 2 named mistakes, fill-in answers that fit the 5-box grid, working shortcuts, balanced answer letters) and writes `src/bank.js`. Don't edit `src/bank.js` by hand. Run `npm run build-bank -w @kelly-games/shsat-desk`.

## Checks

- `node --test games/shsat-desk/checks/session.check.mjs`: fill-in answers, E–H letters, the separate seen list, and the built bank.
- `node --test games/shsat-desk/checks/catalog.check.mjs`: the arcade card, the lockfile, and that `src/bank.js` matches a fresh build.
- `NODE_PATH="$(npm root -g)" node --test games/shsat-desk/checks/browser.check.mjs`: the page in a real browser.
