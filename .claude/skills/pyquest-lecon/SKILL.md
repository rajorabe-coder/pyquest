---
name: pyquest-lecon
description: Écrire, modifier ou relire une leçon de code PyQuest (fichier contenu/monde-X/lecons/*.yaml), ses exercices, ses tests, ses indices ou ses questions de révision. À charger dès qu'on ajoute une leçon, qu'on corrige un énoncé, un code de départ ou une solution, ou qu'on change parcours.yaml ou notions.yaml pour une leçon.
---

# Écrire une leçon

Modèle à suivre : `contenu/monde-1/lecons/1-01.yaml`. Les champs obligatoires sont dans `src/schemas/contenu.ts`.

## Étapes

1. Lire dans `contenu/parcours.yaml` ce que la leçon enseigne et ce qui a été enseigné avant.
2. Vérifier dans `contenu/notions.yaml` que la notion autorise les bons éléments de code. En ajouter si besoin, seulement ceux que la leçon explique vraiment.
3. Écrire `contenu/monde-X/lecons/<id>.yaml`. L'app et l'accueil la trouvent seuls.
4. Lancer `npm test`, puis suivre la leçon en vrai avec `npm run dev`.

## Contenu, 5 à 10 minutes en tout

- **situation** : un besoin concret d'entrepôt, puis l'idée. Une seule notion nouvelle à la fois. Dire à quoi elle sert avant de dire comment elle s'écrit.
- **exemple** : un programme court qui marche, et une seule modification à essayer.
- **prédiction** : un code dont la sortie surprend un peu. Les mauvais choix sont de vraies erreurs de débutant, pas des réponses absurdes.
- **exercices** : 2 ou 3, de types différents (`completer`, `bug`, `libre`), du plus guidé au plus libre.
- **indices** : trois. Le premier pose une question, le deuxième nomme l'outil, le troisième donne presque la ligne. Aucun ne donne la solution entière.
- **explication** : pourquoi la solution marche, avec les nombres intermédiaires.
- **résumé** : trois lignes que l'on peut relire seules.
- **révision** : au moins une question par notion enseignée, avec un autre exemple que la leçon.

## Tests d'un exercice

- Le code de départ doit échouer et la solution doit passer : `npm test` le vérifie.
- `verifie` dit ce qui est contrôlé, `aide` dit quoi regarder. L'app n'affiche que l'aide du premier échec.
- Tester le résultat, pas la façon d'écrire. Accepter toute solution juste.
- Contre une réponse écrite en dur : `rejouer(variable=valeur)["resultat"]` relance le code avec une autre valeur de départ, et `noms_dans("variable")` donne les noms utilisés dans le calcul.
- Comparer les nombres à virgule avec une tolérance : `abs(x - 9) < 1e-9`.
- `sortie` contient tout ce que le programme a affiché.

## Pièges rencontrés

- En YAML, un texte qui contient `: `, `#` ou qui commence par un accent grave se met entre guillemets.
- Un trou s'écrit `___`. Python le lit comme un nom inconnu, donc le départ échoue avec un message clair.
- Sur iPhone, une ligne de code de plus de 33 caractères passe à la ligne suivante. Garder des noms courts mais parlants.
- Les espaces insécables et les apostrophes courbes sont ajoutés à l'affichage : taper des caractères simples.
