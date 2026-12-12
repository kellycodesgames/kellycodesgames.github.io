# Verification — Snowy Square Match

Migration note: this report moved into `games/snowday-math/`; the game URL is `/games/snowday-math/`. The root migration baseline is in `MIGRATION_VERIFICATION.md`.

Checked 2026-12-12. This records observed results, not a claim that every device or use case works.

## Continuous snowfall and size follow-up — current results

- Snowday Math workspace tests: **88 passed** across five files. Root `npm run build`: passed. The previous whole-repository test run reported five unrelated failures in `games/abominable/` (one vocabulary-response assertion and four UI setup errors); those files were left untouched and the whole repository was not rerun for this follow-up.
- The visible headed `snowdrift-finish` browser check ran against the production preview at `http://127.0.0.1:4173/games/snowday-math/`; all **69 assertions** passed with no browser JavaScript errors. The browser was left open with the game paused.
- Both modes start with four targets and rapidly refill individually to a maximum of six (spawn intervals 0.14–0.48 seconds, tightening with pace). Spawn origins are randomized within the top quarter and separated; active flakes reflow safely on window resize. Short falls are 10 seconds; Endless starts at 18 seconds and progresses to 6.5 seconds.
- The pile now forms a randomized, staggered jumble across the bottom, rising as it grows instead of forming vertical columns. Observed all 12 drawing styles; five real-time landings retained identity, label, style, and exact live width/height. The 18-flake pile ended both modes; twelve keyboard matches won; restart worked.
- Visible play reached Endless level 8 (three pairs/six flakes, bases 0–30, squares through 900). Five clean matches cleared four extra flakes; a wrong pair broke the streak. Targets stayed separate and in-window at desktop, 390px, and 320px; math labels remained readable. Reduced-motion, tab-switch auto-pause, and both original practice modes passed.
- Inspected current desktop playing/pile and mobile level-eight screenshots. Axe reported **0 violations**, 35 passes, and one incomplete contrast category over gradients/artwork; this is not a complete contrast review or accessibility certification.
- Root `just browser-check` passed all 15 checks on both the development and production preview in the earlier repository verification; it was not rerun for this game-only follow-up.

Remaining limits: physical touch devices, screen readers, Safari/Firefox, full gradient/artwork contrast review, public hosting, and empirical validation of endless difficulty pacing have not been tested. The historical results below describe earlier stages and are not current test totals.

### Historical red–green implementation evidence

- Snowdrift rules: 13 expected failures against empty behavior, then 13 passing. Refined the design to shuffled snowfalls rather than permanently paired screen slots: two new/changed assertions failed, then all 14 passed.
- Snowdrift interface: nine expected failures against an empty mount function. Mode integration: one expected failure before adding the menu option and mount path.
- After implementation, timer-cleanup assertions needed to distinguish game intervals from the simulated document's queued focus work. The integration test checks that the scheduled interval is actually cleared; the component test also checks no timers remain after flushing immediate document work.
- Final test run: all 62 passed. Tests cover matching, deselection, wrong pairs, generation, drift bounds, expiry boundaries, win/loss, pause/resume, fresh restart, keyboard slots, low-motion positions, tab-hidden pause, and the return to existing practice modes.

### Visible browser verification

`GAME_URL=http://127.0.0.1:4173 node scripts/snowdrift-browser-check.mjs` completed **29 assertions** against the production preview using `agent-browser --headed`. The window is left open with the game paused.

- Observed moving flakes; checked non-overlapping targets, pause freezing positions, and disabled paused targets.
- Selected an incorrect pair and observed snow increase. Cleared its correct partner and observed snow decrease.
- Cleared all 12 pairs with number keys and observed victory, review, and a clean restart.
- Checked layouts at 390px and 320px, no horizontal overflow, and target dimensions at least 44px.
- Checked stationary targets and device reduced-motion enforcement, including live preference changes.
- Let real missed flakes build a full drift and observed defeat at eight snow units (about 27.8 seconds without input).
- Confirmed the original practice answer field remains available after returning to mode selection.
- Reported no browser JavaScript errors. Paused-game axe scan: zero violations, one incomplete category (contrast over gradients/artwork). This is not a complete accessibility review.
- Inspected desktop playing/paused and mobile playing/loss screenshots under `verification/snowdrift-*`.

One initial development-server run unexpectedly returned to setup during the keyboard flow; its cause was not established. The complete flow passed on the stable production preview. A subsequent browser test checked a media preference before its asynchronous change event finished; the script now waits for the resulting control state before asserting it. No game-state shortcuts or simulated timer jumps were used for the completed browser win/loss checks.

### Remaining limits

