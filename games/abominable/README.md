# Abominable!

A vocabulary snowball-fight prototype in the Snowday Arcade. One yeti, one rule: a yeti winds up to throw while you read a clue and pick the matching word from four choices.

## Play

From the repository root, run `just dev` and open http://127.0.0.1:5173/games/abominable/.

- Select **Start snowball fight**.
- Read the clue and pick the matching word from the four word snowballs. Click or tap a word, or use keys **1–4** (left to right).
- **Right word:** your snowball arcs onto the yeti at a random spot (head, a shoulder, the belly, or a side), the yeti flinches away from it, and a clump of snow stays stuck there, so you can count your hits on the yeti itself. Each yeti is hit in three different spots; three hits send it running, and the next yeti steps in clean. Beat five yetis (15 right answers) to win.
- **Wrong word, or too slow:** the yeti's snowball splats you and you lose one of three hearts. Three splats end the round.
- After every answer, the right word lights up with its meaning for a moment before the next clue.
- Each clue has 8 seconds, shown by the bar at the top and the countdown beside the clue. The yeti holds a snowball and raises its throwing arm as time runs down; it stands still apart from a slow breath and its reactions. The clock waits while an answer's result is on screen.
- Pause freezes the clock and the choices; leaving the tab pauses automatically. The game honors reduced-motion preferences. No sound or student data is saved.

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
