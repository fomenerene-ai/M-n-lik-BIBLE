// Icônes originales en SVG (traits, couleur héritée du texte).

const svg = (body, vb = '0 0 48 48') =>
  `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS = {
  // Loupe posée sur une page
  search: svg(
    '<path d="M10 6h18l8 8v10"/><path d="M28 6v8h8"/><path d="M10 6v34h14"/><circle cx="32" cy="32" r="7"/><path d="M37 37l6 6"/><path d="M15 16h8M15 22h12M15 28h6"/>',
  ),
  // Deux tables de pierre arrondies
  ot: svg(
    '<path d="M6 40V16a7 7 0 0 1 14 0v24z"/><path d="M28 40V16a7 7 0 0 1 14 0v24z"/><path d="M10 20h6M10 26h6M10 32h6M32 20h6M32 26h6M32 32h6"/><path d="M4 42h40"/>',
  ),
  // Livre ouvert surmonté d'une croix
  nt: svg(
    '<path d="M24 16c-5-3-11-4-18-3v26c7-1 13 0 18 3 5-3 11-4 18-3V13c-7-1-13 0-18 3z"/><path d="M24 16v26"/><path d="M24 2v10M20 6h8"/>',
  ),
  // Ruban marque-page et étoile
  favorites: svg(
    '<path d="M12 4h24v40l-12-9-12 9z"/><path d="M24 12l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z"/>',
  ),
  // Écran avec rayon de projection
  projection: svg(
    '<rect x="4" y="6" width="40" height="26" rx="2"/><path d="M16 42h16M24 32v10"/><path d="M12 14h24M12 20h18M12 26h12"/>',
  ),
  // Bulle avec point d'interrogation (quiz)
  quiz: svg(
    '<path d="M8 8h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-10 8v-8H8a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z"/><path d="M19 17a5 5 0 1 1 7 4.6c-1.2.5-2 1.4-2 2.7V25"/><path d="M24 29.5v.5"/>',
  ),
  // Calendrier coché (plans de lecture)
  plan: svg('<rect x="6" y="9" width="36" height="33" rx="3"/><path d="M6 18h36M15 5v8M33 5v8"/><path d="M16 30l5 5 11-11"/>'),
  // Cerveau stylisé : deux lobes et sillons (mémorisation)
  memo: svg(
    '<path d="M24 8c-3-3-9-2-10 3-5 0-8 5-6 9-3 3-2 9 3 10 0 5 6 8 10 5 1 2 2 3 3 3V8z"/><path d="M24 8c3-3 9-2 10 3 5 0 8 5 6 9 3 3 2 9-3 10 0 5-6 8-10 5-1 2-2 3-3 3"/><path d="M16 18c2 0 4 1 4 4M32 18c-2 0-4 1-4 4M17 30c2-1 4 0 5 2M31 30c-2-1-4 0-5 2"/>',
  ),
  // Image encadrée (verset en image)
  image: svg('<rect x="5" y="8" width="38" height="32" rx="3"/><circle cx="17" cy="19" r="4"/><path d="M5 34l11-10 9 8 6-5 12 10"/>'),
  share: svg('<circle cx="36" cy="10" r="5"/><circle cx="12" cy="24" r="5"/><circle cx="36" cy="38" r="5"/><path d="M16.5 21.5l15-9M16.5 26.5l15 9"/>'),
  home: svg('<path d="M6 22L24 7l18 15"/><path d="M11 18v23h10V30h6v11h10V18"/>'),
  book: svg('<path d="M24 12c-5-3-11-4-18-3v29c7-1 13 0 18 3 5-3 11-4 18-3V9c-7-1-13 0-18 3z"/><path d="M24 12v29"/>'),
  check: svg('<path d="M10 25l9 9 19-20"/>'),
  // Engrenage simple
  settings: svg(
    '<circle cx="24" cy="24" r="6"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M9.9 38.1l4.2-4.2M33.9 14.1l4.2-4.2"/><circle cx="24" cy="24" r="13"/>',
  ),
  back: svg('<path d="M30 10L16 24l14 14"/>'),
  prev: svg('<path d="M30 10L16 24l14 14"/>'),
  next: svg('<path d="M18 10l14 14-14 14"/>'),
  prevBook: svg('<path d="M26 10L12 24l14 14M38 10L24 24l14 14"/>'),
  nextBook: svg('<path d="M10 10l14 14-14 14M22 10l14 14-14 14"/>'),
  bookmark: svg('<path d="M14 6h20v36l-10-8-10 8z"/>'),
  note: svg('<path d="M10 6h20l8 8v28H10z"/><path d="M16 22h16M16 28h16M16 34h10"/>'),
  copy: svg('<rect x="16" y="16" width="24" height="26" rx="2"/><path d="M32 16V8H8v26h8"/>'),
  play: svg('<path d="M14 8l26 16-26 16z"/>'),
  pause: svg('<path d="M16 8v32M32 8v32"/>'),
  stop: svg('<rect x="11" y="11" width="26" height="26" rx="2"/>'),
  // Haut-parleur et ondes (lecture vocale)
  listen: svg('<path d="M6 18h8l10-8v28l-10-8H6z"/><path d="M31 17a9 9 0 0 1 0 14M36 11a17 17 0 0 1 0 26"/>'),
  trash: svg('<path d="M8 12h32M18 12V6h12v6M12 12l2 30h20l2-30"/>'),
  up: svg('<path d="M10 30l14-14 14 14"/>'),
  down: svg('<path d="M10 18l14 14 14-14"/>'),
  plus: svg('<path d="M24 8v32M8 24h32"/>'),
  // Flèches circulaires (rechercher une mise à jour)
  refresh: svg('<path d="M40 24a16 16 0 0 1-28.3 10.3M8 24a16 16 0 0 1 28.3-10.3"/><path d="M36 6v8h-8M12 42v-8h8"/>'),
  // Flèche vers un plateau (installer)
  download: svg('<path d="M24 6v24M14 20l10 10 10-10"/><path d="M8 34v6h32v-6"/>'),
  // Cadran et éclat (écran Mise à jour)
  update: svg('<circle cx="24" cy="24" r="18"/><path d="M24 14v10l7 5"/><path d="M38 8l4-4M42 14h4M34 4v-4" />'),
  marker: svg('<path d="M30 6l12 12-20 20H10V26z"/><path d="M6 42h36"/>'),
};
