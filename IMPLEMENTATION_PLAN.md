# Math Fluency Arcade — Implementation Plan

## Goal

Build a collection of short web-based mini-games that develop prerequisite math fluency for the Hunter College High School admissions test in NYC.

Focus on correct understanding first, then accurate recall and speed. Do not imply that practicing these games alone prepares a student for the whole exam.

## Working agreements

- Explain decisions in simple technical English. Assume basic Python experience and a strong math background, not web programming experience.
- Share the plan before implementing changes. Ask for help when blocked or when a decision needs user input.
- Use red–green test-driven development (TDD): write a test, confirm it fails for the expected reason, implement the feature, then confirm it passes.
- Verify the actual game during development with Vercel's `agent-browser` CLI in visible (`--headed`) mode so the user can follow along. Do not use a headless browser. Browser checks supplement automated code tests.
- Report what was implemented, what tests passed, what was checked in a browser, and what remains unverified. Do not claim untested behavior works.
- Update these checkboxes as work is completed. A checked box means the stated work was actually completed.

## Current state

- [x] Share the initial implementation approach.
- [x] Confirm that the project directory is empty.
- [x] Save this plan with Markdown checkboxes.
- [x] Record the first game's snow theme and the requested browser verification tool.
- [x] Complete research.
- [x] Build and verify the first playable game.

Verification details: see `VERIFICATION.md`. The first playable game is complete for user review; later mini-games are intentionally not implemented yet. The visible browser remains open for inspection.

## 1. Research the exam and prerequisite skills

- [x] Find Hunter's official admissions information and available official sample math questions.
- [x] Record source links, access dates, and relevant findings in `RESEARCH.md`.
- [x] Separate official evidence from supporting sources and our own teaching recommendations.
- [x] Identify useful prerequisite skills and distinguish recall practice from reasoning practice.
- [x] Research suitable practice ranges for squares, square roots, factors, multiples, fractions, and number theory vocabulary.
- [x] Explain uncertainty where public materials do not establish the current test's exact coverage.
- [x] Use the findings to confirm or adjust the game topics and difficulty ranges.

The user's examples are starting points, not established exam requirements. Factors of selected numbers up to 500 are a proposed scope; this does not mean memorizing every factorization up to 500.

## 2. Technical approach

Use plain JavaScript, HTML, and CSS. Use Vite to run the site during development and build it for hosting. Use Vitest to test the math and game rules. No game engine is needed for the first version.

Keep the math rules separate from the page controls and appearance so they can be tested independently and reused across games.

- [x] Check available Node.js, package manager, and `agent-browser` CLI tooling.
- [x] Set up a minimal Vite project and Vitest test command.
- [x] Add a short `README.md` explaining installation, local development, testing, and production builds.
- [x] Keep the first version usable without accounts or a server-side application.

## 3. First mini-game: Snowy Square Match

### Learning goal

Recognize perfect squares and connect a number's square with its principal square root. Research will inform the initial number range.

### Visual direction

An original, quiet winter study setting: snow outside a window, muted indigo and soft blue, warm desk light, and clear readable controls.

Borrow the calm study atmosphere associated with lo-fi music, not LoFi Girl's character, distinctive composition, branding, or artwork. Avoid distracting effects. The game must work silently.

- [x] Create an original snow-themed page and game layout.
- [x] Make snowfall subtle and optional; respect the device's reduced-motion preference.
- [ ] Finish the full contrast review. Visible keyboard focus and control sizes were checked; automated contrast checks over gradients/artwork remain incomplete. See `VERIFICATION.md`.
- [x] Keep information understandable without relying on color alone.

### First playable version

- [x] Define the question types, initial range, answer format, and round length.
- [x] Add untimed practice as the default.
- [x] Add an optional timed fluency round.
- [x] Support keyboard and touch interaction.
- [x] Give clear feedback and a short correction after a wrong answer.
- [x] Show round accuracy and response times separately.
- [x] Let students review and retry missed material.
- [x] Allow a new round without reloading the page.
- [x] Avoid rewards that favor fast guessing over accuracy.

First milestone: a student can open the game, complete a round, understand mistakes, and start another round.

## 4. Red–green test workflow

For every testable behavior:

1. Write a small test describing the expected result.
2. Run it and confirm it fails because the behavior is missing or wrong—not because the test setup is broken.
3. Write the smallest useful implementation.
4. Run the test again and confirm it passes.
5. Clean up the code and rerun relevant tests.

### First-game coverage

- [x] Correct square and principal-square-root answers.
- [x] Questions remain inside the selected range.
- [x] Accepted and rejected answer input, including blank or invalid input.
- [x] Correct scoring and accuracy calculations.
- [x] Timing logic tested with a controlled clock rather than real delays.
- [x] One submitted answer cannot accidentally count twice.
- [x] Correct round completion and restart behavior.
- [x] Mistake review and retry behavior.

## 5. Browser verification during development

Use Vercel's `agent-browser` CLI throughout implementation, not just at the end. If it is unavailable or cannot run, report the blocker and ask for help rather than implying verification happened.

- [x] Start the local site and open it with `agent-browser`.
- [x] Verify a correct answer, a wrong answer, and invalid input.
- [x] Complete an untimed round and check the summary.
- [x] Complete a timed round and check its end behavior.
- [x] Check mistake review, retry, and restart.
- [x] Check keyboard-only interaction and visible focus.
- [x] Check a narrow mobile-sized layout and a desktop-sized layout.
- [x] Check reduced-motion behavior and the snowfall control.
- [x] Inspect screenshots for clipped text, overlap, and unreadable controls.
- [x] Check for browser errors.
- [x] Run the automated tests and production build; report exact results and verification limits.

Browser checks complement automated tests. Passing math tests does not prove the interface works; a screenshot alone does not prove the game rules work.

## 6. Review before expanding

- [x] Share the verified first version and any known limitations.
- [ ] Review difficulty, feedback, and visual design with the user.
- [ ] Confirm adjustments before expanding the collection.

## 7. Later mini-games — provisional

These topics remain subject to research and review. Complete one game before starting the next.

### Factor Finder

- [ ] Practice factors, factor pairs, and useful divisibility patterns.
- [ ] Use selected numbers up to 500 with deliberate difficulty progression.
- [ ] Test factor validity, complete factor pairs, and handling of square numbers.

### Common Ground

- [ ] Practice common multiples, least common denominators, and equivalent fractions.
- [ ] Explicitly distinguish a common denominator from the least common denominator.
- [ ] Test mathematical equivalence and answer rules appropriate to each question.

### Number Words

- [ ] Practice vocabulary through examples and counterexamples, not definitions alone.
- [ ] Confirm the scope of terms such as prime, composite, factor, multiple, and relatively prime.
- [ ] Test edge cases, including why 1 is neither prime nor composite.

## Not included in the first version

Accounts, online leaderboards, multiplayer, paid assets, complex animation, adaptive learning algorithms, and a full exam simulator. Consider these only after the basic learning loop is useful and reliable.
