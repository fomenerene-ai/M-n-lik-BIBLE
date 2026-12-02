// Configuration Vite.
//  - base relative : l'application fonctionne à la racine comme dans un sous-dossier (GitHub Pages) ;
//  - index des quiz généré depuis public/quiz/*.json ;
//  - service worker généré avec la liste exacte des fichiers à précacher.

import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
const QUIZ_DIR = path.resolve('public/quiz');

// Index des quiz : une entrée par personnage, sans les questions.
function quizIndex() {
  const files = fs
    .readdirSync(QUIZ_DIR)
    .filter((f) => f.endsWith('.json') && f !== 'index.json')
    .sort();
  return files.map((f) => {
    const z = JSON.parse(fs.readFileSync(path.join(QUIZ_DIR, f), 'utf8'));
    const id = f.replace(/\.json$/, '');
    if (z.id !== id) throw new Error(`Quiz ${f} : id « ${z.id} » différent du nom de fichier`);
    const cle = z.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return { id, nom: z.nom, cle, ordre: z.ordre, groupe: z.groupe, n: z.questions.length };
  });
}

function quizPlugin() {
  return {
    name: 'quiz-index',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.split('?')[0].endsWith('/quiz/index.json')) {
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(quizIndex()));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'quiz/index.json', source: JSON.stringify(quizIndex()) });
    },
  };
}

function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, base));
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

function serviceWorkerPlugin() {
  let outDir = 'dist';
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files = walk(outDir).filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.startsWith('.'));
      const hash = crypto.createHash('sha256');
      for (const f of files.sort()) hash.update(f).update(fs.readFileSync(path.join(outDir, f)));
      const version = `${pkg.version}-${hash.digest('hex').slice(0, 10)}`;
      const list = files.map((f) => `./${f}`);
      const src = fs
        .readFileSync('src/sw-template.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(list, null, 2));
      fs.writeFileSync(path.join(outDir, 'sw.js'), src);
      console.log(`sw.js : ${list.length} fichiers précachés, version ${version}`);
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // Horodatage du build (UTC), affiché dans les réglages pour distinguer les mises à jour
    __BUILD_ID__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  plugins: [quizPlugin(), serviceWorkerPlugin()],
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
});
