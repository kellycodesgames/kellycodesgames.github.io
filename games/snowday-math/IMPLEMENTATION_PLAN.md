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

## 5a. Snowdrift game mode — equal-value pairs

User review: retain the visual style and practice questions, but add an actual game. Match equal-value pairs on falling snowflakes; missed matches build a drift over the window.

- [x] Confirm equal-value pair matching with the user.
- [x] Add an optional Snowdrift mode without removing existing practice modes.
- [x] Test pair generation, matching, missed flakes, drift, victory, defeat, pause, and restart with controlled time (red–green).
- [x] Render tappable falling flakes over a winter window, with visible selection and a rising drift.
- [x] Add keyboard controls, pause/resume, low-motion play, and clear rules.
- [x] Show a round summary with correct relationships and errors/misses.
- [x] Add interface tests and keep the existing tests passing.
- [x] Verify in a visible browser: matches, mistakes, timeout/drift, win/loss, pause, restart, keyboard controls, and narrow-screen layout.
- [x] Inspect screenshots and record verification limits.
- [x] Run all tests and production build; update README and verification notes.

Current short-game tuning (subject to play review): up to three pairs on screen, with four flakes visible at the start; new flakes arrive individually at randomized intervals; clear 12 pairs to win; the pile holds 18 flakes; each missed flake or incorrect pair adds one unit, and each cleared pair removes one. Flakes take 10 seconds to fall. Gameplay time stops while paused or the tab is hidden. Low-motion play keeps targets still with visible time-left bars; it does not silently turn the game into untimed practice.

## 5b. Snowflake shapes, real pile, endless play, and streak clearing

User requests: snowflake-shaped targets (about 12 randomly selected designs); piles composed of actual flakes; endless mode that starts slowly with fewer targets and grows in pace and math difficulty; bonus snow clearing after a clean streak. Confirmed math ceiling: bases through 30, squares/roots through 900.

- [x] Confirm the endless math ceiling with the user.
- [x] Add 12 original six-armed SVG designs, random stable styles per flake, and readable labels without tile backgrounds.
- [x] Replace the solid bank with settled flakes that preserve their appearance, labels, and scale, forming a randomized staggered jumble that spreads across the bottom and rises without vertical columns.
- [x] Add endless mode alongside short Snowdrift and practice modes.
- [x] Begin endless play with two pairs (four visible flakes) and 18-second falls; increase toward three pairs (six flakes) and a capped 6.5-second fall time as matches are made.
- [x] Grow the math base range from 0–5 through 0–30 in steps, showing the current level and range.
- [x] Add streak/best-streak tracking; every fifth clean match clears up to four extra flakes. Errors and missed pairs reset the streak.
- [x] Limit the visible pile to 18 settled flakes; a full stack ends the game. Keep endless history bounded so long sessions do not grow memory without limit.
- [x] Red–green tests for drawings, pile identities and capacity, progression, streak/reset/bonus, pause, restart, and existing modes.
- [x] Verify shapes, visible piling and clearing, endless progression, keyboard/touch-sized controls, pause/reduced motion, and win/loss in a visible browser.
- [x] Run tests and build, inspect screenshots, and update play/verification notes.

Initial tuning is provisional, not a proven learning progression. Gameplay targets retain a generous transparent hit area around the snowflake arms; shapes do not encode the correct partner. Settled flakes are visual pile contents, not extra match targets. Each ordinary correct pair still melts one settled flake, in addition to the streak bonus.

### 5c. Continuous snowfall, spawn spacing, and randomized pile

- [x] Start with four targets, refill rapidly with individually randomized spawns, and cap the active population at six.
- [x] Place every spawn inside the top quarter with separated positions; shorten falls (10 seconds short mode; 18 seconds at Endless level one) and tighten spawn intervals with progression.
- [x] Reduce live target size, preserve each flake's exact rendered dimensions when it settles, and build a random, staggered pile that rises from the bottom rather than forming columns.
- [x] Add red–green rules/UI coverage for spawn cadence, population, top-quarter origins, overlap avoidance, pile jumble, shorter falls, and settled/live size consistency.
- [x] Verify on a visible headed browser: real landings, randomized continuous progression, live target spacing, mobile layouts, and level-one/level-eight counts.
- [x] Update the final verification report; the workspace tests pass. Whole-repository tests were attempted, with five unrelated failures in the separate Abominable prototype documented in `VERIFICATION.md`.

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
