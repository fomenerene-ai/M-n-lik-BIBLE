import { describe, it, expect } from 'vitest';
import { PLANS, getPlan, split, readingLabel, scheduledDay, nextDay, progress, toggleDay, lateBy, addDays, daysBetween } from '../../src/core/plans.js';
import { newCard, dueCards, review, initials, MAX_BOX } from '../../src/core/memo.js';

describe('plans de lecture', () => {
  it('répartit sans perte ni doublon', () => {
    const days = split(Array.from({ length: 10 }, (_, i) => i), 3);
    expect(days.flat()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(days.map((d) => d.length)).toEqual([3, 4, 3]);
  });

  it('couvre toute la Bible en 365 jours', () => {
    const p = getPlan('bible-1-an');
    expect(p.days).toHaveLength(365);
    expect(p.days.flat()).toHaveLength(1189);
    expect(p.days.every((d) => d.length >= 3 && d.length <= 4)).toBe(true);
    expect(p.days[364].at(-1)).toEqual({ b: 66, c: 22 });
  });

  it('a des durées attendues pour chaque plan', () => {
    const len = Object.fromEntries(PLANS.map((p) => [p.id, getPlan(p.id).days.length]));
    expect(len).toEqual({ 'bible-1-an': 365, 'nt-90': 90, 'evangiles-30': 30, 'psaumes-proverbes': 31 });
    expect(getPlan('nt-90').days.flat()).toHaveLength(260);
    const pp = getPlan('psaumes-proverbes').days;
    expect(pp.flat().filter((x) => x.b === 19)).toHaveLength(150);
    expect(pp[30].at(-1)).toEqual({ b: 20, c: 31 });
  });

  it('nomme une lecture en regroupant les chapitres', () => {
    expect(readingLabel([{ b: 1, c: 1 }, { b: 1, c: 2 }, { b: 1, c: 3 }])).toBe('Genèse 1-3');
    expect(readingLabel([{ b: 1, c: 50 }, { b: 2, c: 1 }])).toBe('Genèse 50, Exode 1');
  });

  it('calcule les dates', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });

  it('suit la progression et le retard', () => {
    let st = { start: '2026-12-01', done: [] };
    expect(scheduledDay(st, 30, '2026-12-01')).toBe(1);
    expect(scheduledDay(st, 30, '2027-06-01')).toBe(30);
    st = toggleDay(toggleDay(st, 1), 2);
    expect(nextDay(st, 30)).toBe(3);
    expect(progress(st, 30)).toEqual({ done: 2, total: 30, percent: 7 });
    expect(lateBy(st, 30, '2026-12-05')).toBe(2);
    expect(toggleDay(st, 2).done).toEqual([1]);
  });
});

describe('mémorisation', () => {
  const card = newCard({ book: 43, chapter: 3, vStart: 16, vEnd: 16 }, '2026-12-01');

  it('crée une carte à réviser le jour même', () => {
    expect(card).toMatchObject({ id: '43:3:16-16', box: 0, due: '2026-12-01' });
    expect(dueCards([card], '2026-12-01')).toHaveLength(1);
  });

  it('espace les révisions réussies et recommence après un oubli', () => {
    let c = review(card, true, '2026-12-01');
    expect(c).toMatchObject({ box: 1, due: '2026-12-03' });
    c = review(c, true, '2026-12-03');
    expect(c).toMatchObject({ box: 2, due: '2026-12-07' });
    expect(dueCards([c], '2026-12-05')).toHaveLength(0);
    c = review(c, false, '2026-12-07');
    expect(c).toMatchObject({ box: 0, due: '2026-12-08' });
    let top = card;
    for (let i = 0; i < 10; i++) top = review(top, true, '2026-12-01');
    expect(top.box).toBe(MAX_BOX);
  });

  it('donne les initiales en gardant la ponctuation', () => {
    expect(initials('Car Dieu a tant aimé le monde, qu’il a donné')).toBe('C D a t a l m, q a d');
    expect(initials('« Je suis le chemin. »')).toBe('« J s l c. »');
  });
});
