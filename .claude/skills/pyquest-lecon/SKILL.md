---
name: pyquest-lecon
description: Écrire, modifier ou relire une leçon de code PyQuest (fichier contenu/monde-X/lecons/*.yaml), ses exercices, ses tests, ses indices, ses questions de révision, un notebook PyTorch (notebooks/*.yaml), un projet boss (boss.yaml) ou un badge (badges.yaml). À charger dès qu'on ajoute une leçon ou un boss, qu'on corrige un énoncé, un code de départ ou une solution, ou qu'on change parcours.yaml ou notions.yaml pour une leçon.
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
- **exercices** : 2 ou 3, de types différents (`completer`, `bug`, `ordre`, `libre`), du plus guidé au plus libre.
- **indices** : trois. Le premier pose une question, le deuxième nomme l'outil, le troisième donne presque la ligne. Aucun ne donne la solution entière.
- **explication** : pourquoi la solution marche, avec les nombres intermédiaires.
- **résumé** : trois lignes que l'on peut relire seules.
- **réponses au choix** : elles sont mélangées à chaque affichage. Une explication cite la réponse, jamais sa place (« la deuxième »).
- **révision** : au moins **deux** questions par notion enseignée, avec d'autres exemples que la leçon. Elles servent aux révisions et au test de positionnement, donc elles n'utilisent que ce qui est enseigné jusque-là. Si la question a un `code`, `npm test` l'exécute et compare la sortie au bon choix (`une erreur` si le code plante).

## Tests d'un exercice

- Le code de départ doit échouer et la solution doit passer : `npm test` le vérifie.
- `verifie` dit ce qui est contrôlé, `aide` dit quoi regarder. L'app n'affiche que l'aide du premier échec.
- Tester le résultat, pas la façon d'écrire. Accepter toute solution juste.
- Contre une réponse écrite en dur : `rejouer(variable=valeur)["resultat"]` relance le code avec une autre valeur de départ, et `noms_dans("variable")` donne les noms utilisés dans le calcul.
- Comparer les nombres à virgule avec une tolérance : `abs(x - 9) < 1e-9`.
- `sortie` contient tout ce que le programme a affiché. Ne jamais donner ce nom à une variable de l'exercice : elle serait écrasée.

## Leçons avec numpy, pandas ou matplotlib

- Citer dans `bibliotheques` seulement ce que la leçon utilise. pandas charge numpy tout seul.
- `notions.yaml` contrôle aussi les attributs sans parenthèses : `Attribut:shape`, `Attribut:str`, `Attribut:loc`. Une colonne se lit avec `df["prix"]`, jamais `df.prix`.
- Tester un tableau par ses valeurs : `df["prix"].tolist() == [...]`. Ne pas exiger un index, sauf si la leçon porte dessus.
- `graphique()` rend le dernier graphique du programme, `graphique(0)` le premier. Exemples : `[b.get_height() for b in graphique().patches]`, `graphique().lines[0].get_xdata()`, `graphique().get_title()`.
- `rejouer(df=autre_tableau)` accepte un tableau numpy ou pandas. Seule la première ligne `df = ...` est remplacée.
- Après chaque appel trop long, passer à la ligne juste après la parenthèse, avec 4 espaces. Aligner la suite sous la parenthèse la rend illisible sur iPhone.
- Tout graphique a un titre et le nom de ses axes avec l'unité. Six points au moins sur une courbe de mois, sinon matplotlib écrit 1.5 ou 2.5 sur l'axe.
- Écart-type, quartiles, corrélation et `describe` attendent le Monde 3, qui les explique.

## Leçons de machine learning (Mondes 4 à 6)

Modèle à suivre : `contenu/monde-4/lecons/4-02.yaml`.

- Fabriquer d'abord les données et mesurer le modèle, écrire ensuite. Si la leçon annonce qu'une méthode gagne, c'est la mesure qui le dit, sur ces données. Dans boss-4, la droite bat la forêt, et le texte explique pourquoi.
- Un réglage se choisit sur l'entraînement ou la validation, jamais sur le test. Le test sert une seule fois. Toute solution respecte cette règle, même quand la leçon parle d'autre chose.
- Comparer chaque modèle à une référence simple : la moyenne, la classe la plus fréquente ou « comme la semaine d'avant ».
- Écrire `random_state=0` partout où le hasard joue. Sans lui, la sortie change et le texte devient faux.
- Importer chaque outil par son nom : `from sklearn.linear_model import LinearRegression`. `notions.yaml` le contrôle avec `Import:LinearRegression`.
- Relier la leçon et sa fiche dans les deux sens : `prerequis` dans la leçon, `utilite` dans la fiche. `npm test` refuse un lien à sens unique.
- Une erreur de scikit-learn que la leçon peut provoquer a sa traduction dans `src/python/erreurs.ts` et son cas dans `tests/contenu/harnais.test.ts`.

## Deep learning en numpy (Monde 5)

- Garder les mêmes noms partout : `R = [W1, b1, W2, b2]`, puis `avant`, `cout`, `pentes` et `depart`. Un exemple par ligne, donc `X @ W + b`.
- Tester une rétropropagation contre une mesure directe : bouger chaque réglage de 1e-6 et comparer les coûts. Comparer à la seule solution laisserait passer la même erreur des deux côtés.
- Deux tailles de réseau proches peuvent changer d'ordre avec un autre tirage. Mesurer avec plusieurs graines avant d'écrire « 32 est mieux que 8 », et le dire si ce n'est pas solide.
- Une comparaison honnête reste dans le texte, même si le réseau perd : dans boss-5, une forêt fait mieux sur le printemps, et un test le vérifie.

## Leçons sur le langage (Monde 6)

- Fabriquer le petit corpus, mesurer, puis écrire. Un corpus refait, même avec la même recette, change tous les nombres : le figer dans `fichiers` avant de rédiger.
- Avec si peu de mots, une perplexité peut être infinie. C'est voulu dans 6-05 : la leçon montre pourquoi, et comment l'éviter.
- Une mesure donnée comme vraie se refait dans un test. `essais.csv` (6-07) est recalculé depuis les questions du boss 6 : changer une procédure ou une question du boss demande de refaire ce fichier.
- Dans le boss 6, les questions de réglage choisissent la taille et le seuil. Les questions d'examen servent une seule fois, à la dernière étape.
- Une solution ne redéfinit pas `sortie`. Un test ne redéfinit pas `rng` : il en prend une copie avec `copy.deepcopy(rng)`.

## Notebooks (`contenu/monde-X/notebooks/*.yaml`)

Modèle à suivre : `contenu/monde-5/notebooks/n2.yaml`.

- L'app ne lance pas PyTorch : elle montre le notebook, donne le fichier `.ipynb` et pose les questions. Ne jamais y afficher un résultat inventé, dire plutôt ce que l'apprenant doit voir.
- `attendu` prouve les nombres cités dans les textes. Laisser une marge : un autre ordinateur trouve 92 % au lieu de 93 %. Le texte dit donc « au moins 85 % », pas « 93,3 % ».
- Un exercice a un `depart` qui échoue, une `solution`, et un `controle` : des `assert` avec un message qui aide.
- Chaque notebook reprend un calcul déjà fait à la main ou en numpy, et vérifie que PyTorch trouve la même chose. Ensuite seulement, il va plus loin.
- Moins d'une minute de calcul en tout, sans carte graphique. Avec un modèle de langue, moins de cinq, et le but l'annonce avec la mémoire à prévoir.
- `%pip install` reste en commentaire dans la première cellule. En production, dans Fabric, on prépare un environnement.
- Compter les réglages d'un GRU ou d'un RNN avec PyTorch, pas à la main : il ajoute deux biais là où la fiche n'en compte qu'un.

### Avec un vrai modèle de langue (n4, n5, n6)

- `modeles` annonce chaque téléchargement : nom, taille, rôle. L'app l'affiche avant le bouton de téléchargement. Prendre un modèle libre, qui tourne sans carte graphique, sans compte ni clé.
- Lancer d'abord le modèle, lire ses vraies réponses, et écrire ensuite. La première idée de `n4` ne tenait pas : ce modèle classait presque tous les messages en « devis ». Extraire une commande en JSON marchait.
- `do_sample=False` partout où l'on mesure. Remettre aussi `temperature`, `top_p` et `top_k` à `None`, sinon `transformers` avertit.
- Dans les textes, décrire la réponse sans la citer mot à mot, et la contrôler dans `attendu` avec une marge : « au moins 8 sur 10 », jamais « 9 ».
- Garder les échecs du modèle : ce sont les meilleures leçons. Un prompt ou une description d'outil réglés sur dix questions se contrôlent sur dix autres.
- Un outil qui agit passe toujours par un accord écrit dans le code, jamais seulement dans la consigne.
- Changer de modèle (`NOM`) demande de relancer les trois notebooks et de relire tous leurs textes.

## Lignes à remettre en ordre (`type: ordre`)

- `lignes` donne le programme juste, dans l'ordre. L'app le mélange toujours de la même façon, et jamais dans le bon ordre.
- Chaque ligne garde ses espaces du début : ils servent d'indice.
- Éviter deux lignes que l'on peut échanger sans rien changer. Si c'est possible, les tests acceptent les deux ordres.
- 5 à 8 lignes : au-delà, c'est de la patience, pas du Python.

## Fichiers fournis

- `fichiers` associe un nom à son contenu. L'app le montre et le dépose à côté du programme avant chaque exécution.
- 4 000 caractères au plus par fichier, soit 100 à 200 lignes courtes. Des colonnes à noms courts et des nombres entiers en font tenir plus.
- Les fichiers que le programme écrit s'affichent dans le résultat. Rien ne reste d'une exécution à l'autre.

## Projet boss (`contenu/monde-X/boss.yaml`)

- Il n'enseigne rien de nouveau : il rassemble les notions du monde sur un besoin réel, avec des données un peu sales.
- 5 à 7 étapes de code libre. Chaque étape repart d'une version juste de la précédente, donc une étape ratée ne bloque pas la suite.
- Les tests recalculent le résultat attendu depuis les fichiers, avec d'autres données que celles montrées si possible. Si les valeurs attendues sont écrites dans les tests, les calculer d'abord par un autre chemin que la solution (boss-2 : en Python pur, sans pandas).

## Badges (`contenu/badges.yaml`)

- Un badge nomme une vraie compétence, avec les notions qui la prouvent. Il s'obtient quand leurs exercices sont réussis sans avoir affiché la solution, et se confirme quand les révisions tiennent.
- Toute notion citée doit être enseignée dans le parcours.

## Pièges rencontrés

- `*mot*` ne fait pas d'italique dans l'app : utiliser `**mot**` ou l'accent grave. Un bloc de code dans un texte s'écrit entre deux lignes de trois accents graves.
- Changer un `id` déjà publié (leçon, exercice, notion) fait perdre la progression qui y est attachée. Corriger le contenu, jamais l'identifiant.

- En YAML, un texte qui contient `: `, `#` ou qui commence par un accent grave se met entre guillemets.
- Un trou s'écrit `___`. Python le lit comme un nom inconnu, donc le départ échoue avec un message clair.
- Sur iPhone, une ligne de code de plus de 33 caractères passe à la ligne suivante. Garder des noms courts mais parlants. Un morceau sans espace, comme `liste.append(math.ceil(valeur))`, se coupe au milieu d'un mot : passer par une variable.
- Les espaces insécables et les apostrophes courbes sont ajoutés à l'affichage : taper des caractères simples.
