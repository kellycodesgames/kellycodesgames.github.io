import { describe, expect, it } from 'vitest';
import { VOCABULARY } from './vocabulary.js';

describe('Abominable vocabulary set', () => {
  it('contains 150 distinct words with concise definitions', () => {
    expect(VOCABULARY).toHaveLength(150);
    expect(new Set(VOCABULARY.map(entry => entry.word.toLowerCase())).size).toBe(150);
    for (const entry of VOCABULARY) {
      expect(entry.id).toBe(entry.word.toLowerCase());
      expect(entry.word.length).toBeGreaterThan(1);
      expect(entry.definition.length).toBeGreaterThan(8);
      expect(entry.definition.length).toBeLessThan(150);
    }
  });

  it('includes the Hunter sample words and the PSAT/SAT-style study vocabulary', () => {
    const words = new Set(VOCABULARY.map(entry => entry.word.toLowerCase()));
    for (const word of ['ascertain', 'compliance', 'cynical', 'doggedly', 'furtively', 'hue', 'motley', 'rue', 'stately', 'stoic', 'corroborate', 'implicit', 'nuanced', 'scrutinize', 'ubiquitous']) {
      expect(words.has(word)).toBe(true);
    }
  });
});
