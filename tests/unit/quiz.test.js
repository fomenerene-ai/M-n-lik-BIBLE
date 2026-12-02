import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { shuffle, prepare, roundForPerson, roundMixed, verdict } from '../../src/core/quiz.js';

// Générateur pseudo-aléatoire déterministe
const seeded = (s = 42) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

const load = () =>
  fs
    .readdirSync('public/quiz')
    .filter((f) => f.endsWith('.json') && f !== 'index.json')
    .map((f) => JSON.parse(fs.readFileSync(`public/quiz/${f}`, 'utf8')));

describe('quiz', () => {
  it('mélange sans perdre ni dupliquer', () => {
    const a = [1, 2, 3, 4, 5, 6];
    const b = shuffle(a, seeded());
    expect([...b].sort()).toEqual(a);
    expect(a).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('retrouve la bonne réponse après mélange des choix', () => {
    const q = { type: 'qcm', q: '?', choix: ['bon', 'a', 'b', 'c'] };
    for (let s = 1; s < 30; s++) {
      const p = prepare(q, seeded(s));
      expect(p.options[p.answer]).toBe('bon');
      expect([...p.options].sort()).toEqual(['a', 'b', 'bon', 'c']);
    }
  });

  it('prépare le vrai ou faux', () => {
    expect(prepare({ type: 'vf', reponse: true }).answer).toBe(0);
    expect(prepare({ type: 'vf', reponse: false }).answer).toBe(1);
  });

  it('partie par personnage : toutes ses questions', () => {
    const z = load().find((x) => x.id === 'moise');
    expect(roundForPerson(z, seeded()).length).toBe(z.questions.length);
  });

  it('partie mélangée : 10 questions du niveau, au plus 2 par personnage', () => {
    const all = load();
    for (const niveau of [1, 2, 3]) {
      const r = roundMixed(all, niveau, 10, seeded(niveau));
      expect(r).toHaveLength(10);
      expect(r.every((q) => q.niveau === niveau)).toBe(true);
      const counts = {};
      for (const q of r) counts[q.nom] = (counts[q.nom] || 0) + 1;
      expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(2);
    }
  });

  it('chaque niveau a assez de questions', () => {
    const all = load();
    for (const niveau of [1, 2, 3]) {
      const n = all.reduce((s, z) => s + z.questions.filter((q) => q.niveau === niveau).length, 0);
      expect(n).toBeGreaterThan(150);
    }
  });

  it('donne une appréciation', () => {
    expect(verdict(10, 10)).toMatch(/Parfait/);
    expect(verdict(2, 10)).toMatch(/Réessayez/);
  });
});
