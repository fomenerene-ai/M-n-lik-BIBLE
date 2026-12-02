// Carte « verset en image » : mise en page du texte et dessin sur un canvas carré.

export const CARD = 1080; // côté de l'image, en pixels

export const CARD_STYLES = {
  parchemin: { label: 'Parchemin', bg: ['#f7ecd4', '#e6cfa2'], text: '#3a2410', accent: '#7a3f0e', frame: 'rgba(122, 63, 14, 0.35)' },
  sombre: { label: 'Nuit', bg: ['#26201a', '#0f0c0a'], text: '#f4e8d2', accent: '#e3a76d', frame: 'rgba(227, 167, 109, 0.35)' },
};

/** Coupe un texte en lignes d'au plus `width` (mesure : fonction texte → largeur). */
export function wrapLines(measure, text, width) {
  const lines = [];
  let cur = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && measure(next) > width) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Plus grande taille de police (entre max et min) pour que le texte tienne dans la boîte.
 * measureAt(size) renvoie une fonction de mesure pour cette taille.
 */
export function fitText(measureAt, text, { width, height, max = 72, min = 28, lineHeight = 1.38 }) {
  for (let size = max; size >= min; size -= 2) {
    const lines = wrapLines(measureAt(size), text, width);
    if (lines.length * size * lineHeight <= height) return { size, lines, lineHeight };
  }
  // Texte très long : taille minimale, lignes en trop remplacées par une ellipse
  const lines = wrapLines(measureAt(min), text, width);
  const keep = Math.max(1, Math.floor(height / (min * lineHeight)));
  if (lines.length > keep) {
    lines.length = keep;
    lines[keep - 1] = lines[keep - 1].replace(/\s*\S*$/, '') + ' …';
  }
  return { size: min, lines, lineHeight };
}

const SERIF = "'Source Serif 4', Georgia, serif";

/** Dessine la carte sur le canvas (redimensionné à CARD × CARD). */
export async function drawCard(canvas, { text, ref, version, style = 'parchemin' }) {
  const s = CARD_STYLES[style] || CARD_STYLES.parchemin;
  if (document.fonts && document.fonts.load) {
    await Promise.all([
      document.fonts.load(`italic 400 48px 'Source Serif 4'`),
      document.fonts.load(`600 40px 'Source Serif 4'`),
    ]).catch(() => {});
  }
  canvas.width = CARD;
  canvas.height = CARD;
  const ctx = canvas.getContext('2d');

  // Fond dégradé et halo
  const g = ctx.createLinearGradient(0, 0, CARD, CARD);
  g.addColorStop(0, s.bg[0]);
  g.addColorStop(1, s.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CARD, CARD);
  const halo = ctx.createRadialGradient(CARD / 2, CARD * 0.42, 40, CARD / 2, CARD / 2, CARD * 0.7);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, CARD, CARD);

  // Double cadre
  ctx.strokeStyle = s.frame;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, CARD - 96, CARD - 96);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, CARD - 124, CARD - 124);

  // Ornement : losange entre deux filets
  const orn = (y) => {
    ctx.strokeStyle = s.accent;
    ctx.fillStyle = s.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CARD / 2 - 130, y);
    ctx.lineTo(CARD / 2 - 22, y);
    ctx.moveTo(CARD / 2 + 22, y);
    ctx.lineTo(CARD / 2 + 130, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(CARD / 2, y - 10);
    ctx.lineTo(CARD / 2 + 10, y);
    ctx.lineTo(CARD / 2, y + 10);
    ctx.lineTo(CARD / 2 - 10, y);
    ctx.closePath();
    ctx.fill();
  };

  // Texte du verset, centré
  const boxW = CARD - 240;
  const boxH = CARD - 480;
  const measureAt = (size) => {
    ctx.font = `italic 400 ${size}px ${SERIF}`;
    return (t) => ctx.measureText(t).width;
  };
  const quoted = `« ${text.trim()} »`;
  const { size, lines, lineHeight } = fitText(measureAt, quoted, { width: boxW, height: boxH });
  const blockH = lines.length * size * lineHeight;
  const top = 150 + (boxH - blockH) / 2;
  orn(top - 50);
  ctx.font = `italic 400 ${size}px ${SERIF}`;
  ctx.fillStyle = s.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, CARD / 2, top + size * lineHeight * (i + 0.5)));

  // Référence et version
  const refY = top + blockH + 70;
  ctx.font = `600 40px ${SERIF}`;
  ctx.fillStyle = s.accent;
  ctx.fillText(ref, CARD / 2, refY);
  ctx.font = `400 26px ${SERIF}`;
  ctx.globalAlpha = 0.75;
  ctx.fillText(version, CARD / 2, refY + 44);
  ctx.globalAlpha = 1;
  orn(refY + 100);

  // Signature discrète
  ctx.font = `400 22px ${SERIF}`;
  ctx.fillStyle = s.text;
  ctx.globalAlpha = 0.55;
  ctx.fillText('Ménélik Bible', CARD / 2, CARD - 96);
  ctx.globalAlpha = 1;
  return canvas;
}
