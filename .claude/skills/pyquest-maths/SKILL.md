---
name: pyquest-maths
description: Écrire, modifier ou relire une fiche de théorie mathématique PyQuest (contenu/monde-X/fiches/*.yaml), une formule KaTeX, une démonstration, un calcul à la main ou un symbole de symboles.yaml. À charger pour toute fiche de maths, statistiques, ML ou DL, et pour chaque formule ajoutée dans une leçon.
---

# Écrire une fiche de théorie

Modèle à suivre : `contenu/monde-3/fiches/m1.yaml`. Les champs obligatoires sont dans `src/schemas/contenu.ts`.

## L'ordre ne change jamais

1. **Intuition** : une image tirée de l'entrepôt, sans aucune formule compliquée.
2. **Formule** : la formule, sa lecture à voix haute mot à mot, et chaque symbole.
3. **À la main** : de petits nombres entiers, une seule opération par ligne.
4. **Python** : le même calcul, avec les mêmes nombres et les mêmes noms que la formule.
5. **Graphique à curseurs**, seulement si bouger un nombre aide à comprendre. Voir plus bas.
6. **À quoi ça sert** : l'algorithme ou la fiche qui s'en servira, avec un lien du parcours.

L'essentiel tient en 10 minutes. Démonstrations et cas généraux vont dans `approfondir`, qui reste facultatif.

Après le résumé, `revision` contient au moins deux questions par notion de la fiche. Un choix qui donne un nombre porte une `verification`, comme les calculs.

## Champs à ne pas oublier

- `nom` de chaque formule : c'est son titre dans l'onglet Formules, où elle arrive toute seule. Court, et compréhensible hors de la fiche.
- `bibliotheques` : tout ce que le code, les exercices ou les révisions importent.
- Dans `contenu/notions.yaml`, la liste `python:` de la notion : les éléments de code que la fiche explique vraiment.
- Dans `contenu/badges.yaml`, chaque nouvelle notion appartient à un seul badge.

## Règles d'écriture

- Une ligne de calcul = une transformation, et `note` dit laquelle. Ne jamais écrire « il est évident que », « on montre facilement », « de même ».
- `hypotheses` liste ce que l'on suppose et ce que l'on simplifie. S'il y a plusieurs conventions (diviser par n ou n-1, commencer à 0 ou 1, ligne ou colonne), dire laquelle on prend et pourquoi.
- Pour les vecteurs et les matrices, écrire les dimensions à chaque ligne.
- Les réponses d'un choix sont mélangées à chaque affichage. Une explication cite donc la réponse, jamais sa place (« la deuxième »). Seuls « Ligne 1, Ligne 2… » restent dans l'ordre.
- La réponse d'un exercice `numerique` est positive ou nulle : le clavier à chiffres de l'iPhone n'a pas de signe moins.
- Exercices variés : `numerique`, `lecture`, `dimensions`, `erreur`, `completer`. Au moins un à faire sans ordinateur.

## Symboles

- Chaque symbole d'une formule de `formules` s'écrit `\sym{identifiant}{latex}` : l'app le rend touchable et affiche sa définition.
- L'identifiant se définit une seule fois dans `contenu/symboles.yaml`, avec la fiche qui l'enseigne. Le reprendre ensuite partout avec le même sens.
- Si une même lettre a deux sens (par exemple $p$ facteur ou probabilité), créer deux identifiants et le dire dans la fiche. Si les deux sens tombent dans la même fiche, changer l'un des deux : la distance s'écrit $\text{dist}$, car $d$ y est déjà le nombre de colonnes.
- Écrire `\sym{somme}{\sum}_{...}^{...}` : les bornes se placent seules au-dessus et au-dessous.

## Graphiques à curseurs

- Chaque graphique est une fonction de `src/graphiques/` : elle reçoit la valeur des curseurs et rend les formules, une phrase, les nombres et les formes à dessiner. `Scene.tsx` dessine, `Manipuler.tsx` place les curseurs.
- En ajouter un : l'écrire dans `algebre.ts`, `analyse.ts`, `hasard.ts`, `modeles.ts`, `groupes.ts`, `reseaux.ts` ou `langue.ts`, l'inscrire dans `index.ts`, puis ajouter son calcul **en Python** dans `tests/contenu/graphiques.test.ts`. Le test compare les deux sur toutes les positions des curseurs.
- La phrase dit ce que l'on voit à cette position. Elle sert aussi de description pour un lecteur d'écran. Un nombre cité dans la phrase (« le plus petit coût possible est… ») est calculé par le graphique sur les positions des curseurs, jamais écrit à la main : il était faux une fois sur la sigmoïde.
- Deux couleurs de séries au plus, avec un nom à côté de la forme ou une légende (`points: true` pour un nuage de points). Elles sont contrôlées pour le daltonisme en clair et en sombre : ne pas en inventer d'autres.

## Vérification

- Chaque étape de calcul porte `verification`, une expression Python qui doit valoir `True`. Elle doit recalculer les deux côtés de l'égalité, pas répéter le résultat.
- `tests/contenu/calculs.py` fournit `math`, `np`, `NormalDist`, `proche(a, b, ecart)` pour des nombres ou des tableaux, `pente(f, x)` et `derivee_juste(f, derivee, points)`. Toute dérivée passe par l'une des deux dernières, en plusieurs points.
- `sortie` contient la sortie exacte du code. Le test exécute le code et compare.
- Chaque algorithme des mondes 4 à 6 pointe vers la fiche qui l'explique, et l'inverse. `npm test` compare `prerequis` et `utilite`.

## Pièges rencontrés

- Lancer le code et lire sa vraie sortie **avant** d'écrire l'explication. Un tirage au hasard donne rarement le nombre attendu : avec la graine 7, l'intervalle de confiance de `m16` manque la vraie moyenne, et la fiche le dit.
- pandas divise par n - 1 et numpy par n. Rappeler la différence chaque fois que l'on compare les deux.
- Deux noms posés au bout de deux flèches proches se chevauchent. En garder un seul près de sa forme, et mettre l'autre en légende (graphiques de `t6-2` et `t6-6`).
- Un calcul à la main a au moins deux étapes : une seule ligne ne se laisse pas deviner.
- En YAML, écrire les formules entre apostrophes simples : entre guillemets doubles, il faut doubler chaque `\`. Une formule qui contient une apostrophe, comme $\tanh'$, s'écrit entre guillemets doubles.
- Dans le texte, `$...$` pour une formule dans la phrase, `$$...$$` seul sur sa ligne pour une formule centrée.
- Une formule trop large rétrécit jusqu'aux trois quarts de sa taille. Au-delà, sa fin est cachée : l'écrire sur deux lignes avec `\begin{aligned} … \\ &+ … \end{aligned}`. Le test « toutes les pages de toutes les fiches » donne la liste.
- Les textes utilisent un zéro simple et le code un zéro barré : ne pas mettre un nombre de l'énoncé entre accents graves.
