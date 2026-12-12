import { describe, expect, it } from 'vitest';
import { createFight, startFight, chooseTarget, HITS_TO_DEFEAT, HITS_TO_WIN, PLAYER_HITS_TO_LOSE } from './game.js';

function start(random = () => 0.37) {
  const game = createFight({ random });
  startFight(game);
  return game;
}

function hitCorrectTarget(game) {
  const target = game.targets.find(item => item.id === game.current.correctTargetId);
  return chooseTarget(game, target.id);
}

describe('Abominable vocabulary snowball rules', () => {
  it('shows two Yeti words and two incoming snowball words with one correct answer', () => {
    const game = start();
    expect(game.status).toBe('playing');
    expect(game.yetis.filter(yeti => !yeti.defeated)).toHaveLength(2);
    expect(game.targets.filter(target => target.kind === 'yeti')).toHaveLength(2);
    expect(game.targets.filter(target => target.kind === 'snowball')).toHaveLength(2);
    expect(new Set(game.targets.map(target => target.id)).size).toBe(4);
    expect(game.targets.filter(target => target.word.id === game.current.word.id)).toHaveLength(1);
    expect(game.current.definition).toBe(game.current.word.definition);
  });

  it('randomly places the answer on either Yeti or either incoming snowball', () => {
    const placements = [0, 0.25, 0.5, 0.75].map(value => {
      const game = start(() => value);
      return game.targets.find(target => target.id === game.current.correctTargetId);
    });
    expect(placements.map(target => target.kind)).toEqual(['yeti', 'yeti', 'snowball', 'snowball']);
    expect(new Set(placements.map(target => target.id)).size).toBe(4);
  });

  it('a wrong answer when the word is on a Yeti triggers a varied reaction but no player hit', () => {
    const game = start(() => 0.25);
    const definition = game.current.definition;
    const wrong = game.targets.find(target => target.id !== game.current.correctTargetId);
    const result = chooseTarget(game, wrong.id);
    expect(result.type).toBe('miss');
    expect(result.response).toBeTruthy();
    expect(result.yetiId).toBe(game.current.yetiId);
    expect(game.hits).toBe(0);
    expect(game.playerHits).toBe(0);
    expect(game.misses).toBe(1);
    expect(game.current.definition).toBe(definition);
  });

  it('intercepts a correctly identified snowball without damaging its thrower', () => {
    const game = start(() => 0.99);
    const thrower = game.current.yetiId;
    const result = hitCorrectTarget(game);
    expect(result.type).toBe('intercepted');
    expect(game.intercepted).toBe(1);
    expect(game.accurateAnswers).toBe(1);
    expect(game.hits).toBe(0);
    expect(game.yetis.find(yeti => yeti.id === thrower).hits).toBe(0);
    expect(game.turn).toBe(2);
  });

  it('ends the round after three incoming snowballs hit the player', () => {
    const game = start(() => 0.99);
    for (let hit = 1; hit <= PLAYER_HITS_TO_LOSE; hit++) {
      const previousWord = game.current.word;
      const wrong = game.targets.find(target => target.id !== game.current.correctTargetId);
      const result = chooseTarget(game, wrong.id);
      expect(result.type).toBe('player-hit');
      expect(result.answer).toBe(previousWord);
      expect(result.playerHits).toBe(hit);
      expect(result.gameOver).toBe(hit === PLAYER_HITS_TO_LOSE);
      if (hit < PLAYER_HITS_TO_LOSE) expect(game.current.word.id).not.toBe(previousWord.id);
    }
    expect(game.status).toBe('lost');
    expect(game.current).toBeNull();
    expect(game.targets).toHaveLength(0);
    expect(chooseTarget(game, 'yeti-1').type).toBe('ignored');
  });

  it('keeps three direct hits as the Yeti defeat rule and brings in a replacement', () => {
    const game = start(() => 0);
    let result;
    for (let hit = 0; hit < HITS_TO_DEFEAT; hit++) result = hitCorrectTarget(game);
    expect(game.hits).toBe(3);
    expect(result.defeated).toBe(true);
    expect(game.yetis.find(yeti => yeti.id === result.yetiId).defeated).toBe(true);
    expect(game.yetis.filter(yeti => !yeti.defeated)).toHaveLength(2);
    expect(game.yetis).toHaveLength(3);
  });

  it('wins after defeating all five Yetis, independently of snowballs intercepted', () => {
    const game = start(() => 0);
    for (let hit = 0; hit < HITS_TO_WIN; hit++) hitCorrectTarget(game);
    expect(game.status).toBe('won');
    expect(game.hits).toBe(15);
    expect(game.accurateAnswers).toBe(15);
    expect(game.yetis).toHaveLength(5);
    expect(game.yetis.every(yeti => yeti.defeated)).toBe(true);
    expect(chooseTarget(game, game.targets[0]?.id).type).toBe('ignored');
  });

  it('ignores unknown targets and actions before the round starts', () => {
    const game = createFight();
    expect(chooseTarget(game, 'unknown').type).toBe('ignored');
    startFight(game);
    expect(chooseTarget(game, 'unknown').type).toBe('ignored');
  });
});
