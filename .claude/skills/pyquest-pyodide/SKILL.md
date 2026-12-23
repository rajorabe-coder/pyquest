---
name: pyquest-pyodide
description: Modifier l'exécution de Python dans PyQuest - Pyodide, Web Worker, délai de 10 secondes, bibliothèques numpy, pandas, matplotlib ou scikit-learn, erreurs traduites, cache hors ligne, service worker, éditeur CodeMirror et clavier de l'iPhone. À charger aussi pour changer de version de Pyodide, pour un problème de mémoire ou de lenteur, et pour toute panne « Python ne démarre pas ».
---

# Python dans l'app

## Qui fait quoi

- `scripts/preparer-pyodide.mjs` copie Pyodide et ses bibliothèques dans `public/pyodide/v<version>/`, avec contrôle d'empreinte, et écrit `manifeste.json`.
- `src/horsligne/cache.ts` télécharge un groupe (python, numpy…) dans le cache `pyquest-python-<version>`. Le service worker sert ce même cache.
- `src/python/atelier.ts` pilote le worker : une exécution à la fois, arrêt, relance.
- `src/python/atelier.worker.ts` charge Pyodide et appelle le harnais.
- `src/python/harnais.py` exécute le code dans un espace neuf, capture la sortie et lance les tests. Les tests automatiques utilisent ce même fichier.
- `src/python/erreurs.ts` traduit les erreurs. Le message original reste toujours affiché. Le conseil s'adapte à l'exercice : dans des lignes à remettre en ordre, on ne parle jamais d'espaces à corriger.

## Règles

- Le délai de 10 s démarre au message `debut`, **après** le chargement et l'import des bibliothèques. scikit-learn seul demande 2,4 s sur un iPhone récent, mais 8 à 15 s sur les machines de test de GitHub.
- Arrêter = `worker.terminate()`, puis relancer un worker neuf. GitHub Pages ne permet pas les en-têtes qu'exige `SharedArrayBuffer`, donc pas d'interruption douce.
- Une bibliothèque se charge seulement si la leçon la cite dans `bibliotheques`.
- La mémoire est limitée sur iPhone. Mesuré par le diagnostic sur un vrai iPhone (iOS 27.3, décembre 2026), dans Safari comme dans l'app installée : 30 Mo pour Python seul, 187 Mo une fois scikit-learn chargé, sans plantage. Le stockage durable est accordé à l'app installée et refusé dans Safari. Garder des données de moins de 2 000 lignes et des calculs de moins de 3 s.
- `preparer(nom)`, dans le harnais, importe et règle chaque bibliothèque une seule fois : largeur d'affichage de pandas, style des graphiques. Les tests automatiques l'appellent aussi.
- `plt.show()` termine un graphique : il part en image PNG sous le programme. Les réglages reviennent à zéro à chaque exécution, et un graphique resté ouvert après une erreur est jeté.
- Bibliothèque absente et réseau coupé : le worker répond `echec` avec son nom, et l'app dit laquelle garder. Ne jamais afficher l'erreur technique seule.
- Chaque exécution a son dossier temporaire, avec les `fichiers` de la leçon. Il est effacé à la fin : un programme ne dépend jamais d'une exécution d'avant.
- `preparer` (harnais) importe d'avance les modules de scikit-learn que les leçons utilisent. Une leçon qui en utilise un nouveau l'ajoute à cette liste, sinon son chargement compte dans les 10 secondes.
- PyTorch n'existe pas dans Pyodide : ces sujets vont dans un notebook, jamais dans une imitation.
- Toute lecture du cache passe `ignoreVary: true`. Sans cela, un fichier présent peut sembler absent.

## Éditeur et iPhone

- Police de 16 px au minimum dans toute zone de saisie, sinon Safari zoome.
- Le texte de l'éditeur part vers React, qui le renvoie en retard. `Editeur.tsx` reconnaît ce retour (`envoyes`) et ne le réécrit pas : sinon les dernières lettres tapées vite disparaissent.
- Une longue ligne passe à la suite sous son propre décalage (`suites` dans `Editeur.tsx`, `Lignes` dans `Texte.tsx`). Sinon, sur iPhone, la fin de la ligne semble sortir du bloc.
- Le décalage de cette suite est limité à 14 caractères (`retraitDeSuite`). Sans limite, une ligne alignée loin à droite étirait l'éditeur et coupait tout le code sur iPhone.
- La sortie d'un programme numpy ou pandas, et les fichiers fournis, ne passent jamais à la ligne : ils défilent dans leur cadre (`.sortie.tableau`, `.fichier pre`). Sinon les colonnes ne sont plus alignées.
- La barre de signes disparaît 300 ms après la perte du curseur. Plus tôt, le menu du bas revient sous le doigt et prend l'appui destiné au bouton.
- Les boutons de la barre bloquent `pointerdown` et `mousedown` pour garder le clavier ouvert.
- Un appareil simulé n'a pas de vrai clavier : tout changement ici se valide sur un vrai iPhone.

## Changer de version de Pyodide

1. Lire le journal des versions : versions d'iOS et de Safari prises en charge, versions des bibliothèques.
2. Changer `pyodide` dans `package.json`, `npm install`, puis `npm run verifier`.
3. Faire passer la page Diagnostic sur un vrai iPhone avant de publier.
L'ancien cache est supprimé tout seul. L'apprenant retélécharge environ 50 Mo au plus.

## Pièges rencontrés

- `cdn.jsdelivr.net` peut être bloqué. Mettre alors les fichiers dans un dossier et le donner avec `PYODIDE_SOURCE=/chemin`.
- Une bibliothèque peut afficher dans le navigateur un avertissement absent ailleurs (`JsProxy…`, vu avec k-means). `preparer` le fait taire, et les tests refusent le mot « Warning » dans le résultat d'un exemple.
- `input()` est désactivé et expliqué : une page web ne peut pas attendre une réponse au clavier dans un worker.
- Les 100 premières lignes affichées partent tout de suite, les suivantes par paquets. Sinon, un programme bloqué ne montre rien.
