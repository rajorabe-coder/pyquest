# PyQuest

Jeu d'apprentissage en français : des bases de Python à l'IA, avec les maths utiles. Une PWA React + TypeScript, sans serveur, qui exécute du vrai Python (Pyodide) sur Mac et sur iPhone, hors ligne après le premier chargement.

## Commandes

| Commande | Effet |
|---|---|
| `npm ci` | installe les dépendances exactes |
| `npm run dev` | lance l'app en local, avec rechargement automatique |
| `npm test` | vérifie tout le contenu et les calculs (quelques secondes) |
| `npm run build` | valide le contenu, vérifie les types, construit `dist/` |
| `npm run test:navigateur` | teste `dist/` dans un navigateur (faire `build` avant) |
| `npm run verifier` | tout ce qui précède, dans l'ordre |
| `python3 tests/notebooks/lancer.py` | lance les notebooks avec un vrai PyTorch et un vrai modèle de langue (à installer à part, 2 Go de modèles) |

## Arborescence

- `contenu/` : tout ce que l'apprenant lit. `parcours.yaml` (ordre et notions enseignées), `notions.yaml`, `symboles.yaml`, `badges.yaml`, puis `monde-X/lecons/`, `monde-X/fiches/`, `monde-X/notebooks/` et `monde-X/boss.yaml`
- `src/schemas/contenu.ts` : règles de validation du contenu
- `src/graphiques/` : calculs des graphiques à curseurs, sans interface, comparés à Python par les tests
- `src/python/` : atelier Python (Web Worker), harnais d'exécution, traduction des erreurs
- `src/ecrans/`, `src/composants/`, `src/styles.css` : interface, dans le style d'une app iPhone
- `src/navigation.ts` : onglets, bouton Retour, position de lecture
- `src/contenu/notebook.ts` : fabrique le fichier `.ipynb` d'un notebook au moment du téléchargement
- `src/horsligne/` : cache de Python
- `src/progression/` : règles du jeu et des révisions (`regles.ts`, sans interface), sauvegarde sur l'appareil, export et import, positionnement
- `tests/contenu/` : solutions, formules, graphiques, prérequis. `tests/progression/` : règles. `tests/navigateur/` : parcours réels. `tests/notebooks/` : notebooks lancés avec PyTorch
- `scripts/`, `outils/` : préparation de Pyodide, lecture du contenu à la construction

## Quel skill charger

| Tâche | Skill |
|---|---|
| Écrire ou corriger une leçon de code, un notebook, un projet boss, un badge | `pyquest-lecon` |
| Écrire ou corriger une fiche de théorie, un symbole, une formule | `pyquest-maths` |
| Toucher à l'exécution Python, aux bibliothèques, au cache, au hors-ligne, à l'éditeur | `pyquest-pyodide` |
| Finir une étape, publier, répondre « c'est prêt » | `pyquest-verification` |

## Règles permanentes

- Tout est en français simple : textes, code, commentaires, messages. L'apprenant débute et ne connaît pas le développement web.
- Jamais de résultat simulé ni recopié à la main : tout nombre affiché est calculé ou vérifié par un test.
- Ne jamais utiliser une notion ou un symbole avant l'étape qui l'enseigne.
- Rien ne bloque l'apprenant : ni vie, ni échec définitif, ni page verrouillée.
- Ne jamais perdre une progression enregistrée : voir `pyquest-verification` avant de toucher à `src/progression/` ou à un identifiant publié.
- Dépôt public : aucune donnée réelle, aucun nom d'entreprise ou de personne, aucune clé, aucun traqueur, aucun compte.
- Données fictives, sur le thème de la logistique et des matériaux.
- Identité propre au projet, dans le style iOS : police de l'appareil, cartes blanches sur fond gris, une seule couleur d'action (`--action`), couleurs vives dans les pastilles d'icônes seulement. Ne pas appliquer de charte graphique d'entreprise.
- Ne pas installer de skill externe sans l'avoir lu en entier et sans accord. Préférer le code du projet à une nouvelle dépendance.
- Avancer étape par étape. À la fin de chacune : tester, montrer comment vérifier, mettre à jour les skills, puis attendre l'accord.
- Dire clairement ce qui n'a pas été testé, surtout sur un vrai iPhone.
