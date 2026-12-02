// Plans de lecture : liste des plans, puis suivi jour par jour.

import { h, icon, toast, confirmDialog } from '../ui.js';
import { ICONS } from '../icons.js';
import { go } from '../router.js';
import { settings, setSetting } from '../core/userdata.js';
import { PLANS, getPlan, readingLabel, isoDay, scheduledDay, nextDay, progress, toggleDay, lateBy } from '../core/plans.js';

const states = () => settings().plans || {};

async function saveState(id, state) {
  const all = { ...states() };
  if (state) all[id] = state;
  else delete all[id];
  await setSetting('plans', all);
}

export function progressBar(percent, label) {
  return h(
    'div',
    { class: 'meter', role: 'progressbar', 'aria-label': label, 'aria-valuenow': String(percent), 'aria-valuemin': '0', 'aria-valuemax': '100' },
    h('span', { style: { width: `${percent}%` } }),
  );
}

/** Résumé d'un plan suivi, pour l'accueil : {plan, state, day, label, percent} ou null. */
export function activePlan() {
  const entries = Object.entries(states());
  if (!entries.length) return null;
  const [id, state] = entries.sort((a, b) => (a[1].start < b[1].start ? 1 : -1))[0];
  const plan = getPlan(id);
  if (!plan) return null;
  const day = nextDay(state, plan.days.length);
  return { plan, state, day, label: day ? readingLabel(plan.days[day - 1]) : null, ...progress(state, plan.days.length) };
}

export function renderPlans() {
  const el = h(
    'div',
    { class: 'page plans' },
    h('p', { class: 'lead muted' }, 'Choisissez un parcours : l’application vous indique la lecture du jour et garde votre progression.'),
    h(
      'ul',
      { class: 'plan-list', role: 'list' },
      PLANS.map((p) => {
        const plan = getPlan(p.id);
        const st = states()[p.id];
        const pr = st ? progress(st, plan.days.length) : null;
        return h(
          'li',
          null,
          h(
            'a',
            { class: 'card plan-card', href: `#/plans/${p.id}` },
            h('span', { class: 'plan-ico', 'aria-hidden': 'true' }, icon(ICONS.plan)),
            h(
              'span',
              { class: 'plan-body' },
              h('strong', { class: 'plan-title' }, p.title),
              h('span', { class: 'muted small' }, p.desc),
              pr
                ? h('span', { class: 'plan-status' }, progressBar(pr.percent, `Progression : ${pr.percent} %`), h('span', { class: 'small' }, `${pr.done} / ${pr.total} jours`))
                : h('span', { class: 'tag' }, `${plan.days.length} jours`),
            ),
          ),
        );
      }),
    ),
  );
  return { title: 'Plans de lecture', el };
}

export function renderPlan(route) {
  const plan = getPlan(route.id);
  if (!plan) throw new Error('Plan introuvable.');
  const total = plan.days.length;
  const version = settings().version;
  let state = states()[plan.id];

  const link = ({ b, c }) => `#/l/${version}/${b}/${c}`;
  const readingLinks = (day) =>
    h(
      'span',
      { class: 'reading-links' },
      plan.days[day - 1].map(({ b, c }, i) => [i ? ' ' : null, h('a', { class: 'chip-link', href: link({ b, c }) }, readingLabel([{ b, c }]))]),
    );

  if (!state) {
    const el = h(
      'div',
      { class: 'page plan' },
      h(
        'section',
        { class: 'card plan-intro' },
        h('h2', { class: 'card-title' }, plan.title),
        h('p', null, plan.desc),
        h('p', { class: 'muted small' }, `Premier jour : ${readingLabel(plan.days[0])}.`),
        h(
          'button',
          {
            class: 'btn primary',
            onclick: async () => {
              await saveState(plan.id, { start: isoDay(), done: [] });
              toast('Plan commencé');
              go(`/plans/${plan.id}`);
            },
          },
          'Commencer aujourd’hui',
        ),
      ),
      h('h3', { class: 'section-title' }, 'Programme'),
      h('ol', { class: 'plan-days preview' }, plan.days.slice(0, 7).map((d, i) => h('li', null, h('span', { class: 'day-n' }, `Jour ${i + 1}`), readingLabel(d)))),
      h('p', { class: 'muted small' }, `… et ainsi de suite jusqu’au jour ${total}.`),
    );
    return { title: plan.title, el };
  }

  const pr = progress(state, total);
  const next = nextDay(state, total);
  const today = scheduledDay(state, total);
  const late = lateBy(state, total);

  const toggle = async (day) => {
    state = toggleDay(state, day);
    await saveState(plan.id, state);
    go(`/plans/${plan.id}`);
  };

  const todayCard = next
    ? h(
        'section',
        { class: 'card plan-today' },
        h('p', { class: 'eyebrow' }, next === today ? 'Lecture du jour' : `Jour ${next} à lire`),
        h('h2', { class: 'card-title' }, `Jour ${next} · ${readingLabel(plan.days[next - 1])}`),
        readingLinks(next),
        h(
          'div',
          { class: 'row wrap' },
          h('a', { class: 'btn', href: link(plan.days[next - 1][0]) }, icon(ICONS.book), h('span', null, 'Lire')),
          h('button', { class: 'btn primary', onclick: () => toggle(next) }, icon(ICONS.check), h('span', null, 'Marquer comme lu')),
        ),
        late > 1 ? h('p', { class: 'muted small' }, `${late} jours de retard sur le calendrier : rien ne presse, reprenez à votre rythme.`) : null,
      )
    : h('section', { class: 'card plan-today' }, h('h2', { class: 'card-title' }, 'Plan terminé'), h('p', null, 'Bravo, vous avez lu tout le parcours.'));

  const days = h(
    'ol',
    { class: 'plan-days' },
    plan.days.map((d, i) => {
      const n = i + 1;
      const done = state.done.includes(n);
      return h(
        'li',
        { class: done ? 'done' : n === next ? 'next' : '' },
        h(
          'label',
          { class: 'day-check' },
          h('input', { type: 'checkbox', checked: done, onchange: () => toggle(n), 'aria-label': `Jour ${n} lu` }),
          h('span', { class: 'day-n' }, `Jour ${n}`),
        ),
        h('a', { href: link(d[0]) }, readingLabel(d)),
      );
    }),
  );

  const el = h(
    'div',
    { class: 'page plan' },
    h(
      'div',
      { class: 'plan-head' },
      h('div', { class: 'row between wrap' }, h('strong', null, plan.title), h('span', { class: 'small muted nowrap' }, `${pr.done} / ${total} jours · ${pr.percent} %`)),
      progressBar(pr.percent, `Progression : ${pr.percent} %`),
    ),
    todayCard,
    h('h3', { class: 'section-title' }, 'Tous les jours'),
    days,
    h(
      'div',
      { class: 'row end' },
      h(
        'button',
        {
          class: 'btn danger small',
          onclick: async () => {
            if (!(await confirmDialog('Arrêter ce plan et effacer sa progression ?', 'Arrêter'))) return;
            await saveState(plan.id, null);
            go('/plans');
          },
        },
        'Arrêter ce plan',
      ),
    ),
  );
  return { title: plan.title, el };
}
