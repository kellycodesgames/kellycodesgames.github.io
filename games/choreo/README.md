# Choreo

A figure skater on a rink, seen from above, with a close-up of the skater in the corner. The student sets how far each spin turns and which way the skater starts, presses **Skate it!**, and watches spins 1–4. Then they predict which way the skater faces after spins 5, 6, 10 and one far spin (20, 50 or 100), tapping a compass. Calm practice: no clock.

**Spins**, **Twizzles** and **Jumps** are built. Pairs is shown as a "coming soon" button.

## Spin levels

Spins always turn clockwise. Each level opens when the student predicts the far spin of the level before without using **Show me**.

| Level | Turns | Compass |
|---|---|---|
| Level 1 | Quarter, half and whole turns (1/4, 1/2, 1) | N, E, S, W only |
| Level 2 | Three-quarter turns (3/4), "the long way round" | N, E, S, W only |
| Level 3 | Eighths: 1/8, 3/8, 5/8, 7/8 | All 8 directions |
| Level 4 | More than a full turn: 1¼, 1⅜, 1½, 1⅝, 1¾, 2 (the extra full turn changes nothing) | All 8 directions |

Help: two hints, then **Show me**. For far spins the hints say how often the skater faces the start again (for example every 8 spins), then that spin 50 is 6 full cycles of 8 plus 2, so it faces the same way as spin 2.

**Close-up:** shows the skater as seen from the south side of the rink (facing S = facing us, N = back to us). It turns by exactly the same amount as the rink arrow. Far spins play as one fast spin with a counter.

**Costume:** a dress (hair in a bun), or trousers and a shirt (short hair).

## Twizzles

A twizzle is one full turn on one foot while travelling. The student sets where the skater starts and how far each twizzle travels, watches twizzles 1–4 along a metre ruler, then types how far from the start line the skater is later on. Answers can be a number or working like `3 × 5 + 1`.

| Level | Program | What's asked |
|---|---|---|
| Level 1 | Starts at 0 m, 3–6 m per twizzle | Twizzles 5, 6, 10 (working shown as 3 × 5), then the rule `__ × n`, then a far twizzle |
| Level 2 | Starts at 1–5 m | Same, with working like 3 × 5 + 1 and the rule `__ × n + __` |
| Level 3 | Starts at 1–9 m, 3–9 m per twizzle | The rule first, then twizzles 5, 10 and a far one (with 4 choices built from common mistakes) |

Far twizzles (20, 50 or 100) are often past the end of the 60 m rink; the answer comes with a note like "151 m, about 2½ rinks long". The skater makes exactly one full turn per twizzle, on the rink and in the close-up.

## Jumps

Two modes, chosen with tabs at the top of the controls.

**Practice jumps.** Seven jumps in two lists: *land facing the same way* (toe loop, salchow, loop, flip, lutz: whole turns, single to quad) and *land facing the opposite way* (waltz jump ½ turn, single only; axel 1½ to 4½). Skating toward N, the five whole-turn jumps take off facing backwards (S) and the waltz jump and axel facing forwards (N); every jump lands facing S. **Preview** plays any jump. Students build a combination of 2–3 jumps, predict *same way* or *opposite way*, then watch it. Every try goes in a notebook with a running score.

**Full program.** A short program of spins and jumps, all turning clockwise. Students add the turns (in eighths) and drop the whole turns to find the final facing.

| Level | Program | Question |
|---|---|---|
| Level 1 | Spin (¼ or ½, ×1–3), a jump, another spin | Which way at the end? (N, E, S, W) |
| Level 2 | Eighth spins and two jumps (4 moves) | Which way at the end? (all 8 directions) |
| Level 3 | Like level 2 with one spin hidden | Which spin fills the gap to end facing a given way? (4 choices) |

Two hints (each move's turns, then the total with whole turns dropped), then Show me. 3 programs solved at a level open the next. After answering, the program plays: spins in the spin pose, jumps with knee bend, air and landing poses.

## Files

- `src/spins.js` – spin math: which way the skater faces, how often it repeats, levels, unlocking
- `src/round.js` – one round: set the spin, skate it, predict, hints, Show me (no page code)
- `src/art.js` – the rink from above and the close-up skater (SVG)
- `src/twizzles.js` – twizzle math: positions, levels, reading typed working, choices
- `src/twizzle-round.js` – one Twizzles round (no page code)
- `src/twizzle-ui.js` – the Twizzles controls
- `src/jumps.js`, `src/jump-round.js` – jump math and Practice jumps
- `src/program.js`, `src/program-round.js` – Full program math and rounds
- `src/jump-ui.js` – the Jumps controls (both modes)
- `src/main.js` – connects the page controls and switches moves
- `assets/choreo-cover.svg` – catalog cover, rebuilt from the game's drawing code by `node games/choreo/scripts/make-cover.mjs`

## Checks

```sh
# Logic and catalog (Node's built-in test runner; no install needed)
node --test games/choreo/src/*.check.js games/choreo/checks/catalog.check.mjs

# Browser checks (needs Playwright installed globally, like Frost's checks)
NODE_PATH="$(npm root -g)" node --test games/choreo/checks/browser.check.mjs
```

Add `?seed=3` to the page address for a repeatable far spin, and `&unlock` to open every level.

## Planned

- Pairs (one skater lifts every 4 moves, the other every 6: when do they line up?).
- "Fill in the rule" and "Write the rule" ways to play, like Frost.

## Known gaps

- On phones the close-up window hides the far end of the Twizzles ruler.
- Not yet checked: `npm test`, `npm run build`, real phones, screen readers, Safari and Firefox.
