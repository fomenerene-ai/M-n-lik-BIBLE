# Architecture technique : logiciel de business plan

Cible : étudiants et jeunes entrepreneurs, Afrique francophone.
Pays de lancement : Cameroun (CEMAC, XAF).
Plateforme : web app responsive.

## 1. Découpage des versions

| Version | Contenu |
|---|---|
| V1 | Onboarding, parcours guidé, idée et validation, étude de marché, stratégie, prévisionnel financier complet, document final, exports PDF, Word, Excel, spécificités Cameroun (OHADA, SYSCOHADA, XAF, fiscalité, CNPS), paiement Mobile Money, freemium |
| V2 | Assistant IA (8 fonctions), export PowerPoint, Google Docs et Sheets, lien de partage, one-pager, autres pays CEMAC et UEMOA, vidéos pédagogiques |
| V3 | Application mobile, mode hors ligne avec synchronisation, multilingue (anglais pour le Cameroun anglophone en priorité) |

Exclus du produit : juridique et administratif (hors statuts OHADA), collaboration, espace pédagogique, gamification.

## 2. Stack

| Couche | Choix | Raison |
|---|---|---|
| Langage | TypeScript partout | Un seul langage, types partagés front, back, calculs |
| Monorepo | pnpm workspaces + Turborepo | Moteur de calcul et exports réutilisables par web, worker, mobile V3 |
| Front + API | Next.js (App Router) | Rendu serveur, pages légères pour connexions lentes |
| UI | Tailwind CSS + composants maison | Bundle réduit |
| Formulaires | React Hook Form + Zod | Validation partagée client et serveur |
| Base de données | PostgreSQL + Prisma | Relationnel, JSONB pour les réponses du parcours |
| File d'attente | BullMQ + Redis | Exports lourds hors requête HTTP |
| Auth | Auth.js : lien magique email + Google | Pas de mot de passe à gérer |
| Stockage fichiers | S3 compatible (logos, exports) | Liens signés temporaires |
| PDF | HTML rendu puis Playwright (Chromium) | Même gabarit que la prévisualisation |
| Word | bibliothèque `docx` | Fichier natif modifiable |
| Excel | `exceljs` | Formules actives écrites cellule par cellule |
| Graphiques | SVG généré côté serveur | Identiques à l'écran et dans les exports |
| Paiement | Agrégateur Mobile Money (Orange Money, MTN MoMo Cameroun) | À choisir : Campay, Notch Pay ou CinetPay, comparer frais et API |
| IA (V2) | API Claude | Rédaction, critique, cohérence |
| Hébergement | Conteneurs Docker, région proche (Europe de l'Ouest ou Afrique) | Latence acceptable depuis Douala et Yaoundé |

Versions exactes : à figer à l'initialisation du dépôt (dernières LTS stables).

## 3. Carte des modules

```
apps/
  web/                         Next.js : écrans + API
    app/(auth)/                connexion, inscription
    app/onboarding/            profil, questionnaire initial, pays, devise
    app/projets/[id]/etapes/   parcours guidé (une route par étape)
    app/projets/[id]/finance/  saisie hypothèses, tableaux, graphiques
    app/projets/[id]/document/ prévisualisation, modèles, sections, export
    app/api/                   route handlers (projets, réponses, exports, paiements, webhooks)
  worker/                      jobs BullMQ : exports, envoi email

packages/
  parcours/                    définition des étapes et questions
  finance/                     moteur de calcul (fonctions pures)
  pays/                        paramètres pays (Cameroun en V1)
  document/                    assemblage du BP en arbre de contenu
  export/                      rendu PDF, DOCX, XLSX
  db/                          schéma Prisma, accès données
  ui/                          composants partagés
  ia/                          (V2) prompts et appels Claude
```

## 4. Fonctions clés et dépendances

### packages/parcours
- `etapes: Etape[]` : liste ordonnée (id, titre, questions, aide, exemples, lexique)
- `questionsPour(etape, secteur, niveau)` : filtre selon secteur et niveau d'accompagnement
- `completude(reponses, etape)` : pourcentage et statut vert, orange, rouge
- `aRevoir(reponses)` : questions marquées « je ne sais pas encore »
- Dépend de : `zod`

### packages/finance
- `calculerProjet(hypotheses, paramsPays): ResultatFinancier` : point d'entrée unique
- `planFinancement(besoins, ressources)`
- `previsionCA(produits, croissance, mois)` : série mensuelle par produit
- `charges(fixes, variables, ca)`
- `masseSalariale(postes, paramsPays.cotisations)`
- `amortissements(investissements, paramsPays.durees)`
- `compteResultat(series)` : format SYSCOHADA (soldes intermédiaires)
- `bilan(resultat, financement)`
- `tresorerie(series, delaisPaiement)` : mensuel année 1, annuel ensuite
- `bfr(ca, delaisClients, delaisFournisseurs, stocks)`
- `seuilRentabilite(chargesFixes, tauxMargeVariable)`
- `indicateurs(resultat)` : marge brute, EBE, CAF, ROI
- `emprunt(montant, taux, duree)` : tableau d'amortissement
- `scenarios(hypotheses, coefficients)` : pessimiste, réaliste, optimiste
- `sensibilite(hypotheses, variable, plage)`
- `alertes(resultat)` : trésorerie négative, marge irréaliste, croissance excessive
- Dépend de : `packages/pays`, `decimal.js` (pas de flottants pour l'argent)
- Règle : aucune dépendance à la base ni au réseau, testable à 100 %

### packages/pays
- `cameroun: ParamsPays` : devise XAF, IS, minimum de perception, TVA, patente, CNPS (taux par branche, plafonds), durées d'amortissement, statuts OHADA proposés, guichet de création, aides locales
- `paramsPour(codePays, annee)` : paramètres datés par année fiscale
- Données à saisir depuis les textes officiels (Code général des impôts, loi de finances de l'année, CNPS) puis à revalider chaque année

### packages/document
- `assemblerBP(projet, reponses, resultat, options)` : arbre de sections
- `resumeExecutif(projet, resultat)` : V1 par gabarit, V2 par IA
- `filtrerSections(arbre, choix)`
- `versionDestinataire(arbre, cible)` : banque, investisseur, jury
- `annexes(resultat)`
- Dépend de : `packages/finance`, `packages/parcours`

### packages/export
- `exporterPDF(arbre, theme)` : HTML puis Playwright
- `exporterDOCX(arbre, theme)`
- `exporterXLSX(hypotheses, paramsPays)` : feuilles Hypothèses, CA, Charges, Salaires, Résultat, Bilan, Trésorerie, avec formules qui référencent la feuille Hypothèses
- Dépend de : `packages/document`, `packages/finance`
- Test obligatoire : valeurs calculées par Excel égales aux valeurs du moteur `finance`

### apps/web/app/api
- `POST /projets`, `GET/PATCH /projets/:id`
- `PUT /projets/:id/reponses/:etape` : sauvegarde automatique (debounce côté client)
- `PUT /projets/:id/hypotheses`, `GET /projets/:id/finance` (recalcul à la volée)
- `POST /projets/:id/exports` : crée un job, renvoie son id
- `GET /exports/:id` : statut et lien signé
- `POST /paiements`, `POST /webhooks/paiement` : signature vérifiée, idempotence

## 5. Modèle de données

```
User(id, email, nom, profil, niveau, pays, devise, plan, createdAt)
Projet(id, userId, nom, secteur, stade, objectif, pays, devise, logoUrl, theme, createdAt, updatedAt)
Reponse(id, projetId, etapeId, data JSONB, version, aRevoir[], updatedAt)
Hypotheses(id, projetId, data JSONB, schemaVersion, updatedAt)
Export(id, projetId, format, options JSONB, statut, fichierUrl, createdAt)
Abonnement(id, userId, plan, debut, fin, statut)
Paiement(id, userId, montant, devise, operateur, refExterne, statut, createdAt)
ParamsPays(code, annee, data JSONB, source, valideLe)
```

Le résultat financier n'est pas stocké : il est recalculé depuis `Hypotheses`. Source de vérité unique.

## 6. Flux principaux

1. **Saisie** : formulaire, debounce 800 ms, `PUT reponses`, indicateur « enregistré ».
2. **Finance** : modification d'une hypothèse, `calculerProjet` exécuté côté client pour l'affichage instantané, validé côté serveur à l'enregistrement.
3. **Export** : `POST exports`, job BullMQ, worker génère le fichier, dépôt S3, lien signé, email optionnel.
4. **Paiement** : choix du plan, redirection agrégateur, webhook, activation du plan, déblocage des exports premium.

## 7. Contraintes connexions lentes

- Pages rendues côté serveur, JavaScript minimal par étape.
- Budget : première page sous 200 Ko transférés.
- Images en WebP, polices système ou une seule police.
- Sauvegarde locale du brouillon (IndexedDB) si la requête échoue, renvoi au retour du réseau.
- Exports envoyés par lien, jamais en pièce jointe lourde.

## 8. Sécurité et données

- HTTPS partout, chiffrement des données au repos (base et S3).
- Contrôle d'accès : chaque requête vérifie `projet.userId`.
- Aucune donnée de projet envoyée à l'IA sans action de l'utilisateur (V2), option de non-conservation côté fournisseur.
- Export complet des données (JSON + fichiers) et suppression définitive du compte.
- Conformité : loi camerounaise sur la cybersécurité et la protection des données personnelles, à faire valider par un juriste.

## 9. Qualité

- Tests unitaires du moteur `finance` sur des cas réels (commerce, service, restauration).
- Test de concordance Excel et moteur.
- Tests de bout en bout Playwright sur le parcours complet jusqu'à l'export.
- Intégration continue : lint, types, tests à chaque push.

## 10. Points à trancher

- Agrégateur Mobile Money : Campay, Notch Pay ou CinetPay.
- Hébergeur et région.
- Prix des plans en XAF.
- Source et responsable de la mise à jour annuelle des paramètres fiscaux du Cameroun.
