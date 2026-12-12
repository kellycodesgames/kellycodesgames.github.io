# Snowday Math

An independent math-fluency arcade for prerequisite practice related to the Hunter College High School admissions test. Not affiliated with Hunter, and not a full exam-preparation course.

The first playable game is **Snowy Square Match**. It mixes squares and principal square roots with original snow-themed artwork. Other games are placeholders pending review.

## Run locally

Install a current Node.js LTS release (Node 24.13 or newer recommended) and npm. Development here was checked with Node 26.15.0 and npm 11.21.3.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite, normally http://127.0.0.1:5173. Keep that terminal running. Press Ctrl+C to stop it. The game needs JavaScript, but no account, API key, database, or separate application server.

## Play

1. Choose untimed practice (the default) or a 60-second round.
2. Choose bases 0–12 or 0–20. Squares run through 144 or 400 respectively.
3. Start. Enter a nonnegative whole number, then press Enter or select Check.
4. Read the multiplication connection. Select Next or press Enter again.
5. Review accuracy, answer times, and corrections. Retry missed answers untimed or start a new round.

The timed round ends after 60 seconds or 10 questions. Its clock continues during feedback. Accuracy counts submitted answers only. Mean answer time excludes feedback-reading time. There is no speed bonus. Reloading clears the round; no student records are saved.

Snow can be paused. The device's reduced-motion setting always stops animation. The game has no sound and uses local assets, with no external fonts or analytics.

## Check the code

```sh
npm test             # run all automated tests once
npm run test:watch   # rerun tests while changing code
npm run build        # create the production site in dist/
npm run preview      # serve the production build locally
npm audit            # check dependency advisories
```

Red–green development means writing a test first, confirming it fails for the expected reason, then implementing the behavior and running it again. See `VERIFICATION.md` for the checks actually completed.

## Visible browser checks

Install Vercel's `agent-browser` CLI if needed, and install its browser:

```sh
npm install -g agent-browser
agent-browser install
```

With the game server running and a desktop display available:

```sh
node scripts/browser-check.mjs
```

The script **always uses a visible (`--headed`) browser**, pauses briefly between interactions so you can follow along, and leaves the window open afterward. It uses its own browser session. It includes a real 60-second countdown, so allow a few minutes. It overwrites screenshots and reports under `verification/`.

To test a different local server:

```sh
GAME_URL=http://127.0.0.1:4173 node scripts/browser-check.mjs
```

The script requires `agent-browser` 0.45.0 or a compatible version. It does not silently fall back to headless mode. Desktop/mobile checks use browser viewport sizes, not physical phones. Accessibility scans are automated checks, not proof of complete accessibility.

## Files

- `src/game.js`: question generation and round rules, independent of the page.
- `src/game.test.js`: math, input, scoring, and controlled-clock tests.
- `src/ui.js`: page controls, feedback, and summary.
- `src/ui.test.js`: interface tests in a simulated document.
- `src/style.css`: layout, colors, motion, and small-screen styles.
- `public/`: original SVG artwork; no third-party art.
- `RESEARCH.md`: sources, uncertainties, and teaching decisions.
- `IMPLEMENTATION_PLAN.md`: checked and remaining work.
- `VERIFICATION.md`: verified results and known limits.

## Hosting

After `npm run build`, upload `dist/` to a static web host. No server-side game code is needed. Public hosting and deployment have not yet been configured or tested.
