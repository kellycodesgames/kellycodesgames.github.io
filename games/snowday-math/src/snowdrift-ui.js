import { createDrift, advanceDrift, chooseFlake, pauseDrift, resumeDrift, DRIFT_LIMIT, MATCH_GOAL } from './snowdrift.js';
import { snowflakeSvg } from './snowflake-art.js';

function spoken(label) {
  if (label.startsWith('√')) return `square root of ${label.slice(1)}`;
  if (label.endsWith('²')) return `${label.slice(0, -1)} squared`;
  return label;
}

export function mountSnowdrift(root, { range = 12, endless = false, now = () => performance.now(), random = Math.random, onExit = () => {} } = {}) {
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let game;
  let finished = false;
  let disposed = false;
  let timer;
  root.innerHTML = `<div class="drift-heading"><p class="eyebrow">SNOWDRIFT · ${endless ? 'ENDLESS WINTER' : 'SHORT GAME'}</p><h2>Keep the window clear.</h2></div>
    <p id="snowdrift-rules" class="small">Tap two flakes with equal values: 7² ↔ 49 or √81 ↔ 9. ${endless ? 'Keep going until the window fills. Start with two slow pairs; new snowfalls grow faster and reach bases of 30 (squares through 900).' : 'Clear 12 pairs to win.'} Missed flakes settle in the window; a wrong pair adds a copy of one selected flake. A full pile of ${DRIFT_LIMIT} ends the game.</p>
    <p class="small streak-rule">Each match melts one piled flake. Every fifth clean match clears up to four extra! A miss or wrong pair resets the streak.</p>
    <div class="drift-hud"><span>Pairs <strong id="match-count"></strong></span><span>Pile <strong id="drift-count"></strong></span><span>Streak <strong id="streak-count">0</strong></span></div>
    <p id="level-info" class="small" ${endless ? '' : 'hidden'}></p>
    <div id="snow-window" class="snow-window" tabindex="0" role="group" aria-label="Snowflake matching window" aria-describedby="snowdrift-rules drift-key-help">
      <div class="window-mullion vertical" aria-hidden="true"></div><div class="window-mullion horizontal" aria-hidden="true"></div>
      <div class="window-town" aria-hidden="true"></div><div id="snow-pile" aria-hidden="true"></div>
      <div id="flake-layer"></div><div id="window-overlay" class="window-overlay" hidden></div>
    </div>
    <div class="drift-controls"><button id="pause-drift" class="secondary">Pause</button><label><input type="checkbox" id="low-motion" ${media?.matches ? 'checked disabled' : ''}> Still flakes</label></div>
    <p id="drift-key-help" class="small">Keys 1–${endless ? '8' : '6'} select numbered flakes. Space pauses when the window is focused. Still flakes keeps targets in place; time bars still run. Settled flakes are pile contents, not match targets.</p>
    <p id="snowdrift-feedback" class="drift-feedback" role="status" aria-live="polite" aria-atomic="true">Choose a flake, then its equal-value partner.</p>
    <div id="drift-summary"></div><button id="exit-drift" class="text-button">Return to mode selection</button>`;
  const $ = selector => root.querySelector(selector);
  const stage = $('#snow-window');
  const layer = $('#flake-layer');
  const pileLayer = $('#snow-pile');
  const overlay = $('#window-overlay');
  const lowMotion = $('#low-motion');
  const feedback = $('#snowdrift-feedback');

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    media?.removeEventListener?.('change', onMedia);
    stage.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', render);
  }

  function renderPile() {
    const ids = new Set(game.pile.map(f => String(f.settledId)));
    for (const element of pileLayer.children) if (!ids.has(element.dataset.settled)) element.remove();
    const size = (stage.clientWidth || 320) * 0.4;
    game.pile.forEach((flake, index) => {
      let element = pileLayer.querySelector(`[data-settled="${flake.settledId}"]`);
      if (!element) {
        element = document.createElement('div');
        element.className = 'settled-flake';
        element.dataset.settled = String(flake.settledId);
        element.dataset.source = flake.id;
        element.innerHTML = `${snowflakeSvg(flake.style)}<span class="flake-label">${flake.label}</span>`;
        pileLayer.append(element);
      }
      element.style.width = `${size}px`;
      element.style.height = `${size}px`;
      element.style.left = `${(index % 3 + 0.5) * 100 / 3}%`;
      element.style.bottom = `calc(${(Math.floor(index / 3) + 0.5) * 100 / 6}% - ${size / 2}px)`;
    });
  }

  function render() {
    if (disposed) return;
    $('#match-count').textContent = endless ? String(game.matched) : `${game.matched} / ${MATCH_GOAL}`;
    $('#drift-count').textContent = `${game.drift} / ${DRIFT_LIMIT}`;
    $('#streak-count').textContent = `${game.streak}`;
    $('#level-info').textContent = `Level ${game.level} · bases 0–${game.maxBase} · ${game.pairCount} pairs · ${(game.fallMs / 1000).toFixed(1)}s falls`;
    stage.style.setProperty('--live-columns', game.pairCount);
    const ended = ['won', 'lost'].includes(game.status);
    const activeIds = new Set(ended ? [] : game.flakes.map(f => f.id));
    for (const element of layer.querySelectorAll('.math-flake')) {
      if (!activeIds.has(element.dataset.flake)) {
        const hadFocus = document.activeElement === element;
        element.remove();
        if (hadFocus && !ended) stage.focus({ preventScroll: true });
      }
    }
    if (!ended) for (const flake of game.flakes) {
      let button = layer.querySelector(`[data-flake="${flake.id}"]`);
      if (!button) {
        button = document.createElement('button');
        button.className = 'math-flake';
        button.dataset.flake = flake.id;
        button.dataset.slot = flake.slot;
        button.type = 'button';
        button.innerHTML = `${snowflakeSvg(flake.style)}<span class="flake-label">${flake.label}</span><span class="flake-key" aria-hidden="true">${flake.slot + 1}</span><span class="flake-track" aria-hidden="true"><span class="flake-life"></span></span>`;
        button.setAttribute('aria-label', `${spoken(flake.label)}, key ${flake.slot + 1}`);
        button.onclick = () => select(flake.id);
        layer.append(button);
      }
      const fraction = Math.min(1, Math.max(0, (game.elapsedMs - flake.bornAt) / flake.lifetimeMs));
      const row = Math.floor(flake.slot / game.pairCount);
      button.style.left = `${(flake.slot % game.pairCount + 0.5) * 100 / game.pairCount}%`;
      button.style.top = lowMotion.checked ? `${40 + row * 94}px` : `calc(${fraction * 48}% + ${44 + row * 94}px)`;
      button.querySelector('.flake-life').style.width = `${(1 - fraction) * 100}%`;
      button.setAttribute('aria-pressed', String(game.selected === flake.id));
      button.disabled = game.status === 'paused';
    }
    renderPile();
    stage.classList.toggle('still-flakes', lowMotion.checked);
    stage.classList.toggle('is-paused', game.status === 'paused');
    $('#pause-drift').textContent = game.status === 'paused' ? 'Resume' : 'Pause';
    $('#pause-drift').disabled = ended;
    overlay.hidden = game.status === 'playing';
    if (game.status === 'paused') overlay.textContent = 'Paused. The snow can wait.';
    if (ended && !finished) finish();
  }

  function select(id) {
    const result = chooseFlake(game, id, now());
    if (result.type === 'matched') {
      feedback.textContent = `Match! ${result.message}${result.melted ? ' One piled flake melted.' : ''}${result.streakBonus ? ` Clean streak! ${result.bonus ? `${result.bonus} extra flakes cleared.` : 'No piled snow to clear yet.'}` : ''}`;
    }
    if (result.type === 'wrong') feedback.textContent = `Not a match: ${result.message} One flake joined the pile; streak reset.`;
    if (result.type === 'selected') feedback.textContent = `${game.flakes.find(f => f.id === id).label} selected. Choose its equal-value partner.`;
    if (result.type === 'deselected') feedback.textContent = 'Selection cleared. Choose any flake.';
    render();
  }

  function togglePause() {
    if (game.status === 'paused') resumeDrift(game, now());
    else pauseDrift(game, now());
    render();
  }

  function onKey(event) {
    if (event.repeat) return;
    if (/^[1-8]$/.test(event.key)) {
      event.preventDefault();
      const flake = game.flakes.find(f => f.slot === Number(event.key) - 1);
      if (flake) select(flake.id);
    } else if (event.code === 'Space' && event.target === stage) {
      event.preventDefault(); togglePause();
    }
  }

  function onVisibility() {
    if (document.hidden && game.status === 'playing') {
      pauseDrift(game, now());
      feedback.textContent = 'Paused because you left this tab. Choose Resume when ready.';
      render();
    }
  }

  function onMedia(event) {
    lowMotion.disabled = event.matches;
    if (event.matches) lowMotion.checked = true;
    render();
  }

  function finish() {
    finished = true;
    clearInterval(timer);
    overlay.textContent = game.status === 'won' ? 'The window is clear. ❄' : 'The window is covered. ❄';
    $('#drift-summary').innerHTML = `<h3 id="drift-result" tabindex="-1">${game.status === 'won' ? 'You kept the window clear!' : 'The snow covered the window.'}</h3>
      <p class="small">${game.matched} pairs cleared · ${game.wrong} incorrect pairs · ${game.missed} missed flakes. Best streak: ${game.bestStreak}. Bonus flakes cleared: ${game.bonusCleared}. Play time: ${(game.elapsedMs / 1000).toFixed(1)}s (pauses excluded).</p>
      <button id="restart-drift" class="primary">Play ${endless ? 'endless' : 'short'} Snowdrift again</button>
      <details id="drift-review"><summary>Review the math (last ${game.history.length} of ${game.eventCount} events)</summary><ul class="review-list">${game.history.map(item => `<li>${item.type === 'matched' ? 'Matched: ' : ''}${item.message}${item.bonus ? ` Bonus: ${item.bonus} flakes cleared.` : ''}</li>`).join('')}</ul></details>`;
    $('#restart-drift').onclick = start;
    $('#drift-result').focus();
  }

  function start() {
    clearInterval(timer);
    game = createDrift({ range, endless, random, now: now() });
    finished = false;
    $('#drift-summary').innerHTML = '';
    feedback.textContent = 'Choose a flake, then its equal-value partner.';
    render();
    stage.focus({ preventScroll: true });
    timer = setInterval(() => {
      const before = game.missed;
      advanceDrift(game, now());
      if (game.missed > before) feedback.textContent = `Missed flakes settled in the pile; streak reset. ${game.history.at(-1).message}`;
      render();
    }, 50);
  }

  $('#pause-drift').onclick = togglePause;
  lowMotion.onchange = render;
  $('#exit-drift').onclick = () => { dispose(); onExit(); };
  stage.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  media?.addEventListener?.('change', onMedia);
  window.addEventListener('resize', render);
  start();
  return dispose;
}
