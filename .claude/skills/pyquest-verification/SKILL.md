---
name: pyquest-verification
description: Vérifier PyQuest avant de dire qu'un travail est fini, avant de publier et à la fin de chaque étape du projet. À charger dès qu'on s'apprête à écrire « c'est prêt », à pousser sur main, à demander l'accord pour l'étape suivante, ou quand un test échoue.
---

# Vérifier avant de livrer

## 1. Tests automatiques

1. `npm test` : solutions qui passent, codes de départ qui échouent, calculs et sorties justes, notions et symboles déjà enseignés. Aussi les règles de progression : XP, révisions, badges, export et import.
2. `npm run build` : contenu valide et types corrects.
3. `npm run test:navigateur` : leçon, fiche et boss complets, révision, positionnement, export et import, boucle infinie, hors-ligne, clavier, contrastes, diagnostic. Formats Mac et iPhone.
4. `python3 tests/notebooks/lancer.py`, si un notebook a changé : il faut PyTorch, transformers, numpy, matplotlib, scikit-learn et pyyaml. Donner les noms pour n'en lancer que certains : `lancer.py n4 -v`. GitHub les lance aussi, et ne publie rien si l'un échoue. Les notebooks du Monde 6 téléchargent 2 Go de modèles depuis huggingface.co, la première fois. Dans un conteneur, autoriser `huggingface.co` et `us.aws.cdn.hf.co`, qui envoie les fichiers.

En local, `CHROMIUM_LOCAL=/chemin/vers/chromium` utilise un Chromium déjà installé. WebKit, le moteur de Safari, tourne dans GitHub Actions, dans l'image officielle de Playwright : l'installation classique s'y bloquait par moments. Après un échec, relancer seulement le test concerné : `npx playwright test fiche --project=iphone-chromium`.

Les tests au format iPhone avec WebKit ne tournent que sur GitHub : un raccourci clavier y vaut Cmd, pas Ctrl. Passer par `ecrire` dans `tests/navigateur/outils.ts`, qui choisit la bonne touche.

Dans un test, une réponse au choix se clique par son texte, jamais par sa place : l'ordre change à chaque affichage. Avant de toucher un bouton, attendre le titre de la nouvelle page (`ouvrirLecon` ou `ouvrirFiche` dans `outils.ts`) : l'écran d'avant reste visible un instant, et son bouton aussi. Sans cette attente, le test échoue de temps en temps, ou réussit en regardant la mauvaise leçon. Une progression inventée pour un test utilise une seule heure (`terminee` dans `outils.ts`).

La police est celle de l'appareil : sa largeur change entre GitHub, ce conteneur et un iPhone. Un test ne suppose jamais qu'un texte déborde ou tient à sa taille normale : il agrandit les lettres avant de mesurer.

Un test qui échoue se comprend avant de se corriger. Sur le prototype, plusieurs échecs qui ressemblaient à des tests fragiles étaient de vrais défauts de l'app.

### Ne jamais perdre une progression

L'app est utilisée pour de vrai. Tout changement dans `src/progression/` garde les données déjà enregistrées :

- Un nouveau champ est facultatif, et son absence a un sens.
- Un nouveau tiroir IndexedDB = augmenter `VERSION` dans `base.ts`, sans toucher aux tiroirs existants.
- Le test « la progression de l'étape 1 survit à la mise à jour » écrit des données au format d'origine. En ajouter un par changement de format, et ne jamais modifier les anciens.
- Une nouvelle leçon ne change pas le format, mais la suite proposée : « après le Monde 1, l'app propose le Monde 2 sans rien perdre », puis « après le Monde 2… ». En écrire un par monde. Si le monde a son test de positionnement, ajouter sa phrase dans `DEJA` (`Accueil.tsx`).
- Lancer chaque exemple du monde dans le navigateur, pas seulement avec `npm test` : certains messages n'apparaissent que là.
- Une progression importée se réunit avec celle de l'appareil : elle ne la remplace pas.

## 2. Regarder

Ouvrir les écrans modifiés en 402 px et en 1 280 px de large, en clair et en sombre, avec un résultat, une erreur et un exercice réussi. Faire défiler les longs programmes jusqu'en bas à 402 px : c'est là qu'un code coupé se voit. Regarder chaque graphique produit par une solution. Les tests ne voient pas une formule trop petite ni un résultat hors de l'écran, ni un style qui déteint sur un autre : donner à chaque classe CSS un nom unique dans `styles.css`.

Pour l'interface, réutiliser ce qui existe avant d'écrire un nouveau style :

- Une ligne qui ouvre un écran : `.liste` > `.rangee`, avec `Pastille` et `Chevron` (`Icone.tsx`). Un bloc isolé : `.carte`. Un choix entre 2 à 4 vues : `.segments`. Une explication sous un groupe : `.note`.
- Une couleur s'écrit avec une variable de `:root`, qui porte déjà le clair et le sombre. Le bleu vif d'Apple (`#007aff`) ne passe pas le test de contraste en texte : prendre `--action` pour un texte, `--action-plein` pour un fond.
- Un écran qui n'est pas un onglet a un bouton Retour. Son écran d'origine se déclare dans `parent` (`src/navigation.ts`).
- Dans une grille ou une ligne `flex`, une phrase qui contient du code compte pour plusieurs éléments. L'entourer d'un `<span>`, sinon chaque morceau part dans sa colonne.
- La barre d'onglets est en verre : ce qui passe dessous change son contraste. La vérifier au-dessus d'un bouton bleu, en sombre.

## 3. Relire comme un débutant

- Chaque mot technique est-il expliqué à sa première apparition ?
- Peut-on suivre sans rien savoir de ce qui vient après ?
- Un nombre affiché est-il calculé quelque part ? Sinon, ajouter une vérification.

## 4. Publier

Pousser sur `main` lance `.github/workflows/publier.yml` : tests, mise en ligne si tout passe, puis contrôle de l'adresse publique (travail `controler-en-ligne`). Attendre la fin de ce dernier contrôle avant d'annoncer que c'est en ligne.

## 5. Fin d'étape

1. Ajouter dans les skills concernés les pièges rencontrés, en une ligne chacun. Retirer ce qui est devenu faux.
2. Montrer ces modifications.
3. Donner une liste courte à vérifier sur Mac et sur iPhone, avec ce qu'on doit voir.
4. Dire clairement ce qui n'a pas été testé. Un navigateur simulé n'est pas un iPhone : clavier, mémoire, installation et mode avion se valident sur l'appareil.
5. Attendre l'accord avant l'étape suivante.
