// Quiz sur les personnages bibliques : choix du quiz, puis partie question par question.
// Le score n'est pas enregistré : il vaut pour la partie en cours.

import { h, icon, sheet } from '../ui.js';
import { ICONS } from '../icons.js';
import { go } from '../router.js';
import { settings } from '../core/userdata.js';
import { parseReference, formatRef } from '../core/reference.js';
import { getPassage } from '../core/bible.js';
import { VERSIONS } from '../core/versions.js';
import { NIVEAUX, ROUND, roundForPerson, roundMixed, verdict } from '../core/quiz.js';

let indexCache = null;
const quizCache = new Map();
let niveauChoisi = 1; // conservé pendant la session

async function loadIndex() {
  if (indexCache) return indexCache;
  const res = await fetch('./quiz/index.json');
  if (!res.ok) throw new Error('Quiz indisponibles.');
  indexCache = await res.json();
  return indexCache;
}

async function loadQuiz(id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Quiz introuvable.');
  if (quizCache.has(id)) return quizCache.get(id);
  const res = await fetch(`./quiz/${id}.json`);
  if (!res.ok) throw new Error('Quiz introuvable.');
  const z = await res.json();
  quizCache.set(id, z);
  return z;
}

/* ---------- Liste ---------- */

export async function renderQuizList() {
  const list = await loadIndex();
  const total = list.reduce((n, z) => n + z.n, 0);

  const levels = h(
    'div',
    { class: 'segmented', role: 'group', 'aria-label': 'Niveau' },
    Object.values(NIVEAUX).map((nv) =>
      h(
        'button',
        {
          class: nv.id === niveauChoisi ? 'on' : '',
          'aria-pressed': nv.id === niveauChoisi ? 'true' : 'false',
          onclick: (e) => {
            niveauChoisi = nv.id;
            for (const b of levels.children) {
              const on = b === e.currentTarget;
              b.classList.toggle('on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            }
          },
        },
        nv.label,
      ),
    ),
  );

  const hero = h(
    'section',
    { class: 'card quiz-hero' },
    h('div', { class: 'quiz-hero-ico', 'aria-hidden': 'true' }, icon(ICONS.quiz)),
    h(
      'div',
      { class: 'quiz-hero-body' },
      h('h2', { class: 'card-title' }, 'Quiz mélangé'),
      h('p', { class: 'muted' }, `${ROUND} questions tirées parmi tous les personnages.`),
      h(
        'div',
        { class: 'row wrap' },
        levels,
        h('button', { class: 'btn primary', onclick: () => go(`/quiz/melange/${niveauChoisi}`) }, 'Commencer'),
      ),
    ),
  );

  const filter = h('input', {
    class: 'field-input',
    type: 'search',
    placeholder: 'Chercher un personnage',
    'aria-label': 'Chercher un personnage',
    autocomplete: 'off',
  });

  const groups = [];
  let current = null;
  for (const z of [...list].sort((a, b) => a.ordre - b.ordre)) {
    if (!current || current.name !== z.groupe) groups.push((current = { name: z.groupe, items: [] }));
    current.items.push(z);
  }
  const blocks = groups.map((g) => {
    const items = g.items.map((z) =>
      h(
        'li',
        { 'data-cle': z.cle },
        h(
          'a',
          { class: 'quiz-item', href: `#/quiz/${z.id}` },
          h('span', { class: 'quiz-initial', 'aria-hidden': 'true' }, z.nom[0]),
          h('span', { class: 'quiz-name' }, z.nom),
          h('span', { class: 'quiz-count muted small' }, `${z.n} questions`),
        ),
      ),
    );
    return { el: h('section', { class: 'quiz-group' }, h('h3', { class: 'group-title' }, g.name), h('ul', { class: 'quiz-grid', role: 'list' }, items)), items };
  });
  const empty = h('p', { class: 'muted', hidden: true }, 'Aucun personnage ne correspond.');
  filter.addEventListener('input', () => {
    const q = filter.value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    let shown = 0;
    for (const b of blocks) {
      let any = false;
      for (const li of b.items) {
        const ok = !q || li.dataset.cle.includes(q);
        li.hidden = !ok;
        if (ok) any = true;
      }
      b.el.hidden = !any;
      if (any) shown++;
    }
    empty.hidden = shown > 0;
  });

  const el = h(
    'div',
    { class: 'page quiz' },
    hero,
    h(
      'div',
      { class: 'row between wrap quiz-toolbar' },
      h('h2', { class: 'section-title' }, 'Par personnage'),
      h('span', { class: 'muted small' }, `${list.length} personnages · ${total} questions`),
    ),
    filter,
    blocks.map((b) => b.el),
    empty,
  );
  return { title: 'Quiz', el };
}

/* ---------- Partie ---------- */

export async function renderQuizPlay(route) {
  let title;
  let questions;
  if (route.mode === 'mix') {
    const niveau = NIVEAUX[route.niveau] ? route.niveau : 1;
    const all = await Promise.all((await loadIndex()).map((z) => loadQuiz(z.id)));
    questions = roundMixed(all, niveau);
    title = `Quiz mélangé · ${NIVEAUX[niveau].label}`;
  } else {
    const z = await loadQuiz(route.id);
    questions = roundForPerson(z);
    title = `Quiz · ${z.nom}`;
  }

  let i = 0;
  let score = 0;
  const missed = [];
  const stage = h('div', { class: 'quiz-stage' });
  const bar = h('div', { class: 'quiz-progress-bar' });
  const progressText = h('span', { class: 'small muted' });
  const scoreText = h('span', { class: 'small muted' });
  const progress = h(
    'div',
    { class: 'quiz-progress' },
    h('div', { class: 'row between' }, progressText, scoreText),
    h('div', { class: 'quiz-progress-track', role: 'progressbar', 'aria-label': 'Progression' }, bar),
  );

  const paintProgress = () => {
    progressText.textContent = `Question ${Math.min(i + 1, questions.length)} sur ${questions.length}`;
    scoreText.textContent = `Score : ${score}`;
    const pct = Math.round((i / questions.length) * 100);
    bar.style.width = `${pct}%`;
    bar.parentElement.setAttribute('aria-valuenow', String(pct));
  };

  function showQuestion() {
    paintProgress();
    const q = questions[i];
    const feedback = h('div', { class: 'quiz-feedback', role: 'status', 'aria-live': 'polite' });
    const buttons = q.options.map((opt, k) =>
      h(
        'button',
        { class: 'quiz-option', onclick: () => answer(k) },
        h('span', { class: 'quiz-letter', 'aria-hidden': 'true' }, q.type === 'vf' ? (k ? '✗' : '✓') : 'ABCD'[k]),
        h('span', null, opt),
      ),
    );

    function answer(k) {
      const ok = k === q.answer;
      if (ok) score++;
      else missed.push(q);
      buttons.forEach((b, n) => {
        b.disabled = true;
        if (n === q.answer) b.classList.add('right');
        else if (n === k) b.classList.add('wrong');
      });
      const last = i === questions.length - 1;
      const next = h('button', { class: 'btn primary', onclick: () => (i++, last ? showEnd() : showQuestion()) }, last ? 'Voir le résultat' : 'Question suivante');
      feedback.replaceChildren(
        h('p', { class: ok ? 'quiz-verdict ok' : 'quiz-verdict ko' }, ok ? 'Bonne réponse' : `Réponse : ${q.options[q.answer]}`),
        h('p', null, q.explication),
        h(
          'div',
          { class: 'row wrap' },
          refButton(q.ref),
          next,
        ),
      );
      scoreText.textContent = `Score : ${score}`;
      next.focus();
    }

    stage.replaceChildren(
      h(
        'article',
        { class: 'card quiz-card' },
        q.nom ? h('p', { class: 'quiz-person' }, q.nom) : null,
        h('p', { class: 'quiz-kind' }, q.type === 'vf' ? 'Vrai ou faux ?' : 'Choisissez la bonne réponse'),
        h('h2', { class: 'quiz-question', tabindex: '-1' }, q.q),
        h('div', { class: q.type === 'vf' ? 'quiz-options vf' : 'quiz-options' }, buttons),
        feedback,
      ),
    );
    if (i > 0) stage.querySelector('.quiz-question').focus();
  }

  function showEnd() {
    i = questions.length;
    paintProgress();
    bar.style.width = '100%';
    stage.replaceChildren(
      h(
        'section',
        { class: 'card quiz-end' },
        h('p', { class: 'quiz-score' }, h('strong', null, String(score)), ` / ${questions.length}`),
        h('p', { class: 'quiz-end-msg' }, verdict(score, questions.length)),
        missed.length
          ? h(
              'div',
              { class: 'quiz-missed' },
              h('h3', { class: 'section-title' }, 'À revoir'),
              h(
                'ul',
                { class: 'quiz-missed-list' },
                missed.map((q) => h('li', null, h('span', null, q.q), h('span', { class: 'muted small' }, ` Réponse : ${q.options[q.answer]}. `), refButton(q.ref, true))),
              ),
            )
          : null,
        h(
          'div',
          { class: 'row wrap center' },
          h('button', { class: 'btn primary', onclick: () => go(route.mode === 'mix' ? `/quiz/melange/${route.niveau}` : `/quiz/${route.id}`) }, 'Rejouer'),
          h('a', { class: 'btn', href: '#/quiz' }, 'Autres quiz'),
        ),
      ),
    );
    stage.querySelector('.quiz-score').setAttribute('tabindex', '-1');
    stage.querySelector('.quiz-score').focus();
  }

  if (!questions.length) {
    stage.replaceChildren(h('p', { class: 'muted' }, 'Aucune question pour ce niveau.'));
  } else showQuestion();

  const el = h('div', { class: 'page quiz-play' }, progress, stage);
  return { title, el };
}

/** Bouton qui affiche le passage biblique dans une feuille, sans quitter la partie. */
function refButton(ref, small = false) {
  return h(
    'button',
    { class: small ? 'link-btn' : 'btn', onclick: () => showPassage(ref) },
    small ? ref : [icon(ICONS.nt), h('span', null, `Lire ${ref}`)],
  );
}

async function showPassage(ref) {
  const r = parseReference(ref);
  if (!r.ok) return;
  const version = settings().version;
  const { verses } = await getPassage(version, r);
  const target = `/l/${version}/${r.book}/${r.chapter}${r.vStart ? `/${r.vStart}-${r.vEnd}` : ''}`;
  let s = null;
  const body = h(
    'div',
    { class: 'sheet-body' },
    h(
      'div',
      { class: 'passage quiz-passage' },
      verses.length
        ? verses.map((v) => h('p', null, h('sup', { class: 'vn' }, String(v.n)), ' ', v.t))
        : h('p', { class: 'muted' }, 'Passage absent de cette version.'),
    ),
    h(
      'div',
      { class: 'row end' },
      h(
        'a',
        { class: 'btn', href: '#' + target, onclick: (e) => (e.preventDefault(), s.close(), go(target)) },
        'Ouvrir dans la lecture',
      ),
    ),
  );
  s = sheet(`${formatRef(r)} · ${VERSIONS[version].short}`, body);
}
