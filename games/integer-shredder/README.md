# Integer Shredder

A snowboard halfpipe for integers and the coordinate plane. Three levels: two calm practice levels of 10 rounds each, and a timed race.

## Level 1 · The number line

The pipe seen end-on. Zero is the middle of the floor, the left wall counts down to −10 and the right wall counts up to +10. The rider sits at one number and a target glows at another. The student picks one of three moves to get there, and the rider slides along the snow.

- Rounds 1–3: start and target between −5 and 5, plain moves (+7, −3).
- Rounds 4–7: the whole pipe, often starting up on a wall.
- Rounds 8–10: double-sign moves, such as −(−6) and +(−3).

Wrong choices come from common slips: going the wrong way, moving to the target number itself, or counting off by 1 or 2. A wrong move shows where it goes as a number sentence (−6 − 10 = −16), or rides up over the lip and drops back in. Then the rider slides back and the student tries again. A right move slides to the target, then rides up the nearer wall to do a trick in the air above the lip.

## The pipe as a coordinate grid (Level 2 and the race)

The pipe seen from the bottom, looking uphill, with a grid painted on the snow. The rider comes toward the viewer.

- x goes across the pipe: floor from −2 to 2, walls up to the lips at ±6, and **air** from 7 to 10 on each side (see-through panels past each lip, tilted outward so they can be seen). Minus is left.
- y goes along the pipe from −20 to 20. Plus is up the screen, which is also uphill. Riders drop in at the top (y = 20) and ride down to the finish (y = −20), so going downhill means y goes down.
- The camera slides along the pipe so the spot being asked about is always in view. Past the finish there is a short run-out, and a red FINISH arch spans the pipe at y = −20.
- Trick stars float a little above their point on the air grid, with a dotted line down to the point. On a trick the rider leans up the wall, leaves the lip in an arc through the star (with a shadow on the air grid below) and lands back on the wall.

## Level 2 · Map the pipe

Name the point, with no clock. A flag glows on the snow, or a star glows in the air. Pick its coordinates from four choices. The wrong choices are the swapped point (when it fits), sign slips and near misses, and a wrong pick is marked with an ✕ and a tip. Stars in the air (only in the last rounds) earn a trick: the rider comes up the wall, flies through the star and lands back on the wall. Flags on the snow get "Spot on!", with no trick.

Rounds 1–3 use x and y from 1 to 5. Rounds 4–7 use x up to ±6 and y up to ±10, and rounds 8–10 the full grid.

## Level 3 · Race

12 spots from the top of the pipe to the bottom. The first spot is the drop-in, on the lip at the top of one wall, for example (−6, 20). Naming it starts the clock. After that, the rider rides wall to wall: a flag to carve on the floor, then a trick star in the air off the far wall, then a flag, then a star off the other wall, and so on to the finish flag at y = −20. The rider only ever goes downhill.

- Spots 1–6 have four choices. Spots 7–12 are typed (x and y boxes; a typo like "abc" is caught and doesn't count as wrong).
- **Speed** (Cruising, Quick, Fast, Flying, Shredding): a right answer on the first try within 4 seconds speeds up, within 10 seconds holds, slower drops one speed. A wrong answer drops two speeds. Faster speeds ride between spots faster.
- A trick star answered right on the first try earns the streak's trick. A miss skips the trick: the rider rides along the wall instead.
- The summary shows the time, first-try count, top speed and best streak.

## Reactions

After every answer the rider says something in a speech bubble, with a short sound made in the browser (no sound files): a rising chime and "Gnarly!", "Stoked!", "Rad!", "Sick!", "Shredded it!" or "Stomped it!" for a right answer; a low thud and "Biffed!", "Bailed!", "Wipeout!", "Oof!" or "Yard sale!" for a wrong one (never the same phrase twice in a row). In Level 1 the rider also wobbles where a wrong move lands. The **Sound** button on the card turns sound on and off, and the choice is remembered in that browser.

## Tricks are rewards

Every first-try right answer adds to a streak, and a miss starts it over. The streak sets the trick: straight air, Indy grab, Frontside 180, Frontside 360, Backside 540, Frontside 720, and Frontside 900 at a streak of 7 or more. Tricks only happen in the air, above a lip.

## Code

- `src/rules.js`: math rules only (no page code). Checks: `node --test games/integer-shredder/src/*.check.js`
- `src/art.js`: drawings, including the 3D view of the grid on the pipe from the bottom.
- `src/main.js`: rounds, controls and animation.
- `checks/browser.check.mjs`: browser checks with Playwright. From the repository root: `NODE_PATH="$(npm root -g)" node --test games/integer-shredder/checks/browser.check.mjs`

`?seed=N` makes rounds repeatable. `?checks` also turns animation off.

## Known limits

- Spots near the top of the pipe look small, because they are far from the camera.
- Spins are drawn by squeezing the rider sideways, so they read as flat spins only.
- Not yet tested on real phones, with screen readers, or in Safari or Firefox.
- Nothing is saved between visits.
