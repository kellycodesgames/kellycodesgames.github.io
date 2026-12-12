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

## Review and follow-up

- [ ] Gather playtest feedback on target layout, word-label legibility, snowball threat clarity, Yeti reactions, and definition difficulty before further tuning.
- [x] Verify 390×844 mobile and 1440×900 desktop layouts, plus full win, loss, and replay flows in a browser.
- [ ] Consider further vocabulary-review tooling (e.g. confusing distractor quality) after the first playtest.
