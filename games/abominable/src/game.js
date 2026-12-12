import { VOCABULARY } from './vocabulary.js';

export const YETIS_ON_SCREEN = 2;
export const HITS_TO_DEFEAT = 3;
export const YETI_COUNT_TO_WIN = 5;
export const PLAYER_HITS_TO_LOSE = 3;
export const HITS_TO_WIN = HITS_TO_DEFEAT * YETI_COUNT_TO_WIN;
const MISS_REACTIONS = [
  { action: 'dodge', response: 'Whoosh! The yeti ducks your shot.' },
  { action: 'taunt', response: 'The yeti giggles at your wild throw.' },
  { action: 'peek', response: 'The yeti peeks around the snowbank. So close!' },
  { action: 'celebrate', response: 'The yeti does a tiny victory dance.' },
];
const HIT_REACTIONS = [
  { action: 'stagger', response: 'The yeti wobbles from the hit!' },
  { action: 'blink', response: 'The yeti blinks in surprise!' },
  { action: 'shake', response: 'The yeti shakes the snow from its fur!' },
  { action: 'hop', response: 'The yeti hops backward!' },
];
const YETI_BEHAVIORS = ['peeking', 'bouncing', 'swaying', 'guarding'];

function randomIndex(random, length) {
  return Math.min(length - 1, Math.floor(random() * length));
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomIndex(random, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function createFight({ words = VOCABULARY, random = Math.random } = {}) {
  if (!Array.isArray(words) || words.length < YETIS_ON_SCREEN * 2) {
    throw new Error('The vocabulary pool must contain enough words for unique targets.');
  }
  return {
    status: 'ready',
    hits: 0,
    accurateAnswers: 0,
    intercepted: 0,
    playerHits: 0,
    misses: 0,
    vanquished: 0,
    turn: 0,
    yetis: [],
    targets: [],
    current: null,
    wordPool: [...words],
    deck: shuffle([...words], random),
    random,
    nextYetiNumber: 1,
  };
}

function spawnYeti(game) {
  if (game.nextYetiNumber > YETI_COUNT_TO_WIN) return null;
  const occupiedSlots = new Set(game.yetis.filter(yeti => !yeti.defeated).map(yeti => yeti.slot));
  const slot = [0, 1].find(candidate => !occupiedSlots.has(candidate));
  const yeti = {
    id: `yeti-${game.nextYetiNumber}`,
    number: game.nextYetiNumber,
    slot,
    hits: 0,
    defeated: false,
    pose: randomIndex(game.random, 4),
    behavior: YETI_BEHAVIORS[randomIndex(game.random, YETI_BEHAVIORS.length)],
  };
  game.nextYetiNumber++;
  game.yetis.push(yeti);
  return yeti;
}

function nextWord(game) {
  return game.deck.shift();
}

function dealTurn(game) {
  const targetCount = YETIS_ON_SCREEN * 2;
  if (game.deck.length < targetCount) game.deck = shuffle([...game.wordPool], game.random);
  const activeYetis = game.yetis.filter(yeti => !yeti.defeated);
  for (const yeti of activeYetis) {
    yeti.behavior = YETI_BEHAVIORS[randomIndex(game.random, YETI_BEHAVIORS.length)];
  }

  const options = [
    ...activeYetis.map(yeti => ({ id: yeti.id, kind: 'yeti', yetiId: yeti.id })),
    ...activeYetis.map(yeti => ({ id: `snowball-${yeti.id}`, kind: 'snowball', yetiId: yeti.id, slot: yeti.slot })),
  ];
  const answer = nextWord(game);
  const answerIndex = randomIndex(game.random, options.length);
  game.targets = options.map((target, index) => ({
    ...target,
    word: index === answerIndex ? answer : nextWord(game),
  }));
  const correctTarget = game.targets[answerIndex];
  game.current = {
    word: answer,
    definition: answer.definition,
    correctTargetId: correctTarget.id,
    kind: correctTarget.kind,
    yetiId: correctTarget.yetiId,
  };
  game.turn++;
}

export function startFight(game) {
  if (game.status !== 'ready') return false;
  game.status = 'playing';
  for (let i = 0; i < YETIS_ON_SCREEN; i++) spawnYeti(game);
  dealTurn(game);
  return true;
}

function nextTurn(game) {
  if (game.vanquished === YETI_COUNT_TO_WIN) {
    game.status = 'won';
    game.targets = [];
    game.current = null;
    return;
  }
  dealTurn(game);
}

function incomingHit(game) {
  const throwerId = game.current.yetiId;
  const answer = game.current.word;
  game.playerHits++;
  const gameOver = game.playerHits >= PLAYER_HITS_TO_LOSE;
  if (gameOver) {
    game.status = 'lost';
    game.targets = [];
    game.current = null;
  }
  if (!gameOver) dealTurn(game);
  return {
    type: 'player-hit',
    throwerId,
    answer,
    playerHits: game.playerHits,
    gameOver,
    response: gameOver ? 'Three snowballs hit! The yetis win this round.' : 'Bonk! An incoming snowball got through!',
  };
}

export function expireThrow(game) {
  if (game.status !== 'playing') return { type: 'ignored' };
  game.misses++;
  if (game.current.kind === 'snowball') return incomingHit(game);
  const answer = game.current.word;
  dealTurn(game);
  return { type: 'passed', answer };
}

export function chooseTarget(game, targetId) {
  if (game.status !== 'playing') return { type: 'ignored' };
  const target = game.targets.find(item => item.id === targetId);
  if (!target) return { type: 'ignored' };

  if (target.id !== game.current.correctTargetId) {
    game.misses++;
    if (game.current.kind === 'snowball') {
      return incomingHit(game);
    }

    const reaction = MISS_REACTIONS[randomIndex(game.random, MISS_REACTIONS.length)];
    return {
      type: 'miss',
      targetId,
      yetiId: game.current.yetiId,
      reaction: reaction.action,
      response: reaction.response,
    };
  }

  game.accurateAnswers++;
  const yeti = game.yetis.find(item => item.id === target.yetiId);
  if (target.kind === 'snowball') {
    game.intercepted++;
    const result = {
      type: 'intercepted',
      targetId,
      throwerId: target.yetiId,
      intercepted: game.intercepted,
      response: 'Nice block! Incoming snowball intercepted.',
    };
    nextTurn(game);
    return { ...result, won: game.status === 'won' };
  }

  yeti.hits++;
  game.hits++;
  const defeated = yeti.hits === HITS_TO_DEFEAT;
  if (defeated) {
    yeti.defeated = true;
    game.vanquished++;
  }
  const reaction = HIT_REACTIONS[randomIndex(game.random, HIT_REACTIONS.length)];
  const result = {
    type: 'hit',
    targetId,
    yetiId: yeti.id,
    yetiHits: yeti.hits,
    defeated,
    reaction: defeated ? 'retreat' : reaction.action,
    response: defeated ? 'Three hits! The yeti is scampering away!' : reaction.response,
  };
  if (defeated && game.nextYetiNumber <= YETI_COUNT_TO_WIN) spawnYeti(game);
  nextTurn(game);
  return { ...result, won: game.status === 'won' };
}
