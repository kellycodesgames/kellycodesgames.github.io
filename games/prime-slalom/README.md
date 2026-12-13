# Prime Slalom

A giant-slalom ski race for prime-number fluency. Rows of three numbered flags come down the slope. Exactly one flag in each row shows a prime. Students carve around that flag.

## How to play

- **Pick a flag:** tap or click it, press **1**, **2** or **3**, or steer one lane at a time with **←** and **→**.
- **Race:** the clock runs. Each wrong flag adds 3 seconds and shows a pop-up listing what the number is divisible by. Three wrong flags in a row is a wipeout, which ends the run.
- **Practice:** no clock and no wipeout. The slope waits at each row until the student picks. With the arrow keys, press **Enter** or **↓** to confirm. The pop-up stays until the next pick.
- **Pause:** the Pause button, **Space**, or leaving the tab.

## Trails

| Trail | Numbers | Wrong answers | Seconds per row |
| --- | --- | --- | --- |
| Green circle | up to 30 | even numbers, multiples of 5 | 4.0 |
| Blue square | up to 60 | odd look-alikes such as 1, 39, 49, 51, 57 | 3.6 |
| Black diamond | up to 150 | look-alikes such as 91, 119, 133, 143 | 3.2 |
| Full mountain | all three | green → blue → black (6, 7 and 7 rows) | changes by trail |

The two wrong answers in each row are picked from the five look-alikes closest to the prime, so 51 tends to sit next to 53.

**Passing and unlocking:** finishing a single-trail race with 2 or fewer wrong flags passes that trail. Green circle, Blue square and Full mountain are open from the start. Passing Blue square unlocks Black diamond. Unlocks are kept in memory only, so they reset on every visit. The game saves nothing.

## Files

```text
index.html             Page structure
src/rules.js           Math rules: primes, divisors, trails, courses, passing, unlocking
src/game.js            How a run plays out over time (no page code)
src/main.js            Draws the run and connects the controls
src/art.js             SVG drawings: flags, trees, signs, skier
src/style.css          Layout, colours and the crash animation
assets/                Cover art for the arcade card
src/*.check.js         Rule and game-logic checks (Node's built-in test runner)
checks/                Browser checks and catalog checks
```

## Checks

The checks use Node's built-in test runner and are named `*.check.js` / `*.check.mjs`, so the repository's Vitest run (`npm test`) does not pick them up. From the repository root:

```sh
node --test games/prime-slalom/src/*.check.js                 # math rules and game logic, no browser needed
node --test games/prime-slalom/checks/catalog.check.mjs       # catalog and lockfile entries
NODE_PATH="$(npm root -g)" node --test games/prime-slalom/checks/browser.check.mjs   # needs Playwright installed globally
```

The browser checks start their own small web server. `?checks&speed=N` exposes the run to the checks and speeds up the slope. It has no effect in normal play.

## Current limits

- Built and checked without Vite. `npm test` and `npm run build` were not run for this game. The first GitHub Actions run is the first real build.
- Browser checks ran headless with Playwright, not with `agent-browser` in a visible window as `agents.md` asks.
- Unlocks reset on every visit by design.
