// Mémorisation de versets : liste des cartes et séance de révision.

import { h, icon, toast, confirmDialog } from '../ui.js';
import { ICONS } from '../icons.js';
import { go } from '../router.js';
import { settings, memoCards, saveMemo } from '../core/userdata.js';
import { getPassage } from '../core/bible.js';
import { formatRef } from '../core/reference.js';
import { VERSIONS } from '../core/versions.js';
import { newCard, dueCards, review, initials, MAX_BOX } from '../core/memo.js';
import { isoDay } from '../core/plans.js';

const refOf = (c) => ({ book: c.b, chapter: c.c, vStart: c.vs, vEnd: c.ve });

async function cardText(card) {
  const { verses } = await getPassage(settings().version, refOf(card));
  return verses.map((v) => v.t).join(' ');
}

/** Ajoute un passage aux cartes ; renvoie false s'il y est déjà. */
export async function addToMemo(ref) {
  const cards = memoCards();
  const card = newCard(ref);
  if (cards.some((c) => c.id === card.id)) return false;
  await saveMemo([...cards, card]);
  return true;
}

const dateLabel = (iso) => {
  const today = isoDay();
  if (iso <= today) return 'à réviser';
  const [y, m, d] = iso.split('-').map(Number);
  return `le ${new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
};

export function renderMemo() {
  const cards = memoCards();
  const due = dueCards(cards);

  const el = h(
    'div',
    { class: 'page memo' },
    h(
      'section',
      { class: 'card memo-hero' },
      h('div', { class: 'memo-count' }, h('strong', null, String(due.length)), h('span', null, due.length > 1 ? 'versets à réviser' : 'verset à réviser')),
      h(
        'p',
        { class: 'muted small' },
        'Chaque verset revient de plus en plus espacé quand vous le savez : 1, 2, 4, 8, 16 puis 32 jours.',
      ),
      due.length
        ? h('a', { class: 'btn primary', href: '#/memoriser/revision' }, 'Commencer la révision')
        : h('p', { class: 'muted' }, cards.length ? 'Rien à réviser aujourd’hui. Revenez demain !' : 'Aucun verset pour l’instant.'),
    ),
    h('h2', { class: 'section-title' }, `Mes versets (${cards.length})`),
    cards.length
      ? h(
          'ul',
          { class: 'memo-list', role: 'list' },
          [...cards]
            .sort((a, b) => (a.due < b.due ? -1 : 1))
            .map((c) =>
              h(
                'li',
                { class: 'memo-item' },
                h('a', { href: `#/l/${settings().version}/${c.b}/${c.c}/${c.vs}-${c.ve}` }, formatRef(refOf(c))),
                h(
                  'span',
                  { class: 'memo-level', title: `Niveau ${c.box + 1} sur ${MAX_BOX + 1}` },
                  Array.from({ length: MAX_BOX + 1 }, (_, i) => h('i', { class: i <= c.box ? 'on' : '' })),
                  h('span', { class: 'sr-only' }, `Niveau ${c.box + 1} sur ${MAX_BOX + 1}`),
                ),
                h('span', { class: 'muted small' }, dateLabel(c.due)),
                h(
                  'button',
                  {
                    class: 'btn-icon',
                    'aria-label': `Retirer ${formatRef(refOf(c))}`,
                    onclick: async () => {
                      if (!(await confirmDialog(`Retirer ${formatRef(refOf(c))} de vos versets ?`, 'Retirer'))) return;
                      await saveMemo(memoCards().filter((x) => x.id !== c.id));
                      go('/memoriser');
                    },
                  },
                  icon(ICONS.trash),
                ),
              ),
            ),
        )
      : h(
          'p',
          { class: 'muted' },
          'Pour ajouter un verset, touchez-le pendant la lecture puis choisissez « Mémoriser ».',
        ),
  );
  return { title: 'Mémoriser', el };
}

export async function renderMemoReview() {
  const queue = dueCards(memoCards());
  let i = 0;
  let known = 0;
  const stage = h('div', { class: 'memo-stage' });
  const counter = h('p', { class: 'small muted' });

  async function show() {
    if (i >= queue.length) return end();
    const card = queue[i];
    counter.textContent = `Verset ${i + 1} sur ${queue.length}`;
    const text = await cardText(card);
    const ref = formatRef(refOf(card));
    const hidden = h('p', { class: 'memo-hint' }, initials(text));
    const answer = h('p', { class: 'memo-text', hidden: true }, text);
    const grade = h('div', { class: 'row wrap center', hidden: true });
    const reveal = h(
      'button',
      {
        class: 'btn primary',
        onclick: () => {
          answer.hidden = false;
          hidden.hidden = true;
          reveal.hidden = true;
          grade.hidden = false;
          grade.querySelector('button').focus();
        },
      },
      'Afficher le verset',
    );
    const rate = async (ok) => {
      if (ok) known++;
      const cards = memoCards().map((c) => (c.id === card.id ? review(c, ok) : c));
      await saveMemo(cards);
      i++;
      show();
    };
    grade.replaceChildren(
      h('button', { class: 'btn', onclick: () => rate(false) }, 'À revoir'),
      h('button', { class: 'btn primary', onclick: () => rate(true) }, 'Je le savais'),
    );
    stage.replaceChildren(
      h(
        'article',
        { class: 'card memo-card' },
        h('h2', { class: 'memo-ref', tabindex: '-1' }, ref),
        h('p', { class: 'muted small' }, `${VERSIONS[settings().version].label} · récitez le verset, puis vérifiez`),
        hidden,
        answer,
        reveal,
        grade,
      ),
    );
    stage.querySelector('.memo-ref').focus();
  }

  function end() {
    counter.textContent = '';
    stage.replaceChildren(
      h(
        'section',
        { class: 'card quiz-end' },
        h('p', { class: 'quiz-score', tabindex: '-1' }, h('strong', null, String(known)), ` / ${queue.length}`),
        h('p', { class: 'quiz-end-msg' }, queue.length ? 'Révision terminée. Les versets reviendront au bon moment.' : 'Rien à réviser pour aujourd’hui.'),
        h('div', { class: 'row center' }, h('a', { class: 'btn primary', href: '#/memoriser' }, 'Mes versets')),
      ),
    );
    stage.querySelector('.quiz-score').focus();
    if (queue.length) toast('Révision enregistrée');
  }

  await show();
  return { title: 'Révision', el: h('div', { class: 'page memo-review' }, counter, stage) };
}
