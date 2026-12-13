// Recreates the repository's catalog test (catalog/catalog.test.js) with Node's built-in test runner,
// so it can be run where Vitest is not installed, and adds a lockfile check for the new workspace.
// Run from the repository root: node --test games/prime-slalom/checks/catalog.check.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { games, validateCatalog } from '../../catalog.js';

const gamesDir = fileURLToPath(new URL('../../', import.meta.url));
const workspaces = readdirSync(gamesDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(`${gamesDir}/${entry.name}/package.json`))
  .map(entry => entry.name).sort();

describe('arcade catalog (same checks as catalog/catalog.test.js)', () => {
  it('lists every game workspace, including Prime Slalom', () => {
    assert.ok(workspaces.includes('prime-slalom'));
    assert.deepEqual(games.map(game => game.id).sort(), workspaces);
  });
  it('passes the catalog’s own validation', () => {
    assert.doesNotThrow(() => validateCatalog(games));
  });
  it('has an HTML page and local cover artwork for every game', () => {
    for (const game of games) {
      assert.ok(existsSync(new URL(`../../${game.id}/index.html`, import.meta.url)), `${game.id} page`);
      assert.ok(existsSync(new URL(game.cover)), `${game.id} cover`);
    }
  });
  it('gives Prime Slalom an honest status, a description and skill labels', () => {
    const entry = games.find(game => game.id === 'prime-slalom');
    assert.ok(entry, 'catalog entry');
    assert.equal(entry.href, '/games/prime-slalom/');
    assert.match(entry.status, /prototype/i);
    assert.ok(entry.skills.some(skill => /prime/i.test(skill)));
    assert.ok(entry.skills.some(skill => /divisib/i.test(skill)));
    assert.match(entry.description, /divisib|multiples/i, 'card mentions the divisibility runs');
  });
});

describe('package-lock.json', () => {
  const lock = JSON.parse(readFileSync(new URL('../../../package-lock.json', import.meta.url), 'utf8'));
  it('records every game workspace the same way npm does', () => {
    for (const id of workspaces) {
      const pkg = JSON.parse(readFileSync(`${gamesDir}/${id}/package.json`, 'utf8'));
      assert.deepEqual(lock.packages[`games/${id}`], { name: pkg.name, version: pkg.version }, `games/${id}`);
      assert.deepEqual(lock.packages[`node_modules/${pkg.name}`], { resolved: `games/${id}`, link: true }, `node_modules/${pkg.name}`);
    }
  });
});
