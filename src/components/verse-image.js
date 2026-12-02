// Feuille « verset en image » : aperçu, choix du style, partage ou enregistrement.

import { h, icon, sheet, toast } from '../ui.js';
import { ICONS } from '../icons.js';
import { drawCard, CARD_STYLES } from '../core/verse-card.js';

let lastStyle = 'parchemin';

const fileName = (ref) =>
  `verset-${ref.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;

/** @param o.text texte du ou des versets, o.ref référence lisible, o.version libellé de la version */
export function openVerseImage({ text, ref, version }) {
  const canvas = document.createElement('canvas');
  const img = h('img', { class: 'card-preview', alt: `Image du verset ${ref}` });
  let blob = null;

  const render = async () => {
    await drawCard(canvas, { text, ref, version, style: lastStyle });
    blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    if (img.src) URL.revokeObjectURL(img.src);
    img.src = URL.createObjectURL(blob);
  };

  const styles = h(
    'div',
    { class: 'segmented', role: 'group', 'aria-label': 'Style de l’image' },
    Object.entries(CARD_STYLES).map(([id, st]) =>
      h(
        'button',
        {
          class: id === lastStyle ? 'on' : '',
          'aria-pressed': id === lastStyle ? 'true' : 'false',
          onclick: async (e) => {
            lastStyle = id;
            for (const b of styles.children) {
              const on = b === e.currentTarget;
              b.classList.toggle('on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            }
            await render();
          },
        },
        st.label,
      ),
    ),
  );

  const save = () => {
    if (!blob) return;
    const a = h('a', { href: img.src, download: fileName(ref) });
    document.body.append(a);
    a.click();
    a.remove();
    toast('Image enregistrée');
  };

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName(ref), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: ref, text: `${ref} (${version})` });
      } catch (e) {
        if (e.name !== 'AbortError') toast('Partage impossible');
      }
    } else save();
  };

  const body = h(
    'div',
    { class: 'sheet-body verse-image' },
    h('div', { class: 'card-frame' }, img),
    h('div', { class: 'row between wrap' }, styles),
    h(
      'div',
      { class: 'row wrap end' },
      h('button', { class: 'btn', onclick: save }, icon(ICONS.download), h('span', null, 'Enregistrer')),
      h('button', { class: 'btn primary', onclick: share }, icon(ICONS.share), h('span', null, 'Partager')),
    ),
  );
  sheet('Verset en image', body, { onClose: () => img.src && URL.revokeObjectURL(img.src) });
  render();
}
