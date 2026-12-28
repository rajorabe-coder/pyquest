# PyQuest

Un jeu pour apprendre en français, de la première ligne de Python jusqu'à l'IA, avec les maths qui vont avec. Le code tapé est exécuté par un vrai Python, directement dans l'app, sur Mac et sur iPhone. Après le premier chargement, tout marche sans réseau.

**Ouvrir l'app : https://rajorabe-coder.github.io/pyquest/**

Pas de compte, pas de traqueur. La progression reste sur l'appareil. Toutes les données des exercices sont fictives.

## Où en est le projet

Les 7 étapes sont écrites. Les six mondes sont complets, chacun avec son projet boss :

- **Monde 1**, bases de Python : 14 leçons, « Tenir le stock d'un dépôt » ;
- **Monde 2**, numpy, pandas et matplotlib : 12 leçons, « Tableau de bord des commandes » ;
- **Monde 3**, socle mathématique : 17 fiches avec graphiques à curseurs, « Calculer un stock de sécurité » ;
- **Monde 4**, machine learning avec scikit-learn : 14 leçons et 10 fiches de théorie, « Prévoir les ventes » ;
- **Monde 5**, deep learning : 8 leçons en numpy, 9 fiches de théorie, 3 notebooks PyTorch, « Prédire les retards de livraison » ;
- **Monde 6**, IA : 8 leçons, de l'embedding au RAG, 6 fiches de théorie, 3 notebooks avec un vrai modèle de langue, « Chercher dans des procédures logistiques ».

L'onglet **Formules** réunit toutes les formules et tous les symboles, avec une recherche qui marche sans réseau. S'y ajoutent les XP, les niveaux, les badges, les révisions espacées, trois tests de positionnement (Python, maths, machine learning), et l'export de la progression.

## Installer l'app

Installe-la **avant** de commencer : l'app installée et le navigateur ne partagent pas la progression.

**Sur iPhone**, dans Safari :

1. Ouvre l'adresse ci-dessus.
2. Touche les **trois points** à côté de l'adresse, puis **Partager**, puis **Sur l'écran d'accueil**.
3. Laisse activée l'option qui ouvre le site comme une app, puis touche **Ajouter**.
4. Lance PyQuest depuis son icône, en Wi-Fi. Va dans **Réglages**, partie « Travailler sans réseau », et touche **Garder** à côté de Python. Pour les Mondes 2 et 3 sans réseau, garde aussi numpy, pandas et matplotlib (18 Mo en tout). Pour les Mondes 4 et 5, ajoute scikit-learn (19 Mo). Le Monde 6 n'en demande pas plus.

**Sur Mac**, dans Safari : menu **Fichier**, puis **Ajouter au Dock**. Dans Chrome : icône d'installation, à droite de l'adresse.

## Lancer un notebook

PyTorch et les modèles de langue sont trop lourds pour l'app. Les notebooks des Mondes 5 et 6 se lisent dans l'app, et se lancent ailleurs : sur le Mac avec VS Code, ou dans Microsoft Fabric. Dans l'app, ouvre le notebook et touche **Télécharger le notebook**. Les deux façons de le lancer sont expliquées juste en dessous.

Le fichier téléchargé ne contient aucun résultat : c'est toi qui les produis. Les solutions restent dans l'app.

Les notebooks du Monde 6 téléchargent un petit modèle de langue libre, Qwen3-0.6B (1,5 Go), au premier lancement. Il tourne ensuite sur la machine, sans compte ni clé, et rien de ce que tu écris n'est envoyé ailleurs. Prévois 5 Go de mémoire libre.

## Passer du Mac à l'iPhone

Chaque appareil garde sa propre progression : sans compte ni serveur, rien ne se copie tout seul. Il faut transporter un fichier.

Dans **Réglages**, partie « Passer d'un appareil à l'autre » :

1. Sur le premier appareil, touche **Exporter ma progression**. Tu obtiens un fichier `pyquest-progression-….json`.
2. Envoie-le sur l'autre appareil, par AirDrop ou iCloud Drive.
3. Sur le second appareil, touche **Importer un fichier**, choisis ce fichier, puis **Réunir les deux**.

Rien n'est écrasé : l'app garde le meilleur des deux progressions. Exporter de temps en temps sert aussi de copie de secours.

## Vérifier que tout marche sur l'appareil

La page **Diagnostic**, en bas des Réglages, vérifie en deux minutes environ que Python, les bibliothèques et le hors-ligne marchent sur l'appareil. Elle télécharge environ 50 Mo.

## Lancer le projet sur son Mac

À faire une seule fois :

