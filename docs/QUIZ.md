# Quiz : format des fichiers

Chaque personnage est un fichier `public/quiz/<id>.json`. L’index (`quiz/index.json`) est généré au
build : ajouter un personnage revient à ajouter un fichier.

```json
{
  "id": "moise",
  "nom": "Moïse",
  "groupe": "Exode et conquête",
  "ordre": 70,
  "questions": [
    { "type": "qcm", "niveau": 1, "q": "…", "choix": ["bonne réponse", "leurre", "leurre", "leurre"],
      "ref": "Exode 3:2", "explication": "…" },
    { "type": "vf", "niveau": 2, "q": "affirmation…", "reponse": true, "ref": "…", "explication": "…" }
  ]
}
```

- `groupe` et `ordre` classent les personnages par période (ordre croissant).
- `niveau` : 1 facile, 2 moyen, 3 difficile (quiz mélangé).
- QCM : la **première** proposition est la bonne ; l’ordre est mélangé à l’affichage.
- `ref` suit la numérotation de la Louis Segond 1910 ; elle s’ouvre dans une feuille pendant la partie.
- Pas de tiret long ni demi-cadratin dans les textes.

`npm run check:quiz` vérifie les champs, les quatre choix distincts, les niveaux, les références et
la typographie. Le contrôle tourne aussi dans la CI.
