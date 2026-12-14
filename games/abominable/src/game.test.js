import { describe, expect, it } from 'vitest';
import { createFight, startFight, chooseWord, expireThrow, nextTurn, CHOICES, HITS_TO_DEFEAT, YETI_COUNT_TO_WIN, HEARTS, HIT_SPOTS } from './game.js';

function start(random = () => 0.37) {
  const game = createFight({ random });
  startFight(game);
  return game;
}
const rightIndex = game => game.current.answerIndex;
const wrongIndex = game => (game.current.answerIndex + 1) % CHOICES;
function answer(game, right = true) {
  const result = chooseWord(game, right ? rightIndex(game) : wrongIndex(game));
  if (game.status === 'playing') nextTurn(game);
  return result;
}

describe('Abominable: one yeti, one rule', () => {
  it('fights one yeti at a time, with a clue and four different word choices', () => {
    const game = start();
    expect(game.status).toBe('playing');
    expect(game.yeti.number).toBe(1);
    expect(game.yeti.hits).toBe(0);
    expect(game.hearts).toBe(HEARTS);
    expect(game.choices).toHaveLength(4);
    expect(new Set(game.choices.map(word => word.id)).size).toBe(4);
    expect(game.choices[game.current.answerIndex]).toBe(game.current.word);
    expect(game.current.definition).toBe(game.current.word.definition);
  });

  it('places the answer at any of the four spots', () => {
    const spots = [0, 0.3, 0.6, 0.9].map(value => start(() => value).current.answerIndex);
    expect(new Set(spots).size).toBe(4);
  });

  it('a right word hits the yeti; the next clue comes only after nextTurn', () => {
    const game = start();
    const word = game.current.word;
    const result = chooseWord(game, rightIndex(game));
    expect(result).toMatchObject({ type: 'hit', answer: word, yetiHits: 1, defeated: false, won: false });
    expect(game.yeti.hits).toBe(1);
    expect(game.hits).toBe(1);
    expect(game.hearts).toBe(HEARTS);
    expect(chooseWord(game, 0).type).toBe('ignored'); // one answer per clue
    nextTurn(game);
    expect(game.current.word.id).not.toBe(word.id);
    expect(game.turn).toBe(2);
  });

  it('a wrong word splats the player and names the right word', () => {
    const game = start();
    const word = game.current.word;
    const chosen = game.choices[wrongIndex(game)];
    const result = chooseWord(game, wrongIndex(game));
    expect(result).toMatchObject({ type: 'splat', answer: word, chosen, hearts: HEARTS - 1, gameOver: false, timedOut: false });
    expect(game.hearts).toBe(HEARTS - 1);
    expect(game.yeti.hits).toBe(0);
    expect(game.splats).toBe(1);
  });

  it('running out of time splats the player the same way', () => {
    const game = start();
    const word = game.current.word;
    const result = expireThrow(game);
    expect(result).toMatchObject({ type: 'splat', answer: word, chosen: null, hearts: HEARTS - 1, timedOut: true });
    expect(expireThrow(game).type).toBe('ignored'); // already answered
  });

  it('three hits send a yeti off and bring in the next one', () => {
    const game = start();
    let result;
    for (let i = 0; i < HITS_TO_DEFEAT; i++) result = answer(game);
    expect(result).toMatchObject({ type: 'hit', yetiHits: 3, defeated: true, yetiNumber: 1, won: false });
    expect(game.yeti.number).toBe(2);
    expect(game.yeti.hits).toBe(0);
    expect(game.defeated).toBe(1);
  });

  it('wins after five yetis (15 right answers), even with a splat along the way', () => {
    const game = start();
    answer(game, false);
    let result;
    for (let i = 0; i < HITS_TO_DEFEAT * YETI_COUNT_TO_WIN; i++) result = answer(game);
    expect(result.won).toBe(true);
    expect(game.status).toBe('won');
    expect(game.defeated).toBe(5);
    expect(game.hits).toBe(15);
    expect(chooseWord(game, 0).type).toBe('ignored');
  });

  it('loses after three splats', () => {
    const game = start();
    let result;
    for (let i = 0; i < HEARTS; i++) result = answer(game, false);
    expect(result.gameOver).toBe(true);
    expect(game.status).toBe('lost');
    expect(game.hearts).toBe(0);
    expect(chooseWord(game, 0).type).toBe('ignored');
    expect(expireThrow(game).type).toBe('ignored');
  });

  it('ignores choices before the round starts and out-of-range spots', () => {
    const game = createFight();
    expect(chooseWord(game, 0).type).toBe('ignored');
    startFight(game);
    expect(chooseWord(game, 7).type).toBe('ignored');
    expect(chooseWord(game, -1).type).toBe('ignored');
  });

  it('does not repeat a word within a clue set, and reshuffles when the deck runs low', () => {
    const words = Array.from({ length: 6 }, (_, i) => ({ id: `w${i}`, word: `w${i}`, definition: `d${i}` }));
    const game = createFight({ words, random: () => 0.5 });
    startFight(game);
    for (let i = 0; i < 10; i++) {
      expect(new Set(game.choices.map(w => w.id)).size).toBe(4);
      answer(game);
    }
  });

  it('each hit lands on one of six spots, and the yeti keeps a record of where it was hit', () => {
    expect(HIT_SPOTS).toEqual(['head', 'left-shoulder', 'right-shoulder', 'belly', 'left-side', 'right-side']);
    const game = start();
    const result = answer(game);
    expect(HIT_SPOTS).toContain(result.spot);
    expect(game.yeti.marks).toEqual([result.spot]);
    answer(game, false); // a splat leaves no mark
    expect(game.yeti.marks).toHaveLength(1);
  });

  it('one yeti never gets hit twice in the same spot, and the next yeti starts clean', () => {
    for (const value of [0, 0.2, 0.5, 0.8, 0.99]) {
      const game = start(() => value);
      const spots = [answer(game).spot, answer(game).spot, answer(game).spot];
      expect(new Set(spots).size).toBe(3);
      expect(game.yeti.number).toBe(2);
      expect(game.yeti.marks).toEqual([]);
    }
  });

  it('the spot is picked at random, so hits land in different places', () => {
    let seed = 7;
    const game = start(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
    const firstSpots = new Set();
    for (let yeti = 0; yeti < 5; yeti++) {
      firstSpots.add(answer(game).spot);
      answer(game); if (game.status === 'playing') answer(game);
    }
    expect(firstSpots.size).toBeGreaterThan(1);
  });
});
