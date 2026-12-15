# Frost

(Folder and web address: `frost-patterns`.) Students make a number pattern, watch it appear in a frosty palace window, then predict terms: the next two, a jump ahead, and a far jump (for example the 50th term). Calm practice: no clock.

## Kinds of pattern

| Kind | Picture | Rule |
|---|---|---|
| Adding | Icicles hanging from the ceiling | term n = 7n − 3 |
| Repeating | Hanging crystals tinted by their spot, plus a crystal ring | 142857 repeats every 6 terms |
| Squares | Frost crystals on the glass; the newest L-shaped layer glows; extras in mint | term n = (n + 2)² + 3 |
| Triangles | Star snowflakes in rows; the newest row glows; a hint shows two copies making a rectangle | term n = (n + 2)(n + 3) ÷ 2 + 2 |
| Expanding | Frost spreading from a center crystal; every tip splits into 2 or 3 | term n = 3 × 2^(n − 1) |

Each kind has three ways to make a pattern, unlocked in order for that kind:

1. **Make your own** – the student sets the numbers and sees the rule (adding rules can have nothing added, like term n = 4n).
2. **Fill in the rule** – the game shows a pattern; the student fills in the blanks.
3. **Write the rule** – the student types the whole rule. Any equal form counts (for squares, `(n+2)^2+3` and `n² + 4n + 7` both work).

Predictions: the next two terms, a jump to term 10, then a far jump to term 20, 50 or 100 (Squares and Triangles: 20 or 30; Expanding: 12 or 15, answered as just the power, e.g. term 12 = 3 × 2^□ → 11). After two hints, **Show me** gives the answer and the working; a far jump that was shown offers a fresh pattern and does not unlock the next mode. The first game-made pattern of each kind uses small, friendly numbers.

Repeating patterns made by the game come from fraction decimals (1/7, 3/7, 7/11, …), ones digits of powers (3¹, 3², …) and repeating words. The pattern problems in the Study Desk Hunter bank (HM008, HM019, HM059, HM078, HM085, HM105, HM117) were used as test cases.

## Files

- `src/forge.js` – making patterns, checking rules and predictions, hints, unlocking (no page code)
- `src/expr.js` – reads typed rules that use n
- `src/rules.js` – shared math helpers
- `src/art.js` – the window, icicles, crystals and frost drawings (SVG)
- `src/main.js` – connects the page controls
- `assets/frost-patterns-cover.svg` – catalog cover, made from the game's own drawing code

## Checks

```sh
# Logic (Node's built-in test runner; no install needed)
node --test games/frost-patterns/src/*.check.js

# Browser checks (needs Playwright installed globally, like Prime Slalom's checks)
NODE_PATH="$(npm root -g)" node --test games/frost-patterns/checks/browser.check.mjs
```

The browser checks run hidden. Add `?checks&seed=4` to the page address for repeatable patterns, and `&unlock` to open every mode.

## Known gaps

- Squares made with big settings have small crystals; only the latest figures are shown.
- Not yet checked: `npm test`, `npm run build`, the repository's visible `agent-browser` check, real phones, screen readers, Safari and Firefox.
