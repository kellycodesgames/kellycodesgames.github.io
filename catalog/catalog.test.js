import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { games, validateCatalog } from '../games/catalog.js';

const fixture = (id = 'unfinished-game', status = 'Unfinished prototype') => ({
  id, title: 'An unfinished game', description: 'Included for testing, not hidden.',
  href: `/games/${id}/`, status, skills: ['Pattern recognition'], cover: '/cover.svg',
});

describe('game catalog', () => {
  it('lists every game workspace, even unfinished prototypes', () => {
    const directory = fileURLToPath(new URL('../games/', import.meta.url));
    const workspaces = readdirSync(directory, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && existsSync(`${directory}/${entry.name}/package.json`))
      .map(entry => entry.name).sort();
    expect(workspaces.length).toBeGreaterThan(0);
    expect(games.map(game => game.id).sort()).toEqual(workspaces);
    expect(games.find(game => game.id === 'snowday-math').status).toContain('Prototype');
  });
  it('has an existing HTML page and local cover artwork for every game', () => {
    expect(games.length).toBeGreaterThan(0);
    for (const game of games) {
      expect(existsSync(new URL(`../games/${game.id}/index.html`, import.meta.url))).toBe(true);
      expect(existsSync(new URL(game.cover))).toBe(true);
    }
  });
  it('lists every mini-game before the Study Desk practice tiles', () => {
    const isDesk = game => game.id.endsWith('-desk');
    const firstDesk = games.findIndex(isDesk);
    expect(firstDesk).toBeGreaterThan(0);
    expect(games.slice(firstDesk).every(isDesk)).toBe(true);
  });
  it('keeps all readiness statuses instead of filtering entries', () => {
    const all = [fixture('first', 'Unfinished'), fixture('second', 'Broken prototype'), fixture('third', 'Ready for testing')];
    expect(validateCatalog(all)).toEqual(all);
  });
  it('rejects duplicate IDs and links', () => {
    expect(() => validateCatalog([fixture(), fixture()])).toThrow();
  });
  it.each(['../escape', 'bad id', '', 'UPPERCASE'])('rejects unsafe ID %j', id => {
    expect(() => validateCatalog([fixture(id)])).toThrow();
  });
  it('rejects mismatched page routes', () => {
    expect(() => validateCatalog([{ ...fixture(), href: 'javascript:alert(1)' }])).toThrow();
  });
  it.each(['title', 'description', 'status', 'cover'])('requires %s so cards explain each prototype', field => {
    expect(() => validateCatalog([{ ...fixture(), [field]: '' }])).toThrow();
  });
  it('requires at least one practiced skill', () => {
    expect(() => validateCatalog([{ ...fixture(), skills: [] }])).toThrow();
  });
});
