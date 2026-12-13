# Study Desk

Practice math problems in the style of the Hunter College High School exam. This game is not affiliated with the school.

## How a session works

- The student picks 3 or 5 problems and chooses whether to show a timer. Time is always measured quietly in the background.
- Problems come at random from a bank of 120. Each has five choices, and most wrong choices come from a named common mistake.
- "I've seen this problem before" swaps in a new problem. The device remembers which problems were shown (problem IDs only, nothing about the student) so they come up less often next time.
- After a right answer, the next problem comes from a different topic. After a wrong answer, the student picks either a similar problem (same topic) or a random one.
- If a right answer took more than 2 minutes and the problem has a shortcut, the shortcut is shown right away when the timer is on. When the timer is off, the student is offered "Want a faster way?" instead.

## Files

- `index.html`, `src/main.js`, `src/style.css`: the page.
- `src/session.js`: the rules for picking problems and giving feedback.
- `src/seen-store.js`: remembers seen problem IDs on the device.
- `src/bank.js`: the problem bank. It is generated, so don't edit it by hand. Edit `bank-source/problems-*.mjs`, then run `npm run build-bank -w @kelly-games/study-desk`.
- `bank-source/build.mjs`: checks every problem before writing the bank. Each answer is recomputed, each wrong choice must match its stated mistake, and each shortcut is tested.

## Checks

- `npm run check -w @kelly-games/study-desk` runs the session-rule checks.
- `node --test games/study-desk/checks/catalog.check.mjs` checks the arcade card, the lockfile, and that `src/bank.js` matches a fresh build.
- `NODE_PATH="$(npm root -g)" node --test games/study-desk/checks/browser.check.mjs` runs the page in a real browser.
