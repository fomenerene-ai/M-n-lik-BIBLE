// Quiz sur les personnages bibliques : tirage des questions et correction.
// Les fichiers public/quiz/<id>.json donnent le bon choix en premier ; l'ordre est mélangé à l'affichage.

export const NIVEAUX = {
  1: { id: 1, label: 'Facile' },
  2: { id: 2, label: 'Moyen' },
  3: { id: 3, label: 'Difficile' },
};

export const ROUND = 10; // questions par partie mélangée

/** Mélange de Fisher-Yates (copie). rnd : fonction aléatoire injectable pour les tests. */
export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Prépare une question pour l'affichage : choix mélangés et index de la bonne réponse.
 * @returns {{q, options:string[], answer:number, ref, explication, nom?}}
 */
export function prepare(question, rnd = Math.random, nom = null) {
  if (question.type === 'vf') {
    return { ...question, nom, options: ['Vrai', 'Faux'], answer: question.reponse ? 0 : 1 };
  }
  const order = shuffle([0, 1, 2, 3], rnd);
  return { ...question, nom, options: order.map((i) => question.choix[i]), answer: order.indexOf(0) };
}

/** Partie sur un personnage : toutes ses questions, dans un ordre aléatoire. */
export function roundForPerson(quiz, rnd = Math.random) {
  return shuffle(quiz.questions, rnd).map((q) => prepare(q, rnd));
}

/**
 * Partie mélangée : `n` questions d'un niveau, tirées parmi tous les personnages,
 * au plus deux par personnage pour varier.
 */
export function roundMixed(quizzes, niveau, n = ROUND, rnd = Math.random) {
  const pool = [];
  for (const z of quizzes) for (const q of z.questions) if (q.niveau === niveau) pool.push({ q, nom: z.nom });
  const out = [];
  const perPerson = new Map();
  for (const item of shuffle(pool, rnd)) {
    const c = perPerson.get(item.nom) || 0;
    if (c >= 2) continue;
    perPerson.set(item.nom, c + 1);
    out.push(prepare(item.q, rnd, item.nom));
    if (out.length === n) break;
  }
  return out;
}

/** Appréciation du score. */
export function verdict(score, total) {
  const r = total ? score / total : 0;
  if (r === 1) return 'Parfait ! Vous connaissez ces récits sur le bout des doigts.';
  if (r >= 0.8) return 'Excellent résultat.';
  if (r >= 0.5) return 'Bien joué. Relisez les passages des questions manquées.';
  return 'Les références vous aideront à progresser. Réessayez !';
}
