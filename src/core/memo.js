// Mémorisation de versets par répétition espacée (boîtes de Leitner).
// Une carte : {id, b, c, vs, ve, box, due: 'AAAA-MM-JJ', added}. Réglage « memo ».

import { addDays, isoDay } from './plans.js';

// Intervalle avant la prochaine révision, selon la boîte atteinte (en jours)
export const INTERVALS = [1, 2, 4, 8, 16, 32];
export const MAX_BOX = INTERVALS.length - 1;

export function newCard({ book, chapter, vStart, vEnd }, today = isoDay()) {
  return { id: `${book}:${chapter}:${vStart}-${vEnd}`, b: book, c: chapter, vs: vStart, ve: vEnd, box: 0, due: today, added: today };
}

/** Cartes à réviser aujourd'hui, les plus en retard d'abord. */
export function dueCards(cards, today = isoDay()) {
  return cards.filter((c) => c.due <= today).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.box - b.box));
}

/** Résultat d'une révision : la carte monte d'une boîte, ou repart de la première. */
export function review(card, known, today = isoDay()) {
  const box = known ? Math.min(MAX_BOX, card.box + 1) : 0;
  return { ...card, box, due: addDays(today, INTERVALS[box]) };
}

/** Aide-mémoire : première lettre de chaque mot, ponctuation conservée. */
export function initials(text) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const m = w.match(/^([«“"(]*)([\p{L}\p{N}])[\p{L}\p{N}’'-]*(.*)$/u);
      return m ? `${m[1]}${m[2]}${m[3]}` : w;
    })
    .join(' ');
}
