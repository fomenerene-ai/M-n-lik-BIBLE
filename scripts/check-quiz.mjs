// Vérifie les quiz : champs obligatoires, choix distincts, références analysables, typographie.
// Usage : npm run check:quiz
import fs from 'node:fs';
import path from 'node:path';
import { parseReference } from '../src/core/reference.js';
import { getBook } from '../src/core/books.js';

const DIR = 'public/quiz';
let errors = 0;
let total = 0;
const fail = (f, msg) => {
  errors++;
  console.error(`✗ ${f} : ${msg}`);
};

function checkRef(f, ref) {
  const r = parseReference(ref.split('-')[0].trim());
  if (!r.ok || !r.chapter) return fail(f, `référence invalide « ${ref} »`);
  if (r.chapter > getBook(r.book).chapters) fail(f, `chapitre hors du livre « ${ref} »`);
}

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');
for (const f of files) {
  let s;
  try {
    s = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  } catch (e) {
    fail(f, `JSON invalide (${e.message})`);
    continue;
  }
  for (const k of ['id', 'nom', 'groupe', 'ordre', 'questions']) if (s[k] === undefined) fail(f, `champ manquant « ${k} »`);
  if (s.id !== f.replace(/\.json$/, '')) fail(f, 'id différent du nom de fichier');
  if (!Array.isArray(s.questions) || s.questions.length < 6) fail(f, 'moins de 6 questions');
  for (const q of s.questions || []) {
    total++;
    const where = `${f} « ${(q.q || '').slice(0, 40)}… »`;
    if (![1, 2, 3].includes(q.niveau)) fail(where, 'niveau 1, 2 ou 3 attendu');
    if (!q.q || !q.explication || !q.ref) fail(where, 'question, explication ou référence manquante');
    if (q.type === 'qcm') {
      if (!Array.isArray(q.choix) || q.choix.length !== 4) fail(where, '4 choix attendus');
      else if (new Set(q.choix).size !== 4) fail(where, 'choix en double');
    } else if (q.type === 'vf') {
      if (typeof q.reponse !== 'boolean') fail(where, 'réponse vrai/faux manquante');
    } else fail(where, `type inconnu « ${q.type} »`);
    for (const t of [q.q, q.explication, ...(q.choix || [])]) if (/[—–]/.test(t || '')) fail(where, 'tiret long');
    if (q.ref) checkRef(where, q.ref);
  }
}
console.log(`${files.length} quiz, ${total} questions vérifiées, ${errors} erreur(s).`);
process.exit(errors ? 1 : 0);