Physical phone/touch input, screen-reader use, full contrast review, and browsers other than this Chrome remain unverified. Game pacing is an initial tuning choice, not a validated learning progression. In-game reduced-motion play holds the targets still but keeps time pressure; untimed practice is still available separately. The main game clock automatically pauses on hidden tabs (covered by an interface test, not a real-tab browser check).

## Original practice-mode automated tests: 38 passing

`npm test`: 2 test files, 38 passing tests.

- Math rules: 32 tests covering every square and principal root for both ranges, a mixed round without duplicate question IDs, valid/invalid input, scoring, response times, duplicate submissions, completion, retry, restart, and exact timer boundaries.
- Interface: 6 tests covering setup defaults, invalid input, feedback and focus, a complete round and retry, restart, empty timed expiry, and snowfall controls with a mocked reduced-motion setting.
- Time tests pass explicit timestamps or use a controlled simulated clock; they do not depend on waiting for real time.

### Red–green evidence

- Initial game-rule run: 19 failed / 13 passed against intentionally empty behavior. Passing tests were rejection/default cases. Failures concerned missing question generation, accepted input, and round behavior.
- Implemented the rules: 32 passed.
- Initial interface run: 6 failed / 32 passed against an empty page mount function.
- Implemented the page. One remaining reduced-motion test exposed that the simulated document needed an explicit device-preference mock; added the mock so it tests the intended preference rather than assuming it.
- Final run: all 38 passed. The original red logs were captured at `/tmp/kelly-red.log` and `/tmp/kelly-ui-red.log`; those temporary files may not survive machine cleanup.

## Real browser: 31 assertions passed

Used Vercel `agent-browser` CLI 0.45.0 with Chrome 159.0.8154.59. Initial exploratory checks were headless. After the user requested a visible browser, both headless sessions were closed, the script was changed to require `--headed`, and the full main flow was repeated in a visible browser.

The completed visible run checked:

- Keyboard start, focused answer field, blank and decimal rejection.
- Wrong-answer correction, locked submitted answer, and focused Next button.
- A complete ten-question practice round using keyboard submissions, resulting in 90% accuracy after one deliberate error.
- Summary focus, missed-answer review, one-question untimed retry, successful retry, and fresh restart.
- Narrow layouts at 390px and 320px without horizontal overflow; desktop at 1440px.
- Device reduced-motion preference, snowfall pause/resume, and preference overriding an enabled snowfall switch.
- A real 60-second round expiring during feedback, preserving the one submitted wrong answer and reporting nine unanswered questions.
- Untimed retry from that timed round and return to setup.
- No reported JavaScript browser errors.

Machine-readable results and screenshots are under `verification/`. The main script is `scripts/browser-check.mjs`. Later, a browser-error assertion was added to the script; the final visible production smoke check independently confirmed an empty error list.

## Build, dependencies, production smoke check

- `npm run build`: passed. Generated JavaScript approximately 10.91 kB / 4.58 kB gzip; CSS approximately 8.40 kB / 2.85 kB gzip. Artwork is separate.
- `npm audit`: zero known vulnerabilities at verification time. Earlier dependency versions had advisories and were replaced before the final build.
- Opened the production build with Vite preview in the visible browser at `http://127.0.0.1:4173`, started a round, confirmed question controls appeared, and observed no browser errors. This was a smoke check, not a repeat of the full production flow.
- The browser was returned to the development page at `http://127.0.0.1:5173` and left open.

## Visual and accessibility checks

- Inspected desktop setup, mobile wrong-answer feedback, and mobile timed-summary screenshots. No clipped or overlapping text was seen in those captures. The winter illustration is original SVG artwork.
- Automated axe scans of setup and completed-round summary found zero violations, with one incomplete check category (color contrast). Gradients, image backgrounds, and non-text symbols prevented a complete automatic contrast assessment.
- Keyboard focus movement is tested, and focus indicators were visible in screenshots. Main controls have a 48px minimum height. Touch operation is supported by standard browser controls but has not been tested on physical touch hardware.

## Limits and remaining work

- Full contrast review remains unchecked in the plan. No screen-reader user testing or formal accessibility certification.
- No physical phone/tablet testing, Safari or Firefox verification, or public-host deployment.
- Reloading discards the round. No account or persistent progress tracking.
- No adaptive learning or exam-readiness estimate. The question pool is randomly sampled, not tailored to a student's history.
- Perfect-square/non-square classification is not yet a separate question type. This version practices square and principal-root recall only.
- Other mini-games are labeled not playable. They await review of the first game.
- Research supports the choice of several prerequisite topics but does not establish required Hunter square/root memorization ranges. See `RESEARCH.md`.
