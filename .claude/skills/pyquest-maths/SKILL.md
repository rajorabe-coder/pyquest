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
5. **Graphique à curseurs**, seulement si bouger un nombre aide à comprendre.
6. **À quoi ça sert** : l'algorithme ou la fiche qui s'en servira, avec un lien du parcours.

L'essentiel tient en 10 minutes. Démonstrations et cas généraux vont dans `approfondir`, qui reste facultatif.

Après le résumé, `revision` contient au moins deux questions par notion de la fiche. Un choix qui donne un nombre porte une `verification`, comme les calculs.

## Règles d'écriture

- Une ligne de calcul = une transformation, et `note` dit laquelle. Ne jamais écrire « il est évident que », « on montre facilement », « de même ».
- `hypotheses` liste ce que l'on suppose et ce que l'on simplifie. S'il y a plusieurs conventions (diviser par n ou n-1, commencer à 0 ou 1, ligne ou colonne), dire laquelle on prend et pourquoi.
- Pour les vecteurs et les matrices, écrire les dimensions à chaque ligne.
- Exercices variés : `numerique`, `lecture`, `dimensions`, `erreur`, `completer`. Au moins un à faire sans ordinateur.

## Symboles

- Chaque symbole d'une formule de `formules` s'écrit `\sym{identifiant}{latex}` : l'app le rend touchable et affiche sa définition.
- L'identifiant se définit une seule fois dans `contenu/symboles.yaml`, avec la fiche qui l'enseigne. Le reprendre ensuite partout avec le même sens.
- Si une même lettre a deux sens (par exemple $p$ facteur ou probabilité), créer deux identifiants et le dire dans la fiche.
- Écrire `\sym{somme}{\sum}_{...}^{...}` : les bornes se placent seules au-dessus et au-dessous.

## Vérification

- Chaque étape de calcul porte `verification`, une expression Python qui doit valoir `True`. Elle doit recalculer les deux côtés de l'égalité, pas répéter le résultat.
- Une dérivée se vérifie par différence finie : `abs((f(x + h) - f(x - h)) / (2 * h) - derivee(x)) < 1e-6`, avec `h = 1e-5`, en plusieurs points.
- `sortie` contient la sortie exacte du code. Le test exécute le code et compare.
- Chaque algorithme des mondes 4 à 6 doit pointer vers la fiche qui l'explique, et l'inverse.

## Pièges rencontrés

- En YAML, écrire les formules entre apostrophes simples : entre guillemets doubles, il faut doubler chaque `\`.
- Dans le texte, `$...$` pour une formule dans la phrase, `$$...$$` seul sur sa ligne pour une formule centrée.
- Une formule longue défile seule sur iPhone, mais on la lit mal : la couper en deux étapes.
- Les textes utilisent un zéro simple et le code un zéro barré : ne pas mettre un nombre de l'énoncé entre accents graves.
