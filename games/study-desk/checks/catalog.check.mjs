// Recreates the repository's catalog test with Node's built-in test runner (Vitest is not available here),
// checks the lockfile entry, and checks that src/bank.js matches what bank-source/build.mjs produces.
// Run from the repository root: node --test games/study-desk/checks/catalog.check.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { games, validateCatalog } from '../../catalog.js';

const gamesDir = fileURLToPath(new URL('../../', import.meta.url));
const workspaces = readdirSync(gamesDir, { withFileTypes: true })
  .filter(e => e.isDirectory() && existsSync(`${gamesDir}/${e.name}/package.json`)).map(e => e.name).sort();

describe('arcade catalog (same checks as catalog/catalog.test.js)', () => {
  it('lists every game workspace, including Study Desk', () => {
    assert.ok(workspaces.includes('study-desk'));
    assert.deepEqual(games.map(g => g.id).sort(), workspaces);
  });
  it('passes the catalog’s own validation, with a page and cover for every game', () => {
    assert.doesNotThrow(() => validateCatalog(games));
    for (const g of games) {
      assert.ok(existsSync(new URL(`../../${g.id}/index.html`, import.meta.url)), `${g.id} page`);
      assert.ok(existsSync(new URL(g.cover)), `${g.id} cover`);
    }
  });
  it('gives Study Desk an honest status and the not-affiliated note', () => {
    const entry = games.find(g => g.id === 'study-desk');
    assert.ok(entry, 'catalog entry');
    assert.equal(entry.href, '/games/study-desk/');
    assert.match(entry.status, /prototype/i);
    assert.match(entry.description, /not affiliated/i);
    assert.match(entry.description, /^Hunter-style math practice problems with feedback\./);
  });
});

describe('package-lock.json', () => {
  it('records every game workspace the same way npm does', () => {
    const lock = JSON.parse(readFileSync(new URL('../../../package-lock.json', import.meta.url), 'utf8'));
    for (const id of workspaces) {
      const pkg = JSON.parse(readFileSync(`${gamesDir}/${id}/package.json`, 'utf8'));
      assert.deepEqual(lock.packages[`games/${id}`], { name: pkg.name, version: pkg.version }, `games/${id}`);
      assert.deepEqual(lock.packages[`node_modules/${pkg.name}`], { resolved: `games/${id}`, link: true }, `node_modules/${pkg.name}`);
    }
  });
});

describe('question bank file', () => {
  it('src/bank.js is exactly what the problem sources build (rebuild with: npm run build-bank -w @kelly-games/study-desk)', () => {
    const out = path.join(mkdtempSync(path.join(tmpdir(), 'bank-')), 'bank.js');
    execFileSync(process.execPath, ['build.mjs', out], { cwd: fileURLToPath(new URL('../bank-source/', import.meta.url)) });
    assert.equal(readFileSync(new URL('../src/bank.js', import.meta.url), 'utf8'), readFileSync(out, 'utf8'));
  });
});
