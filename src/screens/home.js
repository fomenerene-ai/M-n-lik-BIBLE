// Accueil : tableau de bord (verset du jour, reprise de lecture, plan, mémorisation, quiz)
// puis accès à toutes les rubriques.

import { h, icon, toast } from '../ui.js';
import { ICONS } from '../icons.js';
import { getChapter } from '../core/bible.js';
import { formatRef } from '../core/reference.js';
import { settings, memoCards } from '../core/userdata.js';
import { VERSIONS } from '../core/versions.js';
import { getBook } from '../core/books.js';
import { dueCards } from '../core/memo.js';
import { getUpdateState, onUpdateState } from '../sw-register.js';
import { activePlan, progressBar } from './plans.js';
import { addToMemo } from './memo.js';
import { openVerseImage } from '../components/verse-image.js';

const EXPLORE = [
  { href: '#/t/AT', label: 'Ancien Testament', desc: 'De la Genèse à Malachie', icon: ICONS.ot },
  { href: '#/t/NT', label: 'Nouveau Testament', desc: 'De Matthieu à l’Apocalypse', icon: ICONS.nt },
  { href: '#/plans', label: 'Plans de lecture', desc: 'Un parcours jour après jour', icon: ICONS.plan },
  { href: '#/memoriser', label: 'Mémoriser', desc: 'Apprendre des versets par cœur', icon: ICONS.memo },
  { href: '#/quiz', label: 'Quiz', desc: '92 personnages bibliques', icon: ICONS.quiz },
  { href: '#/projection', label: 'Projection', desc: 'Pour les études en visio', icon: ICONS.projection },
];

// Versets du jour : passages dont la numérotation est identique dans les éditions courantes.
const DAILY = [
  [43, 3, 16], [45, 8, 28], [50, 4, 13], [23, 40, 31], [6, 1, 9], [20, 3, 5], [40, 11, 28],
  [43, 14, 6], [25, 3, 22], [45, 12, 2], [55, 1, 7], [58, 11, 1], [59, 1, 5], [62, 4, 8],
  [33, 6, 8], [40, 5, 9], [43, 8, 12], [48, 5, 22], [49, 2, 8], [51, 3, 23], [20, 16, 3],
  [23, 41, 10], [24, 29, 11], [40, 6, 33], [42, 1, 37], [45, 15, 13], [60, 5, 7], [58, 13, 8],
  [66, 21, 4], [46, 13, 4], [43, 15, 12],
];

function dayIndex(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000);
}

function greeting(d = new Date()) {
  const hr = d.getHours();
  return hr < 5 || hr >= 18 ? 'Bonsoir' : 'Bonjour';
}

async function dailyVerse(card) {
  const [b, c, n] = DAILY[dayIndex() % DAILY.length];
  const version = settings().version;
  try {
    const verses = await getChapter(version, b, c);
    const v = verses.find((x) => x.n === n);
    if (!v) return;
    const ref = { book: b, chapter: c, vStart: n, vEnd: n };
    const label = formatRef(ref);
    card.replaceChildren(
      h('p', { class: 'eyebrow' }, 'Verset du jour'),
      h('blockquote', { class: 'daily-text' }, `« ${v.t} »`),
      h('p', { class: 'daily-ref' }, `${label} · ${VERSIONS[version].short}`),
      h(
        'div',
        { class: 'daily-actions' },
        h('a', { class: 'btn small', href: `#/l/${version}/${b}/${c}/${n}-${n}` }, icon(ICONS.book), h('span', null, 'Lire')),
        h(
          'button',
          { class: 'btn small', onclick: () => openVerseImage({ text: v.t, ref: label, version: VERSIONS[version].label }) },
          icon(ICONS.image),
          h('span', null, 'Image'),
        ),
        h(
          'button',
          {
            class: 'btn small',
            onclick: async () => toast((await addToMemo(ref)) ? 'Ajouté à vos versets à mémoriser' : 'Déjà dans vos versets à mémoriser'),
          },
          icon(ICONS.memo),
          h('span', null, 'Mémoriser'),
        ),
      ),
    );
    card.hidden = false;
  } catch {
    /* textes absents : pas de verset du jour */
  }
}

