# Finances perso (Excel + VBA)

Logiciel de gestion de finances personnelles dans Excel, piloté par VBA.
Cible : Excel Microsoft 365 sous Windows, devise euro.

État : **étape 1** (structure du classeur + formulaire de saisie).
Étapes suivantes prévues : catégorisation automatique et opérations récurrentes, budget et alertes, dashboard et épargne, sauvegardes et protection.

## Contenu de `src/`

| Fichier | Rôle |
|---|---|
| `modSetup.bas` | `InstallerClasseur` : crée feuilles, tables, listes, validations, accueil. Relançable sans perte de données. |
| `modSaisie.bas` | Points d'entrée : `OuvrirSaisie` (Ctrl+Maj+N), navigation entre feuilles. |
| `modTransactions.bas` | `EnregistrerTransaction` : écrit une opération (deux lignes liées pour un virement). |
| `modUtils.bas` | Constantes, performance, accès aux tables, paramètres, lecture des dates et montants, journal d'erreurs. |
| `clsTransaction.cls` | Objet opération + règles de validation. |
| `frmSaisie.txt` | Code du formulaire de saisie (contrôles créés par le code). |

Les fichiers sont encodés en Windows-1252 avec fins de ligne CRLF : c'est ce qu'attend l'éditeur VBA pour afficher correctement les accents. Sur GitHub, les accents de ces fichiers peuvent donc apparaître mal affichés. C'est normal.

## Installation (une seule fois)

1. **Créer le classeur** : nouveau classeur vide, puis *Fichier > Enregistrer sous* au format **Classeur Excel prenant en charge les macros (.xlsm)**.
2. **Importer les modules** : `Alt+F11` pour ouvrir l'éditeur VBA, puis *Fichier > Importer un fichier* pour chacun de ces fichiers : `modUtils.bas`, `modTransactions.bas`, `modSaisie.bas`, `modSetup.bas`, `clsTransaction.cls`.
3. **Créer le formulaire** :
   1. *Insertion > UserForm*.
   2. Dans la fenêtre Propriétés (`F4`), renommer `(Name)` en `frmSaisie`.
   3. Clic droit sur `frmSaisie` > *Code*, tout effacer, puis coller le contenu de `frmSaisie.txt`.
4. **Compiler** : *Débogage > Compiler VBAProject*. Aucun message attendu.
5. **Installer** : placer le curseur dans `InstallerClasseur` (module `modSetup`) et appuyer sur `F5`.
6. **Enregistrer** le classeur.

À l'ouverture suivante, cliquer sur *Activer le contenu* si Excel bloque les macros. Si le fichier vient d'Internet, il faut parfois cocher *Débloquer* dans *Propriétés* du fichier (clic droit dans l'Explorateur).

## Feuilles créées

| Feuille | Contenu |
|---|---|
| Accueil | Solde total, revenus, dépenses et solde du mois, boutons de navigation. |
| Transactions | `tblTransactions` : ID, Date, Libellé, Montant (signé), Type, Catégorie, Sous-catégorie, Compte, Paiement, Pointé, Note, Lien, Mois, Créé le. |
| Catégories | `tblCategories` : Type, Catégorie, Sous-catégorie, Active. Liste par défaut modifiable. |
| Comptes | `tblComptes` : Compte courant, Livret A, Espèces par défaut. Solde actuel calculé. |
| Paramètres | `tblParametres` (devise, dernier ID, dernier compte) et `tblPaiements`. |
| Listes (masquée) | Sources des listes déroulantes. |
| Journal (masquée) | Créée à la première erreur, trace horodatée. |

## Règles de saisie

- Montant toujours saisi en positif. Le signe est appliqué selon le type : dépense négative, revenu positif.
- Montant accepté : `12,50`, `12.50`, `1 234,56`, `12 €`.
- Date au format `jj/mm/aaaa`, ou `jj/mm` pour l'année en cours. Lecture indépendante des paramètres régionaux.
- Virement : deux lignes créées (débit du compte source, crédit du compte destination), reliées par la colonne `Lien`. Le solde total reste inchangé.
- Le dernier compte utilisé est proposé par défaut.
- Case « Saisir une autre opération » : le formulaire reste ouvert pour une saisie en série.

## Personnaliser

- **Comptes** : modifier ou ajouter des lignes dans `tblComptes`, renseigner les soldes initiaux. `Actif = Non` masque un compte dans la saisie.
- **Catégories** : ajouter des lignes dans `tblCategories`. `Active = Non` masque une ligne dans la saisie sans toucher à l'historique.
- **Accueil** : reconstruit à chaque relance d'`InstallerClasseur`. Ne pas y stocker de données personnelles.

## Tests manuels de l'étape 1

1. Lancer `InstallerClasseur` deux fois : aucune erreur, aucune donnée perdue.
2. Ctrl+Maj+N : le formulaire s'ouvre, type « Dépense » sélectionné, compte par défaut rempli.
3. Changer de type : la liste des catégories change. Changer de catégorie : les sous-catégories suivent.
4. Saisir une dépense de `12,50` : une ligne à `-12,50 €` apparaît, le solde du compte et l'accueil se mettent à jour.
5. Saisir un virement de 100 € du compte courant vers le Livret A : deux lignes, `Lien` croisé, solde total inchangé.
6. Erreurs volontaires (date `31/02/2026`, montant `abc`, libellé vide) : message clair, rien n'est écrit.
