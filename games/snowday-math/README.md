# Snowfall

An independent math-fluency arcade for prerequisite practice related to the Hunter College High School admissions test. Not affiliated with Hunter, and not a full exam-preparation course.

**Snowfall** includes **Snowdrift**, a falling-snowflake matching game, alongside the original practice modes. It mixes squares and principal square roots with original snow-themed artwork. Other games are placeholders pending review.

## Run inside the shared arcade

From the **repository root**, run `just install` and `just dev` (or `npm ci` and `npm run dev`). Open http://127.0.0.1:5173/ for the catalog or http://127.0.0.1:5173/games/snowday-math/ for this game. Use **All games** to return to the catalog.

This workspace does not start its own server. The root Vite process serves every prototype. Game source, assets, tests, and notes live here for organization. Keep the root lockfile; do not create a workspace lockfile.

## Snowdrift modes

Snowdrift is available as a short game and as **Endless Winter**, alongside the original untimed and timed practice modes. Targets are original six-armed snowflake drawings with independent sideways drift, randomized fall heights, and randomized spawn positions in the top quarter of the window. Spawn spacing avoids overlaps. Math labels use high-contrast badges that remain legible across all drawings. Missed flakes land where they fall and pile up by simple gravity: each rests on the ground or on the flakes beneath it, and a flake that lands on the edge of another tumbles off until it settles in a dip, centered on a flake, or against a wall. When snow melts, the flakes above slide down into the gap. Each flake keeps its design, label, and live size. The window is covered, and the game ends, when the snow reaches the top where new flakes appear. The Snow counter shows how far up it has reached.

The short game shows up to eight flakes (four pairs); Endless Winter starts with up to six (three pairs) and grows to eight. A round opens with three single flakes from three different pairs, so no pair is complete at the start. Partners arrive apart: the second flake of a pair appears 0.6–1.5 seconds after the first, at a random time in that window, in a different random spot along the top, so the matching pair is not simply "the two that arrived together". New flakes go to a column where they stay clear of the flakes already falling there; on a narrow screen a flake waits a moment for a clear column rather than overlapping. Every flake falls at the same steady speed. Spawn intervals are randomized (about 0.14–0.48 seconds) and tighten with pace. Short-game flakes fall in 10 seconds. Endless Winter begins with 18-second falls; every five matches it increases the number range and pace, eventually reaching four pairs, 6.5-second falls, and bases through 30 (squares through 900). Single matches melt nothing. Five clean matches in a row melt the bottom layer of snow (every flake touching the ground), the snow above settles down, and the count starts over for the next melt; the Melt counter shows progress (for example, 3 / 5). Wrong pairs and misses reset both the streak and the melt count; wrong pairs add no snow. This is provisional practice tuning, not a validated learning sequence.

See `VERIFICATION.md` for current automated and visible-browser results and known limits.

## Play Snowdrift

Choose **Snowdrift · short game** in the mode menu, choose a range, and start.

- Tap two equal-value flakes, such as `7²` and `49`, or `√81` and `9`. Tap a selected flake again to deselect it.
- Start with three single flakes; fast individual spawns refill the window to eight. Partners arrive apart and in different spots. New flakes begin at the top with clear spacing. Clear 12 pairs to win.
- When a flake lands, its pair is missed. Its partner dims, can no longer be chosen, and finishes its fall before joining the pile (it never vanishes in mid-air). Each missed flake adds one snow unit. An incorrect pair adds no snow (it resets the streak, and the time spent is its own penalty). Every five correct pairs in a row melt the bottom layer of snow. The game ends when the snow reaches the top, where new flakes appear.
- Flakes take 10 seconds to land in short mode. Their bars show time remaining.
- Keys **1–8** select the numbered targets. **Space** pauses when the window is focused. Native buttons also support Tab and Enter.
- **Pause** freezes the clock. Leaving the tab automatically pauses; choose Resume when ready.
- **Still flakes** keeps targets stationary while their time bars continue. It is enabled and required when the device requests reduced motion.
- After a win or loss, review the math or play again.

## Practice modes

1. Choose untimed practice (the default) or a 60-second round.
2. Choose bases 0–12 or 0–20. Squares run through 144 or 400 respectively.
3. Start. Enter a nonnegative whole number, then press Enter or select Check.
4. Read the multiplication connection. Select Next or press Enter again.
5. Review accuracy, answer times, and corrections. Retry missed answers untimed or start a new round.

The timed round ends after 60 seconds or 10 questions. Its clock continues during feedback. Accuracy counts submitted answers only. Mean answer time excludes feedback-reading time. There is no speed bonus. Reloading clears the round; no student records are saved.

Snow can be paused. The device's reduced-motion setting always stops animation. The game has no sound and uses local assets, with no external fonts or analytics.

## Check the code

From the repository root:

```sh
npm test --workspace @kelly-games/snowday-math  # this game's tests
just test                                    # whole collection
just build                                   # whole site, root dist/
just preview                                 # shared production preview
```

The current repository test run has 101 passing tests. The former Snowdrift UI failures are resolved.

Red–green development means writing a test first, confirming it fails for the expected reason, then implementing the behavior and running it again. See `VERIFICATION.md` for the checks actually completed.

## Visible browser checks

Install Vercel's `agent-browser` CLI if needed, and install its browser:

```sh
npm install -g agent-browser
agent-browser install
```

For current Snowdrift interaction checks, run the workspace browser script below. For catalog/navigation checks, run `just browser-check` from the root. The original practice script remains available separately.

With the shared server running and a desktop display available:

```sh
node scripts/browser-check.mjs            # original practice flow
GAME_URL=http://127.0.0.1:4173/games/snowday-math/ npm run browser-check:snowdrift --workspace @kelly-games/snowday-math
```

The scripts **always use a visible (`--headed`) browser** and leave the window open afterward. The Snowdrift check uses real time for landings and progression, observes both short-game and endless losses, tests bonus clearing and controls, and writes screenshots and reports under `verification/`. Allow several minutes.

To test a different local server:

```sh
GAME_URL=http://127.0.0.1:4173/games/snowday-math/ node scripts/browser-check.mjs
```

The script requires `agent-browser` 0.45.0 or a compatible version. It does not silently fall back to headless mode. Desktop/mobile checks use browser viewport sizes, not physical phones. Accessibility scans are automated checks, not proof of complete accessibility.

## Files

- `src/game.js`: question generation and round rules, independent of the page.
- `src/game.test.js`: math, input, scoring, and controlled-clock tests.
- `src/ui.js`: page controls, feedback, and summary.
- `src/ui.test.js`: interface tests in a simulated document.
- `src/snowdrift.js` and `src/snowdrift.test.js`: pair game rules and controlled-clock tests.
- `src/snowdrift-ui.js` and `src/snowdrift-ui.test.js`: falling targets, controls, summaries, and interface tests.
- `src/style.css`: layout, colors, motion, and small-screen styles.
- `assets/`: original SVG artwork; no third-party art.
- `RESEARCH.md`: sources, uncertainties, and teaching decisions.
- `IMPLEMENTATION_PLAN.md`: checked and remaining work.
- `VERIFICATION.md`: verified results and known limits.

## Hosting

Run `just build` from the root and publish the root `dist/` folder as one website. Do not publish this workspace by itself. No server-side game code is needed. Public deployment has not been verified.
