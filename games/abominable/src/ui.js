import { createFight, startFight, chooseWord, expireThrow, nextTurn, HEARTS, YETI_COUNT_TO_WIN } from './game.js';
import { makeYeti, windUp, release, spotPoint, addSnowMark, RESPONSE } from './motion.js';
import { arcPath } from './arc.js';

// How long the result stays on screen before the next clue.
const HIT_PAUSE = 1100;
const RETREAT_PAUSE = 1600;
const SPLAT_PAUSE = 2000;
// How the yeti flinches, depending on where the snowball hit it.
const FLINCH = { head: 'duck', belly: 'oof', 'left-shoulder': 'recoil-right', 'left-side': 'recoil-right', 'right-shoulder': 'recoil-left', 'right-side': 'recoil-left' };

export function mountAbominable(root, { random = Math.random } = {}) {
  const $ = selector => root.querySelector(selector);
  const intro = $('#intro');
  const fight = $('#fight');
  const scene = $('#fight-scene');
  const stage = $('#yeti-stage');
  const projectiles = $('#projectiles');
  const feedback = $('#fight-feedback');
  const victory = $('#victory-panel');
  const gameOver = $('#game-over-panel');
  const clock = $('#throw-clock');
  const fill = $('#throw-timer-fill');
  const pause = $('#pause-fight');
  const choicesBox = $('#choices');
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const still = () => Boolean(media?.matches);

  let game = createFight({ random });
  let yetiNode = null;
  let shownYeti = 0;
  let paused = false;
  let timing = false;
  let disposed = false;
  let frame, last, elapsed = 0, resultTimer;

  const meaning = word => `${word.word} means “${word.definition.replace(/\.$/, '')}.”`;

  function updateHud() {
    const yeti = game.yeti;
    $('#yeti-number').textContent = String(yeti?.number ?? 1);
    [...$('#yeti-dots').children].forEach((dot, i) => dot.classList.toggle('landed', i < (yeti?.hits ?? 0)));
    const hearts = $('#hearts');
    [...hearts.children].forEach((heart, i) => heart.classList.toggle('full', i < game.hearts));
    hearts.setAttribute('aria-label', `${game.hearts} of ${HEARTS} hearts left`);
  }

  function showClock(remaining) {
    clock.textContent = `${Math.max(0, Math.ceil(remaining / 1000))}s`;
    clock.classList.toggle('urgent', remaining <= 3000);
    if (fill) fill.style.transform = `scaleX(${Math.max(0, remaining / RESPONSE)})`;
  }

  function stopClock() {
    timing = false;
    cancelAnimationFrame(frame);
  }

  function tick(now) {
    if (disposed || paused || !timing) return;
    elapsed += Math.max(0, now - last);
    last = now;
    const remaining = RESPONSE - elapsed;
    showClock(remaining);
    if (yetiNode && !still()) windUp(yetiNode, elapsed / RESPONSE);
    if (remaining <= 0) resolve(expireThrow(game), null);
    else frame = requestAnimationFrame(tick);
  }

  function renderYeti() {
    if (shownYeti === game.yeti.number && yetiNode) return;
    const yeti = game.yeti;
    const wrapper = document.createElement('div');
    wrapper.className = `yeti-slot pose-${yeti.pose} behavior-${yeti.behavior}${shownYeti ? ' arriving' : ''}`;
    wrapper.append(makeYeti(0));
    stage.replaceChildren(wrapper);
    yetiNode = wrapper;
    shownYeti = yeti.number;
  }

  function renderTurn() {
    renderYeti();
    updateHud();
    $('#definition').textContent = game.current.definition;
    choicesBox.replaceChildren(...game.choices.map((word, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice';
      button.dataset.choice = String(i);
      button.dataset.key = String(i + 1);
      button.setAttribute('aria-keyshortcuts', String(i + 1));
      button.innerHTML = `<span class="choice-word"></span><span class="choice-key" aria-hidden="true">${i + 1}</span>`;
      button.querySelector('.choice-word').textContent = word.word;
      return button;
    }));
    yetiNode?.querySelector('.held-ball')?.classList.remove('thrown'); // a fresh snowball for each clue
    elapsed = 0;
    showClock(RESPONSE);
    if (yetiNode && !still()) windUp(yetiNode, 0);
    pause.disabled = false;
    timing = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
    autoPause();
  }

  function react(action, response) {
    if (!yetiNode) return;
    yetiNode.querySelector('.speech-bubble')?.remove();
    for (const name of [...yetiNode.classList]) if (name.startsWith('reaction-')) yetiNode.classList.remove(name);
    void yetiNode.offsetWidth;
    yetiNode.classList.add(`reaction-${action}`);
    const bubble = document.createElement('span');
    bubble.className = 'speech-bubble';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.textContent = response;
    yetiNode.append(bubble);
  }

  // The player's snowball arcs from the chosen word to a spot on the yeti, then calls land().
  function throwAtYeti(button, spot, land) {
    const target = yetiNode && spotPoint(yetiNode, spot);
    if (still() || !button || !target || !document.createElement('span').animate) return land();
    const bounds = scene.getBoundingClientRect();
    const from = button.getBoundingClientRect();
    const x0 = from.left + from.width / 2 - bounds.left, y0 = from.top - bounds.top;
    const x1 = target.x - bounds.left, y1 = target.y - bounds.top;
    const ball = document.createElement('span');
    ball.className = 'thrown-ball';
    Object.assign(ball.style, { left: '0px', top: '0px' });
    projectiles.append(ball);
    const frames = arcPath(x0, y0, x1, y1).map(p => ({ offset: p.t, transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${p.scale})` }));
    ball.animate(frames, { duration: 480, easing: 'linear', fill: 'forwards' }).onfinish = () => {
      ball.remove();
      burst(x1, y1);
      land();
    };
  }

  function burst(x, y) {
    const puff = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    puff.setAttribute('viewBox', '-40 -40 80 80');
    puff.classList.add('hit-burst');
    Object.assign(puff.style, { left: `${x}px`, top: `${y}px` });
    puff.innerHTML = '<g fill="#fff" stroke="#9cc9da" stroke-width="1.5">' + [0, 52, 104, 156, 208, 260, 312].map((a, i) => {
      const r = 22 + (i % 3) * 6, rad = a * Math.PI / 180;
      return `<circle cx="${(Math.cos(rad) * r).toFixed(1)}" cy="${(Math.sin(rad) * r).toFixed(1)}" r="${3 + (i % 2) * 2}"/>`;
    }).join('') + '<circle r="11"/></g>';
    puff.addEventListener('animationend', () => puff.remove(), { once: true });
    projectiles.append(puff);
  }

  // The yeti's snowball flies at the player and splats on the screen.
  function splatPlayer() {
    yetiNode?.querySelector('.held-ball')?.classList.add('thrown');
    scene.classList.remove('player-hit');
    void scene.offsetWidth;
    scene.classList.add('player-hit');
    if (still() || !yetiNode) return;
    const hand = release(yetiNode);
    const bounds = scene.getBoundingClientRect();
    const ball = document.createElement('span');
    ball.className = 'incoming-ball';
    const x = (hand?.x ?? bounds.left + bounds.width / 2) - bounds.left;
    const y = (hand?.y ?? bounds.top + bounds.height / 3) - bounds.top;
    Object.assign(ball.style, { left: `${x}px`, top: `${y}px` });
    projectiles.append(ball);
    const dx = bounds.width / 2 - x;
    const dy = bounds.height * 0.45 - y;
    ball.animate?.([{ transform: 'translate(-50%,-50%) scale(.6)' }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(13)` }],
      { duration: 420, delay: 140, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished?.then(() => {
      ball.remove();
      const splat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      splat.setAttribute('viewBox', '-180 -180 360 360');
      splat.classList.add('splat', 'splat-now');
      splat.innerHTML = '<g fill="#fff" stroke="#bde0ee" stroke-width="2"><path d="M-108-39Q-149-101-67-78Q-45-161-5-99Q75-157 81-77Q170-96 112-24Q190 29 97 51Q119 142 39 95Q-15 168-40 91Q-125 140-95 53Q-194 28-108-39"/></g>';
      splat.addEventListener('animationend', () => splat.remove(), { once: true });
      projectiles.append(splat);
    }).catch(() => {});
  }

  function resolve(result, button) {
    if (result.type === 'ignored') return;
    stopClock();
    pause.disabled = true;
    const buttons = [...choicesBox.children];
    for (const b of buttons) b.disabled = true;
    buttons[game.current.answerIndex]?.classList.add('correct');
    let wait;
    if (result.type === 'hit') {
      feedback.textContent = `Hit! ${meaning(result.answer)}${result.defeated ? ` ${result.response}` : ''}`;
      const node = yetiNode;
      throwAtYeti(button, result.spot, () => {
        if (!node?.isConnected) return;
        addSnowMark(node, result.spot);
        if (!result.defeated) react(FLINCH[result.spot], result.response);
        else if (still()) node.classList.add('retreating');
        else { react(FLINCH[result.spot], result.response); window.setTimeout(() => node.classList.add('retreating'), 300); }
      });
      wait = result.defeated ? RETREAT_PAUSE : HIT_PAUSE;
    } else {
      button?.classList.add('incorrect');
      splatPlayer();
      react(result.reaction, result.response);
      feedback.textContent = `${result.timedOut ? 'Too slow! Splat!' : 'Splat!'} ${meaning(result.answer)}${result.gameOver ? ' Three splats: the yetis win this round.' : ''}`;
      wait = SPLAT_PAUSE;
    }
    updateHud();
    resultTimer = window.setTimeout(() => {
      if (disposed) return;
      if (game.status === 'won') return showEnd(victory);
      if (game.status === 'lost') return showEnd(gameOver);
      nextTurn(game);
      renderTurn();
      scene.focus({ preventScroll: true });
    }, wait);
  }

  function showEnd(panel) {
    stopClock();
    scene.hidden = true;
    $('.throw-timer')?.setAttribute('hidden', '');
    victory.hidden = panel !== victory;
    gameOver.hidden = panel !== gameOver;
    $('#victory-hit-count').textContent = String(game.hits);
    $('#victory-splat-count').textContent = String(game.splats);
    if (panel === victory) feedback.textContent = `You won! All ${YETI_COUNT_TO_WIN} yetis ran off.`;
    panel.querySelector('button')?.focus({ preventScroll: true });
  }

  function choose(index, button) {
    if (paused || !timing || game.status !== 'playing') return;
    resolve(chooseWord(game, index), button);
  }

  function togglePause() {
    if (!timing || game.status !== 'playing') return;
    paused = !paused;
    scene.inert = paused;
    scene.classList.toggle('paused', paused);
    pause.textContent = paused ? 'Resume' : 'Pause';
    if (paused) {
      cancelAnimationFrame(frame);
      elapsed += Math.max(0, performance.now() - last);
      clock.textContent = 'Paused';
    } else {
      last = performance.now();
      frame = requestAnimationFrame(tick);
      scene.focus({ preventScroll: true });
    }
  }

  function autoPause() {
    if (document.hidden && !paused) togglePause();
  }

  function begin() {
    intro.hidden = true;
    fight.hidden = false;
    scene.hidden = false;
    $('.throw-timer')?.removeAttribute('hidden');
    startFight(game);
    feedback.textContent = 'Pick the word that matches the clue.';
    renderTurn();
    scene.focus({ preventScroll: true });
  }

  function resetGame() {
    stopClock();
    window.clearTimeout(resultTimer);
    if (paused) togglePause();
    paused = false;
    game = createFight({ random });
    stage.replaceChildren();
    projectiles.replaceChildren();
    choicesBox.replaceChildren();
    yetiNode = null;
    shownYeti = 0;
    scene.classList.remove('player-hit', 'paused');
    scene.inert = false;
    pause.textContent = 'Pause';
    updateHud();
    showClock(RESPONSE);
    victory.hidden = true;
    gameOver.hidden = true;
    intro.hidden = false;
    fight.hidden = true;
    $('#start-fight').focus({ preventScroll: true });
  }

  function onClick(event) {
    const choice = event.target.closest?.('[data-choice]');
    if (choice && root.contains(choice)) choose(Number(choice.dataset.choice), choice);
    if (event.target.closest?.('#start-fight')) begin();
    if (event.target.closest?.('#play-again, #try-again')) resetGame();
  }

  function onKey(event) {
    if (!/^[1-4]$/.test(event.key) || event.repeat || event.target.matches?.('input, textarea, select')) return;
    const index = Number(event.key) - 1;
    const button = choicesBox.children[index];
    if (!button || button.disabled) return;
    event.preventDefault();
    choose(index, button);
  }

  pause.addEventListener('click', togglePause);
  document.addEventListener('visibilitychange', autoPause);
  root.addEventListener('click', onClick);
  fight.addEventListener('keydown', onKey);

  return {
    get game() { return game; },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopClock();
      window.clearTimeout(resultTimer);
      pause.removeEventListener('click', togglePause);
      document.removeEventListener('visibilitychange', autoPause);
      root.removeEventListener('click', onClick);
      fight.removeEventListener('keydown', onKey);
    },
  };
}
