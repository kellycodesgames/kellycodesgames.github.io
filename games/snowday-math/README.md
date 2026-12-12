# Snowday Math

An independent math-fluency arcade for prerequisite practice related to the Hunter College High School admissions test. Not affiliated with Hunter, and not a full exam-preparation course.

The first playable game is **Snowy Square Match**, with **Snowdrift**, a falling-snowflake matching game, alongside the original practice modes. It mixes squares and principal square roots with original snow-themed artwork. Other games are placeholders pending review.

## Run inside the shared arcade

From the **repository root**, run `just install` and `just dev` (or `npm ci` and `npm run dev`). Open http://127.0.0.1:5173/ for the catalog or http://127.0.0.1:5173/games/snowday-math/ for this game. Use **All games** to return to the catalog.

This workspace does not start its own server. The root Vite process serves every prototype. Game source, assets, tests, and notes live here for organization. Keep the root lockfile; do not create a workspace lockfile.

## In-progress gameplay changes

The snowflake drawings, actual-flake pile, endless mode through base 30 (squares to 900), and clean-streak clearing were being developed when the repository migration was requested. They remain accessible for testing, not claimed complete. Two Snowdrift UI tests failed before and after migration; see the root `MIGRATION_VERIFICATION.md`.

Short Snowdrift now uses an 18-flake pile. Endless begins with two pairs, expands its range and pace at snowfall boundaries, and does not stop after 12 matches. Every fifth clean match can clear four extra piled flakes. The historical short-game notes below describe the earlier verified version; full verification of these latest changes is still pending.

## Play Snowdrift

Choose **Snowdrift · short game** in the mode menu, choose a range, and start.

- Tap two equal-value flakes, such as `7²` and `49`, or `√81` and `9`. Tap a selected flake again to deselect it.
- Three pairs arrive in each snowfall, with shuffled positions. Clear 12 pairs to win.
- Each missed flake adds one snow unit. An incorrect pair adds one. A correct pair melts one unit if snow has built up. The current prototype ends when 18 flakes fill the pile.
- Flakes take up to 14 seconds to land. Their bars show time remaining.
- Keys **1–6** select the numbered targets. **Space** pauses when the window is focused. Native buttons also support Tab and Enter.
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

The two known in-progress UI failures remain visible in both game-only and collection test runs.

Red–green development means writing a test first, confirming it fails for the expected reason, then implementing the behavior and running it again. See `VERIFICATION.md` for the checks actually completed.

## Visible browser checks

Install Vercel's `agent-browser` CLI if needed, and install its browser:

```sh
npm install -g agent-browser
agent-browser install
```

These game-specific scripts are retained with their history. The old Snowdrift browser script still assumes the earlier eight-unit game and needs updating when gameplay work resumes; it is not the migration check. For current catalog/navigation checks, run `just browser-check` from the root. To run the original practice script, change into this workspace first.

With the shared server running and a desktop display available:

```sh
node scripts/browser-check.mjs            # original practice flow
node scripts/snowdrift-browser-check.mjs  # Snowdrift win, loss, controls, layouts
```

Both scripts **always use a visible (`--headed`) browser**, pause briefly between interactions so you can follow along, and leave the window open afterward. Each uses its own browser session. The practice script includes a real 60-second countdown; Snowdrift waits for a real snowdrift loss. Allow a few minutes. They overwrite screenshots and reports under `verification/`.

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
