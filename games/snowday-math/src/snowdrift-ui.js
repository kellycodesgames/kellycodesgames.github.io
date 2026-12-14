import { createDrift, advanceDrift, chooseFlake, pauseDrift, resumeDrift, MATCH_GOAL, FALL_MS, startingPairs, MELT_RUN } from './snowdrift.js';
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
    <p class="small streak-rule">Missed flakes pile up as snow; misses and wrong pairs break your streak. If the snow reaches the top, where new flakes appear, the window is covered. Five clean matches in a row melt the bottom layer of snow; then the count starts over.</p>
    <div class="drift-hud"><span>Pairs <strong id="match-count"></strong></span><span>Snow <strong id="drift-count"></strong></span><span>Streak <strong id="streak-count">0</strong></span><span>Melt <strong id="melt-count">0 / 5</strong></span></div>
    <p id="level-info" class="small" ${endless ? '' : 'hidden'}></p>
    <div id="snow-window" class="snow-window" tabindex="0" role="group" aria-label="Snowflake matching window" aria-describedby="snowdrift-rules drift-key-help">
      <div class="window-mullion vertical" aria-hidden="true"></div><div class="window-mullion horizontal" aria-hidden="true"></div>
      <div class="window-town" aria-hidden="true"></div><div id="snow-pile" aria-hidden="true"></div>
      <div id="flake-layer"></div><div id="window-overlay" class="window-overlay" hidden></div>
    </div>
    <div class="drift-controls"><div class="drift-control-buttons"><button id="pause-drift" class="secondary">Pause</button><button id="reset-drift" class="secondary">Reset</button></div><label><input type="checkbox" id="low-motion" ${media?.matches ? 'checked disabled' : ''}> Still flakes</label><button id="exit-drift" class="text-button">Change mode</button></div>
    <p id="drift-key-help" class="small">Keys 1–8 select flakes. Space pauses when the window has focus. Still flakes stops movement, not the timer.</p>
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

  function flakeSize(g = game) {
    const laneWidth = (stage.clientWidth || 320) / g.pairCount;
    const stageHeight = stage.clientHeight || 480;
    return Math.max(44, Math.min(76, laneWidth - 24, (stageHeight - 52) / 3, stageHeight * 0.19));
  }

  // Tells the game how many columns fit and how far apart (as a fraction of the fall) flakes sharing a
  // column must stay so they never overlap: one flake height plus a small gap.
  function shareLayout(g, grid) {
    const pile = g.pile?.length ? Math.max(0, ...g.pile.filter(f => Number.isFinite(f.pileY)).map(f => (f.pileY + 0.5) * grid.size)) : 0;
    const travel = Math.max(1, grid.height - grid.topInset - grid.size - 4 - pile);
    g.columns = grid.columns;
    g.clearance = Math.min(0.6, (grid.size + 6) / travel);
    return grid;
  }

  function spawnGrid(g = game) {
    const width = stage.clientWidth || 320;
    const height = stage.clientHeight || 480;
    const capacity = g.pairCount * 2;
    const ageGap = Math.ceil(480 * height / g.fallMs);
    const topInset = Math.min(4, height * 0.01);
    let size = flakeSize(g);
    while (size >= 44) {
      const columns = Math.max(1, Math.min(capacity, Math.floor(width / (size + 20))));
      const rows = Math.ceil(capacity / columns);
      const rowPitch = size + ageGap + 4;
      if (topInset + (rows - 1) * rowPitch + 2 <= height * 0.25) {
        return shareLayout(g, { width, height, capacity, size, columns, rowPitch, topInset });
      }
      size--;
    }
    const columns = Math.max(1, Math.min(capacity, Math.floor(width / 48)));
    return shareLayout(g, { width, height, capacity, size: 44, columns, rowPitch: 48, topInset: 0 });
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
    // New flakes start at the top, in the column the game chose (clear of the flakes already falling there).
    const cell = flake.cell ?? (game.spawnCellOrder[flake.slot] ?? flake.slot);
    const row = flake.cell === undefined ? Math.floor(cell / grid.columns) : 0;
    const column = cell % grid.columns;
    const cellWidth = grid.width / grid.columns;
    const horizontalJitter = Math.max(0, (cellWidth - grid.size - 8) / 2);
    const x = (column + 0.5) * cellWidth + (game.random() * 2 - 1) * horizontalJitter;
    const y = grid.topInset + row * grid.rowPitch + game.random() * 2;
    return { spawnX: x / grid.width, spawnY: y / grid.height, cellWidth };
  }

  // ---- The pile: simple gravity. Flakes touch when their centers are CONTACT flake-widths apart. ----
  // Positions are kept on each pile flake as pileX (fraction of the width) and pileY (center height above the
  // ground, in flake widths), so they stay put between frames and scale if the window is resized.
  const CONTACT = 0.8;
  // Center height (above the ground) where a flake dropped at x comes to rest, and what it rests on.
  function restAt(placed, x, size) {
    const D = CONTACT * size;
    let y = D / 2, on = [];
    for (const p of placed) {
      const dx = x - p.x;
      if (Math.abs(dx) >= D) continue;
      const top = p.y + Math.sqrt(D * D - dx * dx);
      if (top > y + 0.01) { y = top; on = [p]; } else if (Math.abs(top - y) <= 0.01) on.push(p);
    }
    return { y, on, ground: on.length === 0 };
  }
  // Drops a flake at x and lets it roll off any edge until it rests steadily: on the ground, centered on a
  // flake, in a dip between two flakes, against a wall, or wedged against a neighbor. Returns the roll path.
  function dropFlake(placed, x0, size, width) {
    const D = CONTACT * size, lo = D / 2, hi = width - D / 2;
    let x = Math.min(hi, Math.max(lo, x0));
    const path = [];
    for (let step = 0; step < 400; step++) {
      const { y, on, ground } = restAt(placed, x, size);
      path.push({ x, y });
      const leftSide = on.some(p => p.x < x - 0.08 * D), rightSide = on.some(p => p.x > x + 0.08 * D);
      const centered = on.some(p => Math.abs(p.x - x) <= 0.08 * D); // almost exactly on top; otherwise it rolls off
      const wall = x <= lo + 0.5 || x >= hi - 0.5;
      if (ground || centered || (leftSide && rightSide) || (wall && on.length)) return { x, y, path };
      const away = Math.sign(x - on[0].x) || 1; // roll away from the flake it is perched on
      const next = Math.min(hi, Math.max(lo, x + away * 0.04 * D));
      if (restAt(placed, next, size).y > y + 0.01) return { x, y, path }; // wedged against a neighbor
      x = next;
    }
    return { x, ...restAt(placed, x, size), path };
  }
  const pilePoints = (size, width, except) => game.pile.filter(f => f !== except && Number.isFinite(f.pileX)).map(f => ({ x: f.pileX * width, y: f.pileY * size, flake: f }));
  // Lets every pile flake settle straight down from where it is, lowest first (after snow melts).
  function resettle(size, width) {
    const placed = [];
    for (const f of game.pile.filter(q => Number.isFinite(q.pileX)).sort((a, b) => a.pileY - b.pileY)) {
      const spot = dropFlake(placed, f.pileX * width, size, width);
      placed.push({ x: spot.x, y: spot.y, flake: f });
      f.pileX = spot.x / width; f.pileY = spot.y / size;
    }
  }
  // The top of the pile under x, as a center height above the ground (for a flake falling there).
  const pileSurface = (x, size, width) => restAt(pilePoints(size, width), x, size).y;
  // The highest point of the pile (top edge of its highest flake), in pixels above the ground.
  const pileTop = size => Math.max(0, ...game.pile.filter(f => Number.isFinite(f.pileY)).map(f => (f.pileY + CONTACT / 2) * size));

  let lastPileIds = new Set();
  function renderPile(grid) {
    const size = grid.size, width = grid.width;
    const ids = new Set(game.pile.map(f => String(f.settledId)));
    // Snapshot the live collection: removing children while iterating it skips neighbors.
    for (const element of [...pileLayer.children]) if (!ids.has(element.dataset.settled)) element.remove();
    if ([...lastPileIds].some(id => !ids.has(id))) resettle(size, width); // snow melted: the rest settles down
    lastPileIds = ids;
    for (const flake of game.pile) {
      let element = pileLayer.querySelector(`[data-settled="${flake.settledId}"]`);
      let path = null;
      if (!Number.isFinite(flake.pileX)) { // a new arrival lands where it is (or at a random spot if never seen)
        const xHash = Math.sin((flake.settledId + 1) * 127.1) * 43758.5453;
        const x0 = Number.isFinite(flake.lastX) ? flake.lastX : ((xHash - Math.floor(xHash) + game.random()) % 1) * width;
        const spot = dropFlake(pilePoints(size, width, flake), x0, size, width);
        flake.pileX = spot.x / width; flake.pileY = spot.y / size; path = spot.path;
      }
      const left = flake.pileX * width, bottom = flake.pileY * size - size / 2;
      if (!element) {
        element = document.createElement('div');
        element.className = 'settled-flake';
        element.dataset.settled = String(flake.settledId);
        element.dataset.source = flake.id;
        element.innerHTML = `${snowflakeSvg(flake.style)}<span class="flake-label">${flake.label}</span>`;
        if (Number.isFinite(flake.lastX) && Number.isFinite(flake.lastTop)) arrive(element, flake, path, left, bottom, size, grid.height);
        pileLayer.append(element);
      }
      element.style.width = `${size}px`;
      element.style.height = `${size}px`;
      element.style.left = `${(left / width) * 100}%`;
      element.style.bottom = `${bottom}px`;
    }
  }
  // Shows a landing: from where the flake was falling, down to the pile, then rolling along its path,
  // speeding up like a real tumble. Without animation support it slides in with CSS.
  function arrive(element, flake, path, left, bottom, size, height) {
    const finalH = bottom + size / 2; // center height above the ground
    const startH = height - flake.lastTop - size / 2;
    element.style.setProperty('--from-x', `${flake.lastX - left}px`);
    element.style.setProperty('--from-y', `${finalH - startH}px`);
    if (typeof element.animate !== 'function' || !path?.length) { element.classList.add('arriving'); return; }
    const points = [{ x: flake.lastX, y: startH }, ...path.filter((_, i) => i % 3 === 0), path.at(-1)];
    let total = 0; const dist = [0];
    for (let i = 1; i < points.length; i++) { total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y); dist.push(total); }
    const roll = Math.hypot(path.at(-1).x - path[0].x, path.at(-1).y - path[0].y);
    const frames = points.map((p, i) => ({ transform: `translate(calc(-50% + ${p.x - left}px), ${finalH - p.y}px)`, offset: total ? dist[i] / total : i / Math.max(1, points.length - 1) }));
    element.animate(frames, { duration: Math.min(1100, 180 + 500 * roll / (CONTACT * size)), easing: 'ease-in' });
  }

  // How far up the window the snow has reached, from 0% to 100% (where new flakes appear).
  function snowPercent() {
    const grid = spawnGrid();
    const spawnBottom = grid.height - grid.topInset - grid.size;
    return Math.min(100, Math.round((100 * pileTop(grid.size)) / Math.max(1, spawnBottom)));
  }

  function render() {
    if (disposed) return;
    $('#match-count').textContent = endless ? String(game.matched) : `${game.matched} / ${MATCH_GOAL}`;
    $('#drift-count').textContent = `${snowPercent()}%`;
    $('#streak-count').textContent = `${game.streak}`;
    $('#melt-count').textContent = `${game.cleanRun} / ${MELT_RUN}`;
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
      const spawnTop = flake.spawnY * stageHeight;
      const left = flake.spawnX * grid.width + driftX;
      // It lands on the pile right under it (not on the tallest point anywhere).
      const landingTop = Math.max(spawnTop, stageHeight - pileSurface(left, targetSize, grid.width) - targetSize / 2);
      // Each flake's path is set when it appears, so it falls steadily. If the pile rises into its path, it rests
      // on the pile; it never jumps back up when the pile grows.
      if (flake.travel === undefined) flake.travel = Math.max(0, landingTop - spawnTop);
      let top = spawnTop;
      if (!lowMotion.checked) {
        top = Math.min(spawnTop + fraction * flake.travel, landingTop);
        if (flake.lastTop !== undefined) top = Math.max(top, flake.lastTop);
        flake.lastTop = top;
      } else flake.lastTop = undefined;
      flake.lastX = left; // where it is, so it lands in the pile right here
      button.style.width = `${targetSize}px`;
      button.style.height = `${targetSize}px`;
      button.style.left = `${left}px`;
      button.style.top = `${top}px`;
      button.querySelector('.flake-life').style.width = `${(1 - fraction) * 100}%`;
      button.setAttribute('aria-pressed', String(game.selected === flake.id));
      button.classList.toggle('missed', Boolean(flake.missed)); // a missed pair's partner: dimmed, finishing its fall
      button.disabled = Boolean(flake.missed);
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
      feedback.textContent = `Match! ${result.message}${result.layerMelted ? ` Five clean matches! ${result.melted ? 'The bottom layer of snow melted.' : 'No piled snow to melt yet.'}` : ''}`;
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
      Object.assign(flake, { ...spawnPoint(flake, grid), spawnCellWidth: grid.width / grid.columns, travel: undefined, lastTop: undefined });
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
      <p class="small">${game.matched} pairs cleared · ${game.wrong} incorrect pairs · ${game.missed} missed flakes. Best streak: ${game.bestStreak}. Snowflakes melted: ${game.meltedTotal}. Play time: ${(game.elapsedMs / 1000).toFixed(1)}s (pauses excluded).</p>
      <button id="restart-drift" class="primary">Play ${endless ? 'endless' : 'short'} Snowdrift again</button>
      <details id="drift-review"><summary>Review the math (last ${game.history.length} of ${game.eventCount} events)</summary><ul class="review-list">${game.history.map(item => `<li>${item.type === 'matched' ? 'Matched: ' : ''}${item.message}${item.melted ? ` A layer melted (${item.melted} flakes).` : ''}</li>`).join('')}</ul></details>`;
    $('#restart-drift').onclick = start;
    $('#drift-result').focus();
  }

  function start() {
    clearInterval(timer);
    const layout = { pairCount: startingPairs(endless), fallMs: endless ? 18000 : FALL_MS, pile: [] };
    spawnGrid(layout); // measure first, so even the opening flakes get clear columns
    game = createDrift({ range, endless, random, now: now(), columns: layout.columns, clearance: layout.clearance });
    lastPileIds = new Set();
    // The window is covered when a new flake appears on top of the pile (the snow reached the top).
    game.isCovered = flake => {
      const grid = spawnGrid(), D = CONTACT * grid.size;
      const x = ((flake.cell ?? 0) % grid.columns + 0.5) * (grid.width / grid.columns);
      const spawnBottom = grid.height - grid.topInset - grid.size; // height above the ground of a new flake's lower edge
      return pilePoints(grid.size, grid.width).some(p => Math.abs(p.x - x) < D && p.y + D / 2 >= spawnBottom);
    };
    // Melting takes the bottom layer: every flake resting on the ground (after the rest has settled down).
    game.meltLayer = () => {
      const grid = spawnGrid();
      resettle(grid.size, grid.width);
      return game.pile.filter(f => Number.isFinite(f.pileY) && Math.abs(f.pileY - CONTACT / 2) < 0.01).map(f => f.settledId);
    };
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