/** Carte d'état cliquable du tableau de bord. */
function statusCard({ href, ico, eyebrow, title, detail, extra }) {
  return h(
    'a',
    { class: 'status-card', href },
    h('span', { class: 'status-ico', 'aria-hidden': 'true' }, icon(ico)),
    h('span', { class: 'status-body' }, h('span', { class: 'eyebrow' }, eyebrow), h('strong', null, title), detail ? h('span', { class: 'muted small' }, detail) : null, extra || null),
  );
}

export function renderHome() {
  const s = settings();
  const verse = h('section', { class: 'card daily', hidden: true, 'aria-label': 'Verset du jour' });
  dailyVerse(verse);

  // Reprise de lecture
  const last = s.lastRead && getBook(s.lastRead.b) ? s.lastRead : null;
  const resume = last
    ? statusCard({
        href: `#/l/${last.v}/${last.b}/${last.c}`,
        ico: ICONS.book,
        eyebrow: 'Reprendre la lecture',
        title: `${getBook(last.b).name} ${last.c}`,
        detail: VERSIONS[last.v] ? VERSIONS[last.v].label : null,
      })
    : statusCard({ href: '#/t/NT', ico: ICONS.book, eyebrow: 'Commencer la lecture', title: 'Évangile selon Matthieu', detail: 'Ou choisissez un livre' });

  // Plan de lecture
  const ap = activePlan();
  const plan = ap
    ? statusCard({
        href: `#/plans/${ap.plan.id}`,
        ico: ICONS.plan,
        eyebrow: ap.day ? `Plan · jour ${ap.day}` : 'Plan terminé',
        title: ap.day ? ap.label : ap.plan.title,
        detail: `${ap.done} / ${ap.total} jours`,
        extra: progressBar(ap.percent, `Progression du plan : ${ap.percent} %`),
      })
    : statusCard({ href: '#/plans', ico: ICONS.plan, eyebrow: 'Plan de lecture', title: 'Choisir un parcours', detail: 'La Bible en un an, les Évangiles…' });

  // Mémorisation
  const due = dueCards(memoCards()).length;
  const memo = statusCard({
    href: due ? '#/memoriser/revision' : '#/memoriser',
    ico: ICONS.memo,
    eyebrow: 'Mémoriser',
    title: due ? `${due} verset${due > 1 ? 's' : ''} à réviser` : memoCards().length ? 'À jour' : 'Aucun verset',
    detail: due ? 'Révision du jour' : 'Ajoutez des versets depuis la lecture',
  });

  const quiz = statusCard({ href: '#/quiz', ico: ICONS.quiz, eyebrow: 'Quiz', title: 'Tester mes connaissances', detail: 'Par personnage ou mélangé' });

  const badge = h('span', { class: 'badge', hidden: true }, 'Nouvelle version');
  const paintBadge = (st) => {
    badge.hidden = st !== 'available';
  };
  paintBadge(getUpdateState());
  const off = onUpdateState(paintBadge);

  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  const el = h(
    'div',
    { class: 'page home' },
    h('header', { class: 'home-hello' }, h('p', { class: 'eyebrow' }, today), h('h2', null, `${greeting()} !`)),
    verse,
    h('section', { class: 'dashboard', 'aria-label': 'Aujourd’hui' }, resume, plan, memo, quiz),
    h('h2', { class: 'section-title' }, 'Explorer'),
    h(
      'nav',
      { 'aria-label': 'Rubriques' },
      h(
        'ul',
        { class: 'explore', role: 'list' },
        EXPLORE.map((t) =>
          h(
            'li',
            null,
            h(
              'a',
              { class: 'explore-item', href: t.href },
              h('span', { class: 'explore-ico', 'aria-hidden': 'true' }, icon(t.icon)),
              h('span', { class: 'explore-text' }, h('span', { class: 'explore-label' }, t.label), h('span', { class: 'explore-desc' }, t.desc)),
            ),
          ),
        ),
      ),
    ),
    h(
      'ul',
      { class: 'tiles-secondary', role: 'list' },
      h('li', null, h('a', { class: 'tile-mini', href: '#/mise-a-jour' }, icon(ICONS.update), 'Mise à jour', badge)),
      h('li', null, h('a', { class: 'tile-mini', href: '#/reglages' }, icon(ICONS.settings), 'Réglages')),
    ),
  );
  return { title: 'Ménélik Bible', el, cleanup: off };
}