1. Installe [Node.js](https://nodejs.org/fr), version LTS. C'est l'outil qui fait tourner les programmes JavaScript du projet.
2. Ouvre le **Terminal** et copie ces lignes, une par une :

```bash
git clone https://github.com/rajorabe-coder/pyquest.git
```
Copie le projet dans un dossier `pyquest`.

```bash
cd pyquest
```
Entre dans ce dossier. Les commandes suivantes se lancent toujours d'ici.

```bash
npm ci
```
Installe les outils du projet, dans les versions exactes prévues.

Ensuite, à chaque fois :

| Commande | Ce qu'elle fait | Ce qu'on doit voir |
|---|---|---|
| `npm run dev` | Lance l'app sur le Mac. La première fois, elle télécharge Python (50 Mo). | Une adresse `http://localhost:5173/pyquest/` à ouvrir. L'app se met à jour quand on enregistre un fichier. `Ctrl + C` pour arrêter. |
| `npm test` | Vérifie les leçons : chaque solution passe, chaque code de départ échoue, chaque calcul est juste. | `Tests … passed` |
| `npm run build` | Construit la version à publier, dans le dossier `dist`. | `built in …`, sans erreur |

Les notebooks ont leur propre contrôle, qui demande PyTorch et `transformers` : `python3 tests/notebooks/lancer.py`. GitHub le lance à chaque envoi.

Pour les tests dans un navigateur, il faut d'abord télécharger les navigateurs de test, une seule fois, avec `npx playwright install chromium webkit`. Puis `npm run verifier` lance tous les contrôles à la suite.

## Publier une nouvelle version

```bash
git add .
git commit -m "Ajoute la leçon sur les types"
git push
```

`add` choisit tous les fichiers modifiés, `commit` les enregistre avec une phrase qui dit ce qui change, `push` les envoie sur GitHub. GitHub relance alors tous les tests et publie l'app si tout passe. On suit l'avancement dans l'onglet [Actions](https://github.com/rajorabe-coder/pyquest/actions). Une coche verte veut dire « en ligne ».

Sur l'appareil, l'app propose ensuite « Mettre à jour ». La progression est gardée.

## Ajouter une leçon

Les leçons sont de simples fichiers texte au format YAML, dans `contenu/`. Aucune ligne de code de l'app n'est à changer.

1. Trouve son identifiant dans `contenu/parcours.yaml`, par exemple `1-02`.
2. Copie `contenu/monde-1/lecons/1-01.yaml` sous le nom `contenu/monde-1/lecons/1-02.yaml`.
3. Remplace `id`, puis chaque partie. Chaque exercice a un code de départ, une solution, trois indices et des tests. Pour des lignes à remettre en ordre, regarde `1-03.yaml`. Pour une leçon avec un fichier à lire, regarde `1-11.yaml`. Pour pandas, regarde `2-07.yaml`, pour un graphique, `2-11.yaml`, et pour un modèle scikit-learn, `4-02.yaml`.
4. Lance `npm test`. S'il manque quelque chose, le message dit quoi et dans quel fichier. Le test refuse aussi un code qui utilise une notion pas encore enseignée.
5. Lance `npm run dev` et suis la leçon en entier.

Un projet boss s'écrit de la même façon, dans `contenu/monde-X/boss.yaml`. Un badge s'ajoute dans `contenu/badges.yaml`.

Ne change jamais un identifiant déjà publié, comme `1-02` : la progression enregistrée y est attachée.

## Ajouter une fiche de théorie

1. Trouve son identifiant dans `contenu/parcours.yaml`, par exemple `t4-1`.
2. Copie `contenu/monde-3/fiches/m1.yaml` sous le nom de ta fiche, dans le dossier de son monde.
3. Remplis les parties dans l'ordre : intuition, formules, calculs à la main, Python, utilité, hypothèses, exercices, résumé.
4. Définis chaque nouveau symbole dans `contenu/symboles.yaml`. Dans la formule, écris `\sym{identifiant}{symbole}` pour qu'on puisse le toucher.
5. Donne à chaque ligne de calcul une `verification` : une expression Python qui doit être vraie.
6. Lance `npm test`, puis `npm run dev`.

## Ajouter un notebook

1. Copie `contenu/monde-5/notebooks/n2.yaml` sous le nom de ton notebook, dans le dossier de son monde.
2. Remplis les parties avec des cellules de trois types : `texte`, `code` et `exercice`. L'app fabrique elle-même le fichier `.ipynb`.
3. Dès qu'un texte cite un résultat, ajoute `attendu` à la cellule de code juste avant : un `assert` qui le prouve.
4. Lance `python3 tests/notebooks/lancer.py n2 -v`, puis `npm test`.

Les règles d'écriture détaillées sont dans `.claude/skills/`. Claude Code les lit tout seul quand on lui demande une leçon ou une fiche.

## Ce qui n'est pas testé automatiquement

Les tests utilisent Chromium et WebKit, le moteur de Safari, au format Mac et au format iPhone. Ils ne remplacent pas un vrai téléphone. Restent à valider à la main sur l'iPhone : le clavier, la mémoire avec scikit-learn, l'installation, le mode avion, et l'envoi d'un fichier par le menu Partager. L'import d'un notebook dans Microsoft Fabric se vérifie aussi à la main.

## Logiciels utilisés

[Pyodide](https://pyodide.org) (licence MPL 2.0) et ses bibliothèques Python, distribués sans modification ; React, CodeMirror, KaTeX, Vite et Workbox (licence MIT).
