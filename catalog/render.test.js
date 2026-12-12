// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { renderCatalog } from './render.js';
const entries = [
  { id: 'snowday-math', title: 'Snowday Math', href: '/games/snowday-math/', description: 'Match equal values in falling snow.', status: 'Prototype · unfinished', cover: '/winter.svg', skills: ['Squares', 'Roots'] },
  { id: 'experiment', title: 'Experimental game', href: '/games/experiment/', description: 'Still being built. Included for testing.', status: 'Early experiment', cover: '/experiment.svg', skills: ['Logic'] },
];
beforeEach(() => { document.body.innerHTML = '<div id="games"></div>'; });
it('renders a linked card for every entry, including unfinished games', () => {
  renderCatalog(document.querySelector('#games'), entries);
  const links = [...document.querySelectorAll('.game-card-link')];
  expect(links).toHaveLength(2);
  expect(links.map(link => link.getAttribute('href'))).toEqual(entries.map(entry => entry.href));
  expect(document.body.textContent).toContain('Prototype · unfinished');
  expect(document.body.textContent).toContain('Early experiment');
  expect(document.body.textContent).toContain('Squares');
  expect(document.querySelector('img').getAttribute('src')).toBe('/winter.svg');
});
it('does not duplicate cards when rendered again', () => {
  const root = document.querySelector('#games');
  renderCatalog(root, entries); renderCatalog(root, entries);
  expect(root.querySelectorAll('.game-card-link')).toHaveLength(2);
});
it('handles an empty catalog with an honest empty state', () => {
  renderCatalog(document.querySelector('#games'), []);
  expect(document.body.textContent).toContain('No games');
});
it('treats catalog descriptions as text, not HTML', () => {
  renderCatalog(document.querySelector('#games'), [{ ...entries[0], description: '<img src=x onerror=alert(1)>' }]);
  expect(document.querySelectorAll('img')).toHaveLength(1);
  expect(document.body.textContent).toContain('<img src=x');
});
