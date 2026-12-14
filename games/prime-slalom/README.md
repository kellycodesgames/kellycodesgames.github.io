# Prime Slalom

A giant-slalom ski race for number fluency. Rows of three numbered flags come down the slope. Exactly one flag in each row is the right answer: a **prime number**, or a **multiple of the chosen divisor** (2 to 11). Students carve around that flag.

## How to play

- **Pick a flag:** tap or click it, press **1**, **2** or **3**, or steer one lane at a time with **←** and **→**. The skier carves a smooth curve timed to arrive beside the flag; a pick made in the last fraction of a second may not make it.
- **Race:** the clock runs. Each wrong flag adds 3 seconds and shows a pop-up (for primes, what the number is divisible by; for divisibility, the division with its remainder). Three wrong flags in a row is a wipeout, which ends the run.
- **Streak speed (races):** every 3 right in a row makes the slope 10% faster, up to 50% faster. Each miss slows it by 10%, never below the level's normal speed.
- **Practice:** no clock, no wipeout and steady speed. The slope waits at each row until the student picks. With the arrow keys, press **Enter** or **↓** to confirm. The pop-up stays until the next pick.
- **Pause:** the Pause button, **Space**, or leaving the tab.

## Levels

Levels use US ski-sign names. One ladder covers the whole game: **Easiest** and **More difficult** are open from the start; passing any More difficult race unlocks **Black diamond**; passing any Black diamond race unlocks **Double black diamond**. Passing means finishing a race with 2 or fewer wrong flags. Unlocks are kept in memory only, so they reset on every visit. The game saves nothing.

**Primes** (the student picks the level):

| Level | Numbers | Wrong answers | Seconds per row |
| --- | --- | --- | --- |
| Easiest | up to 30 | even numbers, multiples of 5 | 4.0 |
| More difficult | up to 60 | odd look-alikes such as 1, 39, 49, 51, 57 | 3.6 |
| Black diamond | up to 150 | look-alikes such as 91, 119, 133, 143 | 3.2 |
| Full mountain | all three | Easiest → More difficult → Black diamond (6, 7 and 7 rows) | changes by level |

**Divisibility** (the divisor sets the level, by how hard its rule is to check):

| Level | Divisors | Numbers | Seconds per row |
| --- | --- | --- | --- |
| Easiest | ÷2, ÷5, ÷10 | 10 to 100 (÷5 to 175, ÷10 to 350) | 4.0 |
| More difficult | ÷3, ÷9, ÷4 | 10 to 150 (÷9 to 315) | 3.6 |
| Black diamond | ÷6, ÷8 | 10 to 210 (÷8 to 280) | 3.2 |
| Double black diamond | ÷7, ÷11 | 10 to 245 (÷11 to 385) | 3.2 |

Each divisibility run gets harder as it goes. Multiples are sorted into three bands (examples for ÷3):

- **Easy:** the times table up to 10 × the divisor (12, 21, 30), round multiples of 10 × the divisor (60, 90, 120), and double digits (33, 66, 99).
- **Medium:** up to 25 × the divisor (45, 51, 54, 72).
- **Hard:** larger numbers (87, 111, 132, 147).

| Gates | Easy | Medium | Hard |
| --- | --- | --- | --- |
| 1–5 | 100% | – | – |
| 6–10 | 40% | 60% | – |
| 11–15 | 20% | 50% | 30% |
| 16–20 | 15% | 40% | 45% |

A run never repeats a correct number; if a band runs out, that gate borrows from the nearest band.

Wrong answers are chosen to look right (for ÷4, even numbers that are not multiples of 4; for ÷9, multiples of 3; for ÷8, multiples of 4; for ÷6, numbers divisible by 2 or 3 but not both), and the two wrong answers in each row are picked from the five look-alikes closest to the right one, so 51 tends to sit next to 53 and 34 next to 36. A wrong flag in a divisibility run also shows that divisor's rule as a tip.

## Files

```text
index.html             Page structure
src/rules.js           Math rules: primes, divisibility, levels, courses, passing, unlocking
src/game.js            How a run plays out over time: carving, streak speed, scoring (no page code)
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
