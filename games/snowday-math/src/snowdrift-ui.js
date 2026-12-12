import { createDrift, advanceDrift, chooseFlake, pauseDrift, resumeDrift, DRIFT_LIMIT, MATCH_GOAL } from './snowdrift.js';
import { snowflakeSvg } from './snowflake-art.js';

function spoken(label) {
  if (label.startsWith('√')) return `square root of ${label.slice(1)}`;
  if (label.endsWith('²')) return `${label.slice(0, -1)} squared`;
  return label;
}

export function mountSnowdrift(root, { directions, range = 12, endless = false, now = () => performance.now(), random = Math.random, onExit = () => {} } = {}) {
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let game;
  let finished = false;
  let disposed = false;
  let timer;
  root.innerHTML = `<div class="drift-heading"><p class="eyebrow">SNOWDRIFT · ${endless ? 'ENDLESS WINTER' : 'SHORT GAME'}</p><h2>Keep the window clear.</h2></div>
    <p id="snowdrift-rules" class="small">Match two flakes with equal values, like 7² and 49. New flakes drift in one at a time at changing intervals. ${endless ? 'Each level gets faster, up to squares of 30.' : 'Clear 12 pairs to win.'}</p>
    <p class="small streak-rule">Misses and wrong pairs add snow and break your streak. At ${DRIFT_LIMIT} flakes, the window fills. Each match melts one flake; five clean matches clear up to four more.</p>
    <div class="drift-hud"><span>Pairs <strong id="match-count"></strong></span><span>Pile <strong id="drift-count"></strong></span><span>Streak <strong id="streak-count">0</strong></span></div>
    <p id="level-info" class="small" ${endless ? '' : 'hidden'}></p>
    <div id="snow-window" class="snow-window" tabindex="0" role="group" aria-label="Snowflake matching window" aria-describedby="snowdrift-rules drift-key-help">
      <div class="window-mullion vertical" aria-hidden="true"></div><div class="window-mullion horizontal" aria-hidden="true"></div>
      <div class="window-town" aria-hidden="true"></div><div id="snow-pile" aria-hidden="true"></div>
      <div id="flake-layer"></div><div id="window-overlay" class="window-overlay" hidden></div>
    </div>
    <div class="drift-controls"><div class="drift-control-buttons"><button id="pause-drift" class="secondary">Pause</button><button id="reset-drift" class="secondary">Reset</button></div><label><input type="checkbox" id="low-motion" ${media?.matches ? 'checked disabled' : ''}> Still flakes</label><button id="exit-drift" class="text-button">Change mode</button></div>
    <p id="drift-key-help" class="small">Keys 1–${endless ? '8' : '6'} select flakes. Space pauses when the window has focus. Still flakes stops movement, not the timer.</p>
    <p id="snowdrift-feedback" class="drift-feedback" role="status" aria-live="polite" aria-atomic="true">Choose a flake, then its equal-value partner.</p>
    <div id="drift-summary"></div>`;
  const $ = selector => root.querySelector(selector);
  directions?.replaceChildren($('.drift-heading'), $('#snowdrift-rules'), $('.streak-rule'), $('#drift-key-help'));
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
    window.removeEventListener('resize', onResize);
  }

  function flakeSize() {
    const laneWidth = (stage.clientWidth || 320) / game.pairCount;
    const stageHeight = stage.clientHeight || 480;
    return Math.max(44, Math.min(76, laneWidth - 24, (stageHeight - 52) / 3, stageHeight * 0.19));
  }

  function spawnGrid() {
    const width = stage.clientWidth || 320;
    const height = stage.clientHeight || 480;
    const capacity = game.pairCount * 2;
    const ageGap = Math.ceil(480 * height / game.fallMs);
    const topInset = Math.min(4, height * 0.01);
    let size = flakeSize();
    while (size >= 44) {
      const columns = Math.max(1, Math.min(capacity, Math.floor(width / (size + 20))));
      const rows = Math.ceil(capacity / columns);
      const rowPitch = size + ageGap + 4;
      if (topInset + (rows - 1) * rowPitch + 2 <= height * 0.25) {
        return { width, height, capacity, size, columns, rowPitch, topInset };
      }
      size--;
    }
    const columns = Math.max(1, Math.min(capacity, Math.floor(width / 48)));
    return { width, height, capacity, size: 44, columns, rowPitch: 48, topInset: 0 };
  }

  function spawnPoint(flake, grid) {
    const key = `${grid.width}:${grid.height}:${grid.capacity}:${grid.size}:${grid.columns}`;
    if (game.spawnGridKey !== key) {
      const cells = Array.from({ length: grid.capacity }, (_, index) => index);
      for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(game.random() * (i + 1));
        [cells[i], cells[j]] = [cells[j], cells[i]];
      }
      game.spawnGridKey = key;
      game.spawnCellOrder = cells;
    }
    const cell = game.spawnCellOrder[flake.slot] ?? flake.slot;
    const row = Math.floor(cell / grid.columns);
    const column = cell % grid.columns;
    const cellWidth = grid.width / grid.columns;
    const horizontalJitter = Math.max(0, (cellWidth - grid.size - 8) / 2);
    const x = (column + 0.5) * cellWidth + (game.random() * 2 - 1) * horizontalJitter;
    const y = grid.topInset + row * grid.rowPitch + game.random() * 2;
    return { spawnX: x / grid.width, spawnY: y / grid.height, cellWidth };
  }

  function placeSettledFlake(flake, index, size, width) {
    if (Number.isFinite(flake.pileX) && Number.isFinite(flake.pileRise)) return;
    const layer = Math.floor(index / 3);
    const placed = game.pile.slice(0, index);
    let best = null;
    let bestScore = -Infinity;
    for (let attempt = 0; attempt < 80; attempt++) {
      const xHash = Math.sin((flake.settledId + 1) * 127.1 + (attempt + 1) * 311.7) * 43758.5453;
      const seed = (xHash - Math.floor(xHash) + game.random()) % 1;
      const x = (size / 2 + seed * Math.max(0, width - size)) / width;
      const riseHash = Math.sin((flake.settledId + 1) * 269.5 + (attempt + 1) * 183.3) * 24634.6345;
      const riseSeed = (riseHash - Math.floor(riseHash) + game.random()) % 1;
      const pileRise = 0.52 + layer * 0.66 + riseSeed * 0.1;
      let nearest = Infinity;
      let separated = true;
      for (const other of placed) {
        const dx = Math.abs(x - other.pileX) * width;
        const dy = Math.abs(pileRise - other.pileRise) * size;
        const distance = Math.hypot(dx, dy);
        nearest = Math.min(nearest, distance);
        if (distance < size * 0.72 || (dy < size * 0.8 && dx < size * 0.3)) separated = false;
      }
      if (nearest > bestScore) { best = { x, pileRise }; bestScore = nearest; }
      if (separated) { best = { x, pileRise }; break; }
    }
    Object.assign(flake, { pileX: best.x, pileRise: best.pileRise });
  }

  function renderPile(grid) {
    const ids = new Set(game.pile.map(f => String(f.settledId)));
    // Snapshot the live collection: removing children while iterating it skips neighbors.
    for (const element of [...pileLayer.children]) if (!ids.has(element.dataset.settled)) element.remove();
    game.pile.forEach((flake, index) => {
      const size = flake.visualSize ?? grid.size;
      placeSettledFlake(flake, index, size, grid.width);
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
      element.style.left = `${flake.pileX * 100}%`;
      element.style.bottom = `${(flake.pileRise - 0.5) * size}px`;
    });
  }

  function render() {
    if (disposed) return;
    $('#match-count').textContent = endless ? String(game.matched) : `${game.matched} / ${MATCH_GOAL}`;
    $('#drift-count').textContent = `${game.drift} / ${DRIFT_LIMIT}`;
    $('#streak-count').textContent = `${game.streak}`;
    $('#level-info').textContent = `Level ${game.level} · bases 0–${game.maxBase} · ${game.pairCount} pairs · ${(game.fallMs / 1000).toFixed(1)}s falls`;
    const grid = spawnGrid();
    stage.style.setProperty('--live-columns', grid.columns);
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
        Object.assign(flake, { ...spawnPoint(flake, grid), spawnCellWidth: grid.width / grid.columns });
        button.dataset.spawnTop = String(flake.spawnY * grid.height);
        button.dataset.spawnLeft = String(flake.spawnX * grid.width);
        button.type = 'button';
        button.innerHTML = `${snowflakeSvg(flake.style)}<span class="flake-label">${flake.label}</span><span class="flake-key" aria-hidden="true">${flake.slot + 1}</span><span class="flake-track" aria-hidden="true"><span class="flake-life"></span></span>`;
        button.setAttribute('aria-label', `${spoken(flake.label)}, key ${flake.slot + 1}`);
        button.onclick = () => select(flake.id);
        layer.append(button);
      }
      const fraction = Math.min(1, Math.max(0, (game.elapsedMs - flake.bornAt) / flake.lifetimeMs));
      const stageHeight = grid.height;
      // Keep each target's exact live size when it settles into the pile.
      const targetSize = grid.size;
      flake.visualSize = targetSize;
      const elapsed = game.elapsedMs - flake.bornAt;
      const sway = Math.max(0, Math.min(10, (flake.spawnCellWidth - targetSize - 8) / 2));
      const driftX = Math.sin(elapsed * flake.driftRate + flake.driftPhase) * sway;
      const pileHeight = game.pile.length ? Math.max(...game.pile.map(f => ((f.pileRise ?? 0.5) + 0.5) * targetSize)) : 0;
      const spawnTop = flake.spawnY * stageHeight;
      const landingTop = Math.max(spawnTop, stageHeight - targetSize - 4 - pileHeight);
      const travel = Math.max(0, landingTop - spawnTop);
      button.style.width = `${targetSize}px`;
      button.style.height = `${targetSize}px`;
      button.style.left = `${flake.spawnX * grid.width + driftX}px`;
      button.style.top = `${spawnTop + (lowMotion.checked ? 0 : fraction * travel)}px`;
      button.querySelector('.flake-life').style.width = `${(1 - fraction) * 100}%`;
      button.setAttribute('aria-pressed', String(game.selected === flake.id));
      button.disabled = game.status === 'paused';
    }
    renderPile(grid);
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

  function onResize() {
    if (disposed) return;
    game.spawnGridKey = null;
    game.spawnCellOrder = null;
    const grid = spawnGrid();
    for (const flake of game.flakes) {
      Object.assign(flake, { ...spawnPoint(flake, grid), spawnCellWidth: grid.width / grid.columns });
      const button = layer.querySelector(`[data-flake="${flake.id}"]`);
      if (button) {
        button.dataset.spawnTop = String(flake.spawnY * grid.height);
        button.dataset.spawnLeft = String(flake.spawnX * grid.width);
      }
    }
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
  $('#reset-drift').onclick = () => {
    if (window.confirm('Reset this Snowdrift round? Current progress will be lost.')) start();
  };
  lowMotion.onchange = render;
  $('#exit-drift').onclick = () => { dispose(); onExit(); };
  stage.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  media?.addEventListener?.('change', onMedia);
  window.addEventListener('resize', onResize);
  start();
  return dispose;
}
