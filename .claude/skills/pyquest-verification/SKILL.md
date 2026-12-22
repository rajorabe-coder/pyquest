---
name: pyquest-verification
description: Vérifier PyQuest avant de dire qu'un travail est fini, avant de publier et à la fin de chaque étape du projet. À charger dès qu'on s'apprête à écrire « c'est prêt », à pousser sur main, à demander l'accord pour l'étape suivante, ou quand un test échoue.
---

# Vérifier avant de livrer

## 1. Tests automatiques

1. `npm test` : solutions qui passent, codes de départ qui échouent, calculs et sorties justes, notions et symboles déjà enseignés.
2. `npm run build` : contenu valide et types corrects.
3. `npm run test:navigateur` : leçon et fiche complètes, boucle infinie, hors-ligne, clavier, contrastes, diagnostic. Formats Mac et iPhone.

En local, `CHROMIUM_LOCAL=/chemin/vers/chromium` utilise un Chromium déjà installé. WebKit, le moteur de Safari, tourne dans GitHub Actions, dans l'image officielle de Playwright : l'installation classique s'y bloquait par moments. Après un échec, relancer seulement le test concerné : `npx playwright test fiche --project=iphone-chromium`.

Un test qui échoue se comprend avant de se corriger. Sur le prototype, plusieurs échecs qui ressemblaient à des tests fragiles étaient de vrais défauts de l'app.

## 2. Regarder

Ouvrir les écrans modifiés en 402 px et en 1 280 px de large, en clair et en sombre, avec un résultat, une erreur et un exercice réussi. Les tests ne voient pas une formule trop petite ni un résultat hors de l'écran.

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
