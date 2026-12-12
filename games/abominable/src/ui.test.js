// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { mountAbominable } from './ui.js';

let root;
beforeEach(() => {
  document.body.innerHTML = `<main id="app">
    <section id="intro"><button id="start-fight" type="button">Start</button></section>
    <section id="fight" hidden>
      <strong id="yeti-hit-count">0 / 15</strong><progress id="yeti-hit-progress" max="15" value="0"></progress>
      <strong id="vanquished-count">0 / 5</strong><strong id="intercept-count">0</strong>
      <strong id="player-hit-count">0 / 3</strong><strong id="victory-intercept-count">0</strong>
      <p id="fight-feedback" role="status"></p>
      <div id="fight-scene" tabindex="0"><div id="scene-targets"></div><div id="yeti-targets"></div><div id="projectiles"></div><p class="definition-bar"></p><p id="definition"></p></div>
      <div id="victory-panel" hidden><button id="play-again" type="button">Again</button></div>
      <div id="game-over-panel" hidden><button id="try-again" type="button">Again</button></div>
    </section>
  </main>`;
  root = document.querySelector('#app');
});

function start(random = () => 0.37) {
  const ui = mountAbominable(root, { random });
  root.querySelector('#start-fight').click();
  return ui;
}

function correctButton() {
  const scene = root.querySelector('#fight-scene');
  return scene.querySelector(`[data-target="${scene.dataset.correctTarget}"]`);
}

describe('Abominable interface', () => {
  it('shows two Yeti words and two incoming-snowball words with a definition', () => {
    start();
    expect(root.querySelector('#intro').hidden).toBe(true);
    expect(root.querySelector('#fight').hidden).toBe(false);
    expect(root.querySelector('#definition').textContent.length).toBeGreaterThan(8);
    expect(root.querySelectorAll('[data-kind="yeti"]')).toHaveLength(2);
    expect(root.querySelectorAll('[data-kind="snowball"]')).toHaveLength(2);
  });

  it('updates Yeti-hit score and definition after a correct Yeti target', () => {
    start(() => 0.25);
    const previousDefinition = root.querySelector('#definition').textContent;
    correctButton().click();
    expect(root.querySelector('#yeti-hit-count').textContent).toBe('1 / 15');
    expect(root.querySelector('#intercept-count').textContent).toBe('0');
    expect(root.querySelector('#definition').textContent).not.toBe(previousDefinition);
    expect(root.querySelector('#fight-feedback').textContent).toMatch(/hit|surprise|wobbles|hops/i);
  });

  it('shows a playful Yeti reaction after missing a Yeti answer without a player hit', () => {
    start(() => 0.25);
    const scene = root.querySelector('#fight-scene');
    const correct = scene.querySelector(`[data-target="${scene.dataset.correctTarget}"]`);
    const yetiId = correct.dataset.target;
    const wrong = scene.querySelector(`[data-target]:not([data-target="${scene.dataset.correctTarget}"])`);
    wrong.click();
    const yeti = scene.querySelector(`[data-yeti-id="${yetiId}"]`);
    expect(yeti.classList.contains('reaction-taunt')).toBe(true);
    expect(yeti.querySelector('.speech-bubble').textContent).toMatch(/giggles/i);
    expect(root.querySelector('#player-hit-count').textContent).toBe('0 / 3');
  });

  it('intercepts a correct incoming snowball without damaging its Yeti', () => {
    const ui = start(() => 0.99);
    const previousDefinition = root.querySelector('#definition').textContent;
    correctButton().click();
    expect(root.querySelector('#yeti-hit-count').textContent).toBe('0 / 15');
    expect(root.querySelector('#intercept-count').textContent).toBe('1');
    expect(root.querySelector('#definition').textContent).not.toBe(previousDefinition);
    expect(ui.game.yetis.every(yeti => yeti.hits === 0)).toBe(true);
  });

  it('counts a missed incoming answer as a hit against the player', () => {
    const ui = start(() => 0.99);
    const scene = root.querySelector('#fight-scene');
    const previousDefinition = root.querySelector('#definition').textContent;
    const wrong = scene.querySelector(`[data-target]:not([data-target="${scene.dataset.correctTarget}"])`);
    wrong.click();
    expect(root.querySelector('#definition').textContent).not.toBe(previousDefinition);
    expect(root.querySelector('#player-hit-count').textContent).toBe('1 / 3');
    expect(root.querySelector('#yeti-hit-count').textContent).toBe('0 / 15');
    expect(ui.game.playerHits).toBe(1);
    expect(root.querySelector('#fight-feedback').textContent).toContain('Bonk');
  });

  it('ends on the third incoming hit and lets the player restart', () => {
    const ui = start(() => 0.99);
    for (let hit = 0; hit < 3; hit++) {
      const scene = root.querySelector('#fight-scene');
      scene.querySelector(`[data-target]:not([data-target="${scene.dataset.correctTarget}"])`).click();
    }
    expect(ui.game.status).toBe('lost');
    expect(root.querySelector('#game-over-panel').hidden).toBe(false);
    expect(root.querySelector('#victory-panel').hidden).toBe(true);
    root.querySelector('#try-again').click();
    expect(ui.game.status).toBe('ready');
    expect(root.querySelector('#intro').hidden).toBe(false);
    expect(root.querySelector('#fight').hidden).toBe(true);
  });

  it('supports keyboard shortcuts for visible Yeti and snowball targets', () => {
    start(() => 0.99);
    const scene = root.querySelector('#fight-scene');
    const correct = correctButton();
    expect(correct.dataset.kind).toBe('snowball');
    scene.dispatchEvent(new KeyboardEvent('keydown', { key: correct.dataset.key, bubbles: true }));
    expect(root.querySelector('#intercept-count').textContent).toBe('1');
  });
});
