import { VOCABULARY } from './vocabulary.js';

// One yeti, one rule: each clue has four word choices. The right word hits the yeti;
// a wrong word, or running out of time, lets the yeti's snowball splat the player.
export const CHOICES = 4;
export const HITS_TO_DEFEAT = 3;
export const YETI_COUNT_TO_WIN = 5;
export const HEARTS = 3;
export const HITS_TO_WIN = HITS_TO_DEFEAT * YETI_COUNT_TO_WIN;

// Where a hit can land on the yeti. Each yeti is hit in three different spots.
export const HIT_SPOTS = ['head', 'left-shoulder', 'right-shoulder', 'belly', 'left-side', 'right-side'];
const SPOT_RESPONSES = {
  head: 'Bonk! Right on the head!',
  'left-shoulder': 'Smack on the shoulder!',
  'right-shoulder': 'Smack on the shoulder!',
  belly: 'Oof! Right in the belly!',
  'left-side': 'Thwump! Right in the side!',
  'right-side': 'Thwump! Right in the side!',
};
const SPLAT_REACTIONS = [
  { action: 'gloat', response: 'The yeti giggles.' },
  { action: 'jump', response: 'The yeti jumps for joy.' },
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
  if (!Array.isArray(words) || words.length < CHOICES) {
    throw new Error('The vocabulary pool must contain enough words for four choices.');
  }
  return {
    status: 'ready',
    hits: 0,
    splats: 0,
    hearts: HEARTS,
    defeated: 0,
    turn: 0,
    yeti: null,
    choices: [],
    current: null,
    answered: false,
    wordPool: [...words],
    deck: shuffle([...words], random),
    random,
  };
}

function newYeti(game, number) {
  game.yeti = {
    number,
    hits: 0,
    marks: [],
    pose: randomIndex(game.random, 4),
    behavior: YETI_BEHAVIORS[randomIndex(game.random, YETI_BEHAVIORS.length)],
  };
}

function dealTurn(game) {
  if (game.deck.length < CHOICES) game.deck = shuffle([...game.wordPool], game.random);
  game.choices = game.deck.splice(0, CHOICES);
  const answerIndex = randomIndex(game.random, CHOICES);
  const word = game.choices[answerIndex];
  game.current = { word, definition: word.definition, answerIndex };
  game.answered = false;
  game.turn++;
}

export function startFight(game) {
  if (game.status !== 'ready') return false;
  game.status = 'playing';
  newYeti(game, 1);
  dealTurn(game);
  return true;
}

// After a clue is answered, the screen shows the result; nextTurn brings the next clue (and yeti).
export function nextTurn(game) {
  if (game.status !== 'playing' || !game.answered) return false;
  if (game.yeti.hits === HITS_TO_DEFEAT) newYeti(game, game.yeti.number + 1);
  dealTurn(game);
  return true;
}

function splat(game, chosen, timedOut) {
  game.answered = true;
  game.splats++;
  game.hearts--;
  const gameOver = game.hearts === 0;
  if (gameOver) game.status = 'lost';
  const reaction = SPLAT_REACTIONS[randomIndex(game.random, SPLAT_REACTIONS.length)];
  return { type: 'splat', answer: game.current.word, chosen, timedOut, hearts: game.hearts, gameOver, reaction: reaction.action, response: reaction.response };
}

export function expireThrow(game) {
  if (game.status !== 'playing' || game.answered) return { type: 'ignored' };
  return splat(game, null, true);
}

export function chooseWord(game, index) {
  if (game.status !== 'playing' || game.answered || !(index >= 0 && index < game.choices.length)) return { type: 'ignored' };
  const chosen = game.choices[index];
  if (index !== game.current.answerIndex) return splat(game, chosen, false);
  game.answered = true;
  game.hits++;
  game.yeti.hits++;
  const defeated = game.yeti.hits === HITS_TO_DEFEAT;
  if (defeated) game.defeated++;
  const won = game.defeated === YETI_COUNT_TO_WIN;
  if (won) game.status = 'won';
  const open = HIT_SPOTS.filter(spot => !game.yeti.marks.includes(spot));
  const spot = open[randomIndex(game.random, open.length)];
  game.yeti.marks.push(spot);
  return {
    type: 'hit',
    answer: game.current.word,
    yetiNumber: game.yeti.number,
    yetiHits: game.yeti.hits,
    spot,
    defeated,
    won,
    response: defeated ? 'Three hits! The yeti runs off!' : SPOT_RESPONSES[spot],
  };
}
