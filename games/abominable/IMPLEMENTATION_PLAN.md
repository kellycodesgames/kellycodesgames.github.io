# Abominable! implementation status

## First playable build

- [x] Add the game as a workspace in the shared arcade; preserve Snowfall and catalog styling.
- [x] Add 150 unique, paraphrased word/definition entries and test their count, uniqueness, and selected Hunter sample vocabulary.
- [x] Animate word-bearing throws from the yetis’ hands, allow eight seconds of reading time, support pause and reduced motion, and resolve timed impacts.
- [x] Implement a definition clue and four choices per turn: two Yeti labels and two snowballs thrown by the active yetis; randomize the correct location.
- [x] Keep direct Yeti hits at three per Yeti and win after defeating all five. Correct snowball answers intercept and are tracked separately without damaging the thrower.
- [x] Add a three-hit player loss rule when the answer is on an incoming snowball and the player misses, plus replay and progress displays.
- [x] Use responsive white/ice-blue arena artwork, a bottom definition bar, and original shaggy humanoid yeti sprites.
- [x] Add varied Yeti idle behaviors and miss/hit reactions. Respect reduced motion, provide focusable labeled controls and live feedback, and cover game rules and UI with automated tests.

## Redesign: one yeti, one rule

Playtest feedback said the first build was confusing. The answer could be on a yeti (hit it) or on an incoming snowball (block it), a wrong pick cost nothing in one case and a hit in the other, blocks did not count toward winning, and the screen showed five counters.

- [x] One yeti at a time; each clue has four word choices directly under it, numbered 1–4 left to right.
- [x] Right word hits the yeti (three hits per yeti, five yetis to win). Wrong word or timeout: the yeti's snowball splats the player (three hearts).
- [x] After every answer, show the right word with its meaning before the next clue.
- [x] One progress display (Yeti n of 5 with three hit dots), hearts, and a timer bar. Removed blocking, the second yeti, and words on snowballs.
- [x] Word choices are clickable as soon as the clue appears (the old flying word snowballs ignored clicks until they landed).
- [x] The yeti stands on the snow (no hovering idle bob) and holds a snowball in its throwing hand.
- [x] Hits land on one of six random spots (never the same spot twice on one yeti), with a burst, a flinch away from the hit, and a clump of snow that stays on the yeti until it runs off.
- [x] The player's snowball follows a smooth throwing arc (a parabola) to its spot, which is chosen before the throw; `src/arc.test.js` checks it never turns sharply.

## Review and follow-up

- [ ] Gather playtest feedback on target layout, word-label legibility, snowball threat clarity, Yeti reactions, and definition difficulty before further tuning.
- [x] Verify 390×844 mobile and 1440×900 desktop layouts, plus full win, loss, and replay flows in a browser.
- [ ] Consider further vocabulary-review tooling (e.g. confusing distractor quality) after the first playtest.
