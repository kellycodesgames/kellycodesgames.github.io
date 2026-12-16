# Integer Shredder

A snowboard halfpipe for integers and the coordinate plane. Practice mode only for now: no clock, and each level has 10 rounds that start easy and build up.

## Level 1 · The number line

The pipe seen end-on. Zero is the middle of the floor, the left wall counts down to −10 and the right wall counts up to +10. The rider sits at one number and a trick mark glows at another. The student picks one of three moves to land on it.

- Rounds 1–3: start and target between −5 and 5, plain moves (+7, −3).
- Rounds 4–7: the whole pipe, often starting up on a wall.
- Rounds 8–10: double-sign moves, such as −(−6) and +(−3).

Wrong choices come from common slips: going the wrong way (−10 instead of +10), moving to the target number itself, or counting off by 1 or 2. A wrong move shows where it lands as a number sentence (−6 − 10 = −16), or says it went over the lip. Then the rider goes back and the student tries again.

## Level 2 · Map the pipe

The pipe seen from behind the rider, with a grid painted on the snow. x goes across the pipe and up the walls (minus is left). Past each lip the grid carries on into the **air** (x from 9 to 12, or −9 to −12), drawn as see-through panels tilted outward so they can be seen from behind. y goes along the pipe (plus is uphill, toward the viewer). The picture curves, but the math is an ordinary flat grid: x from −12 to 12, y from −8 to 8. A small flat map in the corner shows the same points, with the air shaded.

Rounds alternate:

- **Name the point:** a trick spot glows. Pick its coordinates from four choices. The wrong choices are the swapped point (when it fits on the grid) and sign slips. A wrong pick is marked on the pipe with an ✕ and a tip. In the last rounds some spots are in the air.
- **Plot your run:** set each point of a run in order, then ride it. Carve (orange cone, on the floor), take off (green ramp, up a wall), trick (gold star, in the air), land (green ring, back on the same wall, further downhill). The last rounds have two tricks, one off each wall. A point in the wrong place is refused with a tip that names the slip (swapped, sign of x, sign of y), and a trick put on the wall is caught ("Tricks happen in the air, past the lip"). Arrow keys and Enter work too.

Rounds 1–3 use small positive numbers. Rounds 4–7 use both sides, and rounds 8–10 the full grid.

## Tricks are rewards

Every right answer adds to a streak, and a miss starts it over. The streak sets the trick the rider does: straight air, Indy grab, Frontside 180, Frontside 360, Backside 540, Frontside 720, and Frontside 900 at a streak of 7 or more. The card shows the current trick and the next one. In Level 1 the rider does the trick on the jump; in Level 2 it happens at the trick spot or between take-off and landing. The summary shows the best streak.

## Code

- `src/rules.js`: math rules only (no page code). Checks: `node --test games/integer-shredder/src/*.check.js`
- `src/art.js`: drawings, including the 3D projection of the grid onto the pipe.
- `src/main.js`: rounds, controls and animation.
- `checks/browser.check.mjs`: browser checks with Playwright. From the repository root: `NODE_PATH="$(npm root -g)" node --test games/integer-shredder/checks/browser.check.mjs`

`?seed=N` makes rounds repeatable. `?checks` also turns animation off.

## Known limits

- On a phone, the grid squares are small to tap. Zooming out to fit the air made them smaller.
- Spins are drawn by squeezing the rider sideways, so they read as flat spins only.
- Not yet tested on real phones, with screen readers, or in Safari or Firefox.
- Nothing is saved between visits.
