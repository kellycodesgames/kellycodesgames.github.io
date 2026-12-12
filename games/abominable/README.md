# Abominable!

A vocabulary snowball-fight prototype in the Snowday Arcade. Choose the word that matches the definition in the packed-snow wall. Each turn has two Yeti word targets and two incoming snowballs; the answer is randomly placed on any one of the four.

## Play

From the repository root, run `just dev` and open http://127.0.0.1:5173/games/abominable/.

- Select **Start snowball fight**.
- Match the definition in the bottom snow-wall panel to a word on a Yeti or its incoming snowball.
- Click or tap a word, or use keys **1–4**. Correct Yeti hits count toward that Yeti’s three-hit retreat; another Yeti takes its place.
- A correct snowball answer intercepts it but does not damage its thrower. Interceptions are tracked separately.
- Defeat all five Yetis (15 direct hits) to win. If the answer is on an incoming snowball and you choose incorrectly, it hits you; three hits end the round.
- The eight-second timer starts once the incoming words are readable. If time runs out, the matching snowball hits you; if the answer was on a yeti, both balls miss and the next clue appears. Pause freezes the throw and timer; leaving the tab pauses automatically. Yetis vary their idle movements and dodge, tease, stumble, blink, shake, and hop in response to play. No sound or student data is saved.
- Use **Play again** after a win. The game honors reduced-motion preferences.

## Vocabulary

`src/vocabulary.js` contains 150 distinct word/definition pairs. The initial set includes words explicitly tested in Hunter’s published sample entrance exams; the rest are a curated, paraphrased extension inspired by SAT/PSAT-level vocabulary resources. This is not an official Hunter or College Board word list, and the exam questions themselves are not reproduced. Definitions are short practice glosses; some words have other meanings in different contexts.

See `RESEARCH.md` for the visual reference and source links. `src/vocabulary.test.js` checks the 150-entry count, uniqueness, and required Hunter/sample terms.

## Development checks

```sh
npm test --workspace @kelly-games/abominable
npm run test:catalog
npm run build
```

The game rules are separate from its DOM in `src/game.js`; interface code and styles are in `src/ui.js` and `src/style.css`.
