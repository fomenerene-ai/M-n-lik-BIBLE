// Plans de lecture : découpage des chapitres en journées et suivi de la progression.
// L'état d'un plan suivi est {start: 'AAAA-MM-JJ', done: [numéros de jour]} (réglage « plans »).

import { BOOKS } from './books.js';

const chaptersOf = (ids) => ids.flatMap((id) => Array.from({ length: BOOKS[id - 1].chapters }, (_, i) => ({ b: id, c: i + 1 })));
const range = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i);

/** Répartit une liste de chapitres sur `days` journées aussi égales que possible. */
export function split(chapters, days) {
  const out = [];
  for (let d = 0; d < days; d++) {
    const from = Math.round((d * chapters.length) / days);
    const to = Math.round(((d + 1) * chapters.length) / days);
    out.push(chapters.slice(from, to));
  }
  return out;
}

function psalmsProverbs() {
  const psalms = split(chaptersOf([19]), 31);
  return psalms.map((p, d) => [...p, { b: 20, c: d + 1 }]);
}

export const PLANS = [
  {
    id: 'bible-1-an',
    title: 'La Bible en un an',
    desc: 'Toute la Bible, de la Genèse à l’Apocalypse, en 365 jours.',
    build: () => split(chaptersOf(range(1, 66)), 365),
  },
  {
    id: 'nt-90',
    title: 'Le Nouveau Testament en 90 jours',
    desc: 'De Matthieu à l’Apocalypse, environ trois chapitres par jour.',
    build: () => split(chaptersOf(range(40, 66)), 90),
  },
  {
    id: 'evangiles-30',
    title: 'Les Évangiles en 30 jours',
    desc: 'Matthieu, Marc, Luc et Jean, trois chapitres par jour.',
    build: () => split(chaptersOf([40, 41, 42, 43]), 30),
  },
  {
    id: 'psaumes-proverbes',
    title: 'Psaumes et Proverbes en un mois',
    desc: 'Cinq psaumes et un chapitre des Proverbes chaque jour, pendant 31 jours.',
    build: psalmsProverbs,
  },
];

const cache = new Map();
export function getPlan(id) {
  const p = PLANS.find((x) => x.id === id);
  if (!p) return null;
  if (!cache.has(id)) cache.set(id, { ...p, days: p.build() });
  return cache.get(id);
}

/** « Genèse 1-3, Exode 1 » : chapitres consécutifs d'un même livre regroupés. */
export function readingLabel(day) {
  const parts = [];
  for (const { b, c } of day) {
    const last = parts[parts.length - 1];
    if (last && last.b === b && last.to === c - 1) last.to = c;
    else parts.push({ b, from: c, to: c });
  }
  return parts.map((p) => `${BOOKS[p.b - 1].name} ${p.from}${p.to > p.from ? `-${p.to}` : ''}`).join(', ');
}

/* ---------- Dates (locales, au format AAAA-MM-JJ) ---------- */

export function isoDay(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDay(new Date(y, m - 1, d + n));
}

export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/* ---------- Progression ---------- */

/** Jour prévu aujourd'hui (1 = jour du démarrage), borné à la durée du plan. */
export function scheduledDay(state, total, today = isoDay()) {
  return Math.min(total, Math.max(1, daysBetween(state.start, today) + 1));
}

/** Premier jour non lu (null si le plan est terminé). */
export function nextDay(state, total) {
  const done = new Set(state.done);
  for (let d = 1; d <= total; d++) if (!done.has(d)) return d;
  return null;
}

export function progress(state, total) {
  const done = new Set(state.done).size;
  return { done, total, percent: Math.round((done / total) * 100) };
}

/** Coche ou décoche un jour ; renvoie un nouvel état. */
export function toggleDay(state, day) {
  const done = new Set(state.done);
  if (done.has(day)) done.delete(day);
  else done.add(day);
  return { ...state, done: [...done].sort((a, b) => a - b) };
}

/** Nombre de jours de retard sur le calendrier (0 si à jour). */
export function lateBy(state, total, today = isoDay()) {
  const due = scheduledDay(state, total, today);
  const done = new Set(state.done);
  let late = 0;
  for (let d = 1; d < due; d++) if (!done.has(d)) late++;
  return late;
}
