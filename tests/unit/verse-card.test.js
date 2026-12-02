import { describe, it, expect } from 'vitest';
import { wrapLines, fitText } from '../../src/core/verse-card.js';

// Mesure simulée : chaque caractère vaut la moitié de la taille de police
const measureAt = (size) => (t) => t.length * size * 0.5;

describe('verset en image', () => {
  it('coupe les lignes à la largeur demandée', () => {
    const lines = wrapLines(measureAt(10), 'un deux trois quatre cinq six', 50);
    expect(lines.every((l) => l.length * 5 <= 50)).toBe(true);
    expect(lines.join(' ')).toBe('un deux trois quatre cinq six');
  });

  it('choisit une grande police pour un verset court', () => {
    const r = fitText(measureAt, 'Jésus pleura.', { width: 840, height: 600 });
    expect(r.size).toBe(72);
    expect(r.lines).toEqual(['Jésus pleura.']);
  });

  it('réduit la police pour un verset long et tient dans la boîte', () => {
    const long = 'mot '.repeat(120).trim();
    const r = fitText(measureAt, long, { width: 840, height: 600 });
    expect(r.size).toBeLessThan(72);
    expect(r.lines.length * r.size * r.lineHeight).toBeLessThanOrEqual(600);
  });

  it('tronque un passage trop long avec une ellipse', () => {
    const r = fitText(measureAt, 'mot '.repeat(2000).trim(), { width: 840, height: 600 });
    expect(r.size).toBe(28);
    expect(r.lines[r.lines.length - 1].endsWith('…')).toBe(true);
  });
});
