// Point d'entrée : réglages, écran de préparation, routage, service worker.

import './styles/fonts.css';
import './styles/base.css';

import { h, icon, toast } from './ui.js';
import { ICONS } from './icons.js';
import { startRouter, parse, back } from './router.js';
import { loadSettings, settings } from './core/userdata.js';
import { allReady, renumberOutdated } from './core/importer.js';
import { clearCache } from './core/bible.js';
import { VERSIONS } from './core/versions.js';
import { registerSW } from './sw-register.js';
import { applyTheme } from './theme.js';

import { renderHome } from './screens/home.js';
import { renderSetup } from './screens/setup.js';
import { renderVersion } from './screens/version.js';
import { renderBooks } from './screens/books.js';
import { renderChapters } from './screens/chapters.js';
import { renderReader } from './screens/reader.js';
import { renderSearch } from './screens/search.js';
import { renderFavorites } from './screens/favorites.js';
import { renderQuizList, renderQuizPlay } from './screens/quiz.js';
import { renderPlans, renderPlan } from './screens/plans.js';
import { renderMemo, renderMemoReview } from './screens/memo.js';
import { renderProjection } from './screens/projection.js';
import { renderSettings } from './screens/settings.js';
import { renderUpdates } from './screens/updates.js';

const SCREENS = {
  home: renderHome,
  version: renderVersion,
  books: renderBooks,
  chapters: renderChapters,
  reader: renderReader,
  search: renderSearch,
  favorites: renderFavorites,
  quiz: renderQuizList,
  quizPlay: renderQuizPlay,
  plans: renderPlans,
  plan: renderPlan,
  memo: renderMemo,
  memoReview: renderMemoReview,
  projection: renderProjection,
  settings: renderSettings,
  updates: renderUpdates,
};

/* ---------- Enveloppe : bandeau + zone principale ---------- */

const titleEl = h('h1', { class: 'top-title', tabindex: '-1' });
const subEl = h('p', { class: 'top-sub' }, 'Bible en français');
const backBtn = h(
  'button',
  { class: 'top-back', 'aria-label': 'Retour', onclick: () => back() },
  icon(ICONS.back),
);
const actionsEl = h('div', { class: 'top-actions' });
const topbar = h(
  'header',
  { class: 'topbar' },
  backBtn,
  h('div', { class: 'top-titles' }, titleEl, subEl),
  actionsEl,
);
const view = h('main', { id: 'view', tabindex: '-1' });

/* ---------- Barre de navigation du bas ---------- */

// Onglets : rubrique principale de chaque écran (pour l'onglet actif)
const TABS = [
  { id: 'home', label: 'Accueil', icon: ICONS.home, href: () => '#/', screens: ['home', 'updates', 'settings', 'plans', 'plan', 'memo', 'memoReview', 'projection'] },
  { id: 'bible', label: 'Bible', icon: ICONS.book, href: bibleHref, screens: ['version', 'books', 'chapters', 'reader'] },
  { id: 'search', label: 'Recherche', icon: ICONS.search, href: () => '#/recherche', screens: ['search'] },
  { id: 'quiz', label: 'Quiz', icon: ICONS.quiz, href: () => '#/quiz', screens: ['quiz', 'quizPlay'] },
  { id: 'favorites', label: 'Favoris', icon: ICONS.favorites, href: () => '#/favoris', screens: ['favorites'] },
];

// L'onglet Bible rouvre le dernier chapitre lu
function bibleHref() {
  const l = settings().lastRead;
  return l ? `#/l/${l.v}/${l.b}/${l.c}` : '#/t/AT';
}

const tabLinks = TABS.map((t) =>
  h('a', { class: 'tab', href: t.href(), 'data-tab': t.id }, icon(t.icon), h('span', { class: 'tab-label' }, t.label)),
);
const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Navigation principale' }, tabLinks);

function paintTabs(screen) {
  TABS.forEach((t, i) => {
    const a = tabLinks[i];
    a.href = t.href();
    const on = t.screens.includes(screen);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}
const skipLink = h('a', { class: 'skip-link', href: '#view', onclick: (e) => (e.preventDefault(), view.focus()) }, 'Aller au contenu');
let firstRender = true;

let cleanup = null;
let token = 0;

async function render(path) {
  const my = ++token;
  const route = parse(path);
  const screen = SCREENS[route.name] || renderHome;
  let res;
  try {
    res = await screen(route);
  } catch (err) {
    console.warn(err);
    res = {
      title: 'Erreur',
      el: h('div', { class: 'page' }, h('p', { class: 'error' }, String(err.message || err))),
    };
  }
  if (my !== token) {
    res.cleanup && res.cleanup();
    return;
  }
  if (cleanup) cleanup();
  cleanup = res.cleanup || null;
  titleEl.textContent = res.title || 'Ménélik Bible';
  document.title = res.title && route.name !== 'home' ? `${res.title} · Ménélik Bible` : 'Ménélik Bible';
  backBtn.hidden = route.name === 'home';
  actionsEl.replaceChildren(...(res.actions || []));
  view.replaceChildren(res.el);
  view.dataset.screen = route.name;
  paintTabs(route.name);
  window.scrollTo(0, 0);
  if (res.afterMount) res.afterMount();
  // Lecteurs d'écran : annoncer le nouvel écran en plaçant le focus sur son titre
  // (sauf si l'écran a déjà placé le focus lui-même, par exemple dans le champ de recherche)
  if (!firstRender && !view.contains(document.activeElement)) titleEl.focus({ preventScroll: true });
  firstRender = false;
}

async function boot() {
  await loadSettings();
  applyTheme();
  document.body.append(skipLink, topbar, view);

  // Stockage persistant : évite que le navigateur efface les données sans prévenir.
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then((p) => p || navigator.storage.persist()).catch(() => {});
  }

  registerSW();

  if (!(await allReady())) {
    backBtn.hidden = true;
    titleEl.textContent = 'Préparation';
    const res = await renderSetup(() => {
      document.body.append(tabbar);
      document.body.classList.add('has-tabbar');
      startRouter(render);
    });
    view.replaceChildren(res.el);
    return;
  }
  document.body.append(tabbar);
  document.body.classList.add('has-tabbar');
  startRouter(render);
  realignTexts();
}

// Textes installés avant l'alignement de la numérotation : remplacés en arrière-plan.
async function realignTexts() {
  if (!navigator.onLine) return;
  const done = await renumberOutdated();
  if (!done.length) return;
  clearCache();
  const names = done.map((id) => VERSIONS[id].label).join(', ');
  toast(`${names} : numérotation alignée sur la Louis Segond. Rouvrez le chapitre en cours.`, 6000);
}

boot();
