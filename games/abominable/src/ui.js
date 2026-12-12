import { createFight, startFight, chooseTarget, expireThrow, HITS_TO_DEFEAT, HITS_TO_WIN, PLAYER_HITS_TO_LOSE, YETI_COUNT_TO_WIN } from './game.js';

import { makeYeti, throwWord, RESPONSE, WINDUP, FLIGHT, STAGGER } from './motion.js';

export function mountAbominable(root, { random = Math.random } = {}) {
  const $ = selector => root.querySelector(selector);
  const intro = $('#intro');
  const fight = $('#fight');
  const scene = $('#fight-scene');
  const projectiles = $('#projectiles');
  const feedback = $('#fight-feedback');
  const victory = $('#victory-panel');
  const gameOver = $('#game-over-panel');
  let game = createFight({ random });
  let transitionTimer;
  let projectileTimer;
  let transitioning = false;
  let disposed = false;
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  const clock = $('#throw-clock');
  const pause = $('#pause-fight');
  let paused = false;
  let frame, last, elapsed, duration;
  let throws = [];
  function stopClock() {
    cancelAnimationFrame(frame);
    throws = [];
    if (pause) pause.disabled = true;
  }

  function updateThrow(now) {
    if (disposed || paused || transitioning || game.status !== 'playing') return;
    elapsed += Math.max(0, now - last);
    last = now;
    if (media?.matches && throws.length) {
      for (const draw of throws) draw(duration);
      throws = [];
    }
    for (const draw of throws) draw(elapsed);
    const remaining = duration - elapsed;
    const label = remaining > RESPONSE ? 'Throwing…' : Math.max(0, Math.ceil(remaining / 1000)) + 's';
    if (clock.textContent !== label) clock.textContent = label;
    clock.classList.toggle('urgent', remaining <= 3000);
    if (remaining <= 0) handleTarget(null, null);
    else frame = requestAnimationFrame(updateThrow);
  }

  function togglePause() {
    if (transitioning || game.status !== 'playing') return;
    paused = !paused;
    scene.inert = paused;
    scene.classList.toggle('paused', paused);
    pause.textContent = paused ? 'Resume' : 'Pause';
    if (paused) {
      cancelAnimationFrame(frame);
      clock.textContent = 'Paused';
    } else {
      last = performance.now();
      updateThrow(last);
      scene.focus({ preventScroll: true });
    }
  }

  function autoPause() {
    if (document.hidden && !paused) togglePause();
  }

  function impact(ball, blocked = false) {
    if (!ball || media?.matches || !ball.animate) return;
    const ghost = document.createElement('span');
    ghost.className = 'impact-word';
    ghost.textContent = ball.textContent;
    const box = ball.getBoundingClientRect();
    const bounds = scene.getBoundingClientRect();
    const dx = (bounds.width - box.width) / 2;
    const dy = (bounds.height - box.height) / 2;
    Object.assign(ghost.style, { width: box.width + 'px', height: box.height + 'px',
      left: (box.left - bounds.left) + 'px', top: (box.top - bounds.top) + 'px' });
    projectiles.append(ghost);
    if (!blocked) {
      const splat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      splat.setAttribute('viewBox', '-180 -180 360 360');
      splat.classList.add('splat');
      splat.innerHTML = '<g  fill="#fff" stroke="#bde0ee" stroke-width="2"><path d="M-108-39Q-149-101-67-78Q-45-161-5-99Q75-157 81-77Q170-96 112-24Q190 29 97 51Q119 142 39 95Q-15 168-40 91Q-125 140-95 53Q-194 28-108-39"/></g>';
      splat.addEventListener('animationend', () => splat.remove(), { once: true });
      projectiles.append(splat);
    }
    const rush = blocked ? 'scale(1.25)' :
      `translate(${dx - (box.left - bounds.left)}px,${dy - (box.top - bounds.top)}px) scale(2.3)`;
    ghost.animate([{ transform: 'none' }, { transform: rush, opacity: 1, offset: .68 },
      { transform: rush, opacity: 0, filter: 'blur(8px)' }], { duration: 540, easing: 'ease-in' })
      .onfinish = () => ghost.remove();
  }

  function updateHud() {
    $('#yeti-hit-count').textContent = `${game.hits} / ${HITS_TO_WIN}`;
    $('#yeti-hit-progress').value = game.hits;
    $('#vanquished-count').textContent = `${game.vanquished} / ${YETI_COUNT_TO_WIN}`;
    $('#intercept-count').textContent = String(game.intercepted);
    $('#player-hit-count').textContent = `${game.playerHits} / ${PLAYER_HITS_TO_LOSE}`;
    $('#victory-intercept-count').textContent = String(game.intercepted);
  }

  function makeWordButton(target, key, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.target = target.id;
    button.dataset.kind = target.kind;
    button.dataset.key = String(key);
    button.textContent = target.word.word;
    button.setAttribute('aria-keyshortcuts', String(key));
    const yeti = game.yetis.find(item => item.id === target.yetiId);
    const position = target.kind === 'yeti' ? `Yeti ${yeti.number}` : `snowball thrown by Yeti ${yeti.number}`;
    button.setAttribute('aria-label', `${target.word.word}, ${position}, key ${key}`);
    return button;
  }

  function addReaction(wrapper, reaction) {
    if (!reaction || !wrapper || reaction.yetiId !== wrapper.dataset.yetiId) return;
    wrapper.classList.add(`reaction-${reaction.action}`);
    if (reaction.response) {
      const bubble = document.createElement('span');
      bubble.className = 'speech-bubble';
      bubble.textContent = reaction.response;
      bubble.setAttribute('aria-hidden', 'true');
      wrapper.append(bubble);
    }
  }

  function renderScene(reaction = null, { departingId = null } = {}) {
    if (!game.current) return;
    cancelAnimationFrame(frame);
    throws = [];
    const reactionDelay = reaction ? 600 : 0;
    scene.dataset.correctTarget = game.current.correctTargetId;
    scene.dataset.correctKind = game.current.kind;
    $('#definition').textContent = game.current.definition;
    const sceneTargets = $('#scene-targets');
    const yetiTargets = $('#yeti-targets');
    sceneTargets.replaceChildren();
    yetiTargets.replaceChildren();

    const visibleYetis = game.yetis.filter(yeti => !yeti.defeated || yeti.id === departingId);
    for (const yeti of visibleYetis) {
      const departing = yeti.id === departingId;
      const wrapper = document.createElement('div');
      wrapper.className = `yeti-slot slot-${yeti.slot} pose-${yeti.pose} behavior-${yeti.behavior}${departing ? ' retreating' : ''}`;
      wrapper.dataset.yetiId = yeti.id;
      wrapper.append(makeYeti(yeti.slot));

      const marks = document.createElement('span');
      marks.className = 'hit-marks';
      marks.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < HITS_TO_DEFEAT; i++) {
        const mark = document.createElement('i');
        if (i < yeti.hits) mark.classList.add('landed');
        marks.append(mark);
      }
      wrapper.append(marks);
      addReaction(wrapper, reaction);

      const target = game.targets.find(item => item.kind === 'yeti' && item.yetiId === yeti.id);
      if (target && !departing) wrapper.append(makeWordButton(target, yeti.slot + 1, 'word-target yeti-word'));
      yetiTargets.append(wrapper);
    }

    for (const target of game.targets.filter(item => item.kind === 'snowball')) {
      const button = makeWordButton(target, target.slot + 3, 'word-target incoming-snowball');
      button.dataset.slot = String(target.slot);
      sceneTargets.append(button);
      const thrower = yetiTargets.querySelector(`[data-yeti-id="${target.yetiId}"]`);
      if (thrower && !media?.matches && button.offsetWidth) {
        throws.push(throwWord(thrower, button, target.slot * STAGGER + reactionDelay));
      }
    }
    elapsed = 0;
    duration = RESPONSE + (throws.length ? WINDUP + FLIGHT + STAGGER + reactionDelay : 0);
    if (clock && pause) {
      pause.disabled = false;
      last = performance.now();
      updateThrow(last);
      autoPause();
    }
  }

  function animateBall(fromElement, toElement, className) {
    if (!fromElement || media?.matches) return;
    const sceneBounds = scene.getBoundingClientRect();
    const from = fromElement.getBoundingClientRect();
    const to = toElement?.getBoundingClientRect();
    const ball = document.createElement('span');
    ball.className = className;
    ball.style.left = `${from.left + from.width / 2 - sceneBounds.left}px`;
    ball.style.top = `${from.top + from.height / 2 - sceneBounds.top}px`;
    if (to) {
      ball.style.setProperty('--dx', `${to.left + to.width / 2 - from.left - from.width / 2}px`);
      ball.style.setProperty('--dy', `${to.top + to.height / 2 - from.top - from.height / 2}px`);
    } else {
      ball.style.setProperty('--dx', '0px');
      ball.style.setProperty('--dy', `${sceneBounds.bottom - from.top - from.height / 2 - sceneBounds.top - 50}px`);
    }
    projectiles.append(ball);
    projectileTimer = window.setTimeout(() => ball.remove(), 600);
  }

  function shoot(button) {
    if (media?.matches) return;
    animateBall(scene.querySelector('.definition-bar'), button, 'snowball');
  }

  function showVictory() {
    transitioning = false;
    updateHud();
    scene.hidden = true;
    victory.hidden = false;
    gameOver.hidden = true;
    feedback.textContent = `You won! All five yetis are vanquished. You intercepted ${game.intercepted} snowballs.`;
    $('#play-again').focus({ preventScroll: true });
  }

  function showGameOver() {
    transitioning = false;
    updateHud();
    scene.hidden = true;
    victory.hidden = true;
    gameOver.hidden = false;
    feedback.textContent = 'Three snowballs hit you. The yetis win this round.';
    $('#try-again').focus({ preventScroll: true });
  }

  function renderGame(reaction = null) {
    if (disposed) return;
    updateHud();
    if (game.status === 'won') {
      showVictory();
      return;
    }
    if (game.status === 'lost') {
      showGameOver();
      return;
    }
    scene.hidden = false;
    victory.hidden = true;
    gameOver.hidden = true;
    renderScene(reaction);
  }

  function handleTarget(targetId, button) {
    if (paused || transitioning || game.status !== 'playing') return;
    const word = game.current.word;
    const correctTargetId = game.current.correctTargetId;
    const correctKind = game.current.kind;
    const incomingAnswer = correctKind === 'snowball'
      ? scene.querySelector(`[data-target="${correctTargetId}"]`)
      : null;
    const expired = targetId === null;
    if (!expired) shoot(button);
    const result = expired ? expireThrow(game) : chooseTarget(game, targetId);
    if (result.type === 'ignored') return;
    if (result.type !== 'miss') stopClock();
    if (result.type === 'passed') {
      if (!media?.matches) {
        for (const ball of scene.querySelectorAll('.incoming-snowball')) {
          const copy = document.createElement('span');
          copy.className = 'impact-word';
          copy.textContent = ball.textContent;
          Object.assign(copy.style, { left: ball.offsetLeft + 'px', top: ball.offsetTop + 'px', width: ball.offsetWidth + 'px', height: ball.offsetHeight + 'px' });
          if (!copy.animate) continue;
          projectiles.append(copy);
          const dx = ball.dataset.slot === '0' ? '-160%' : '160%';
          copy.animate([{ transform: 'none' }, { transform: `translate(${dx},60%) scale(1.7)` }], 400).onfinish = () => copy.remove();
        }
      }
      feedback.textContent = `Time up. The answer was “${word.word}”. The snowballs missed you.`;
      renderGame();
      scene.focus({ preventScroll: true });
      return;
    }

    if (result.type === 'miss') {
      feedback.textContent = `${result.response} Find the word meaning “${game.current.definition}”.`;
      const reacting = yetiTargetsById(result.yetiId);
      reacting.querySelector('.speech-bubble')?.remove();
      for (const name of [...reacting.classList]) if (name.startsWith('reaction-')) reacting.classList.remove(name);
      void reacting.offsetWidth;
      addReaction(reacting, { ...result, action: result.reaction });
      scene.focus({ preventScroll: true });
      return;
    }

    if (result.type === 'player-hit') {
      impact(incomingAnswer);
      scene.classList.remove('player-hit');
      void scene.offsetWidth;
      scene.classList.add('player-hit');
      feedback.textContent = `Bonk! “${result.answer.word}” got through. Hits taken: ${result.playerHits} / ${PLAYER_HITS_TO_LOSE}.`;
      if (game.status === 'lost') {
        if (media?.matches || !incomingAnswer?.offsetWidth) showGameOver();
        else {
          transitioning = true;
          transitionTimer = window.setTimeout(showGameOver, 760);
        }
      }
      else {
        renderScene({ type: 'miss', yetiId: result.throwerId, action: 'celebrate', response: 'Bonk!' });
        updateHud();
        scene.focus({ preventScroll: true });
      }
      return;
    }

    if (result.type === 'intercepted') {
      impact(incomingAnswer, true);
      feedback.textContent = `${result.response} ${game.intercepted} stopped; ${game.hits} / ${HITS_TO_WIN} Yeti hits.`;
      renderGame({ type: 'hit', yetiId: result.throwerId, action: 'blink', response: 'My snowball!' });
      scene.focus({ preventScroll: true });
      return;
    }

    if (result.type !== 'hit') return;
    updateHud();
    if (result.defeated) {
      transitioning = true;
      feedback.textContent = result.won
        ? `${word.word} means ${word.definition} All five yetis are vanquished!`
        : `${word.word} means ${word.definition} ${result.response}`;
      for (const target of scene.querySelectorAll('[data-target]')) target.disabled = true;
      const departing = yetiTargetsById(result.yetiId);
      departing?.classList.add('retreating');
      transitionTimer = window.setTimeout(() => {
        if (game.status === 'won') showVictory();
        else {
          transitioning = false;
          feedback.textContent = `${result.response} ${game.hits} / ${HITS_TO_WIN} Yeti hits. Keep going!`;
          renderGame();
          scene.focus({ preventScroll: true });
        }
      }, 680);
      return;
    }

    feedback.textContent = `${word.word} means ${word.definition} ${result.response} ${result.yetiHits} / ${HITS_TO_DEFEAT} hits on that yeti.`;
    renderGame({ type: 'hit', yetiId: result.yetiId, action: result.reaction, response: result.response });
    scene.focus({ preventScroll: true });
  }

  function yetiTargetsById(id) {
    return [...$('#yeti-targets').children].find(element => element.dataset.yetiId === id);
  }

  function onClick(event) {
    const target = event.target.closest?.('[data-target]');
    if (target && root.contains(target)) handleTarget(target.dataset.target, target);
    if (event.target.closest?.('#start-fight')) {
      intro.hidden = true;
      fight.hidden = false;
      startFight(game);
      feedback.textContent = 'Find the matching word and take your first shot.';
      renderGame();
      scene.focus({ preventScroll: true });
    }
    if (event.target.closest?.('#play-again, #try-again')) resetGame();
  }

  function onKey(event) {
    if (paused || !/^[1-4]$/.test(event.key) || event.repeat) return;
    if (event.target.matches?.('input, textarea, select')) return;
    const target = scene.querySelector(`[data-key="${event.key}"]:not(:disabled)`);
    if (target) {
      event.preventDefault();
      target.click();
    }
  }

  function resetGame() {
    stopClock();
    window.clearTimeout(transitionTimer);
    window.clearTimeout(projectileTimer);
    transitioning = false;
    game = createFight({ random });
    feedback.textContent = 'Find the matching word and take your first shot.';
    victory.hidden = true;
    gameOver.hidden = true;
    intro.hidden = false;
    fight.hidden = true;
    scene.hidden = false;
    scene.classList.remove('player-hit');
    projectiles.replaceChildren();
    $('#start-fight').focus({ preventScroll: true });
  }

  pause?.addEventListener('click', togglePause);
  document.addEventListener('visibilitychange', autoPause);
  root.addEventListener('click', onClick);
  scene.addEventListener('keydown', onKey);
  $('#start-fight').addEventListener('keydown', onKey);
  $('#play-again').addEventListener('keydown', onKey);
  $('#try-again').addEventListener('keydown', onKey);

  return {
    get game() { return game; },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopClock();
      pause?.removeEventListener('click', togglePause);
      document.removeEventListener('visibilitychange', autoPause);
      window.clearTimeout(transitionTimer);
      window.clearTimeout(projectileTimer);
      root.removeEventListener('click', onClick);
      scene.removeEventListener('keydown', onKey);
      $('#start-fight').removeEventListener('keydown', onKey);
      $('#play-again').removeEventListener('keydown', onKey);
      $('#try-again').removeEventListener('keydown', onKey);
    },
  };
}
