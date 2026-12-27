// Traduit les erreurs Python en français simple. Le message original reste toujours affiché à côté.

export interface ErreurPython {
  type: string;
  message: string;
  ligne: number | null;
  original: string;
}

export interface Traduction {
  titre: string;
  explication: string;
}

const NOMS: Record<string, string> = {
  int: 'un nombre entier',
  float: 'un nombre à virgule',
  str: 'un texte',
  list: 'une liste',
  dict: 'un dictionnaire',
  tuple: 'un groupe de valeurs',
  bool: 'un vrai/faux',
  NoneType: '« rien » (None)',
  ndarray: 'un tableau numpy',
  Series: 'une colonne (Series)',
  DataFrame: 'un tableau (DataFrame)',
  builtin_function_or_method: 'une fonction',
  function: 'une fonction',
};
const nommer = (type: string) => NOMS[type] ?? `un objet de type \`${type}\``;

const TROU: Traduction = { titre: 'Il reste un trou', explication: 'Remplace les tirets `___` par ta réponse, puis relance.' };

type Regle = [motif: RegExp, traduire: (m: RegExpExecArray, code: string) => Traduction];

const REGLES: Record<string, Regle[]> = {
  NameError: [
    [/name '_+' is not defined/, () => TROU],
    [
      /name '(.+?)' is not defined/,
      (m, code) => {
        const proche = nomProche(m[1]!, code);
        const piste = proche
          ? `Voulais-tu écrire \`${proche}\` ?`
          : 'Vérifie l’orthographe et les majuscules, et que la ligne qui le crée est placée plus haut. Si c’est un texte, mets-le entre guillemets.';
        return { titre: 'Nom inconnu', explication: `Python ne connaît pas le nom \`${m[1]}\`. ${piste}` };
      },
    ],
  ],
  UnboundLocalError: [
    [
      /variable '(.+?)'/,
      (m) => ({
        titre: 'Variable utilisée trop tôt',
        explication: `Dans la fonction, \`${m[1]}\` est lue avant d’avoir reçu une valeur. Passe-la en paramètre ou donne-lui une valeur au début de la fonction.`,
      }),
    ],
  ],
  TypeError: [
    [/unexpected keyword argument '_+'/, () => TROU],
    [
      /(?:(\w+)\.)?(\w+)\(\) got an unexpected keyword argument '(.+?)'(?:\. Did you mean '(.+?)')?/,
      (m) => ({
        titre: 'Réglage inconnu',
        explication: `\`${m[2] === '__init__' ? m[1] : m[2]}\` n’a pas de réglage \`${m[3]}\`. ${m[4] ? `Voulais-tu écrire \`${m[4]}\` ?` : 'Vérifie l’orthographe, et que ce réglage est bien pour cette fonction.'}`,
      }),
    ],
    [
      /unsupported operand type\(s\) for (.+?): 'list' and 'list'/,
      (m, code) => ({
        titre: 'Une liste ne calcule pas',
        explication: `L’opération \`${m[1]}\` n’existe pas entre deux listes. ${/numpy/.test(code) ? 'Transforme-les en tableaux avec `np.array(...)`, ou utilise une boucle.' : 'Utilise une boucle avec `zip` pour calculer valeur par valeur.'}`,
      }),
    ],
    [
      /ufunc '.+?' (?:did not contain|not supported)|string multiply ufunc|resolved dtypes are not compatible/,
      () => ({
        titre: 'Calcul impossible sur ces valeurs',
        explication: 'Le tableau contient sans doute des textes, ou un mélange. Affiche-le : des nombres entre guillemets sont des textes.',
      }),
    ],
    [
      /cannot perform|does not support operation/i,
      () => ({
        titre: 'Calcul impossible sur cette colonne',
        explication: 'La colonne contient des textes. Regarde `df.dtypes`, puis convertis-la en nombres avant de calculer.',
      }),
    ],
    [
      /can only concatenate str \(not "(.+?)"\) to str/,
      (m, code) => ({
        titre: 'Texte et nombre mélangés',
        explication: `Le \`+\` ne peut pas coller un texte et ${nommer(m[1]!)}. Pour les afficher ensemble, sépare-les par une virgule : \`print("Stock :", stock)\`. Pour coller un nombre à un texte, transforme-le avec \`str(...)\`.${/pandas/.test(code) ? ' Si l’erreur vient d’une colonne, regarde `df.dtypes` : elle contient des textes.' : ''}`,
      }),
    ],
    [
      /unsupported operand type\(s\) for (.+?): '(.+?)' and '(.+?)'/,
      (m) => ({
        titre: 'Opération impossible',
        explication: `L’opération \`${m[1]}\` ne marche pas entre ${nommer(m[2]!)} et ${nommer(m[3]!)}. Vérifie ce que contient chaque variable avec \`print\`.${virgule([m[2]!, m[3]!])}`,
      }),
    ],
    [
      /can't multiply sequence by non-int of type '(.+?)'/,
      (_m, code) => ({
        titre: 'Multiplication impossible',
        explication: `Un texte, une liste ou un groupe de valeurs ne se multiplie pas par un nombre à virgule. Vérifie que ta variable contient bien un nombre.${/\d,\d/.test(code) ? ' As-tu écrit un nombre avec une virgule ? En Python, il faut un point : `7.5`.' : ''}`,
      }),
    ],
    [
      /'(.+?)' object is not callable/,
      (m) => ({
        titre: 'Ce n’est pas une fonction',
        explication: `Tu as mis des parenthèses après ${nommer(m[1]!)}, comme pour lancer une fonction. S’il s’agit d’un calcul, il manque peut-être \`*\` avant la parenthèse.`,
      }),
    ],
    [
      /'(.+?)' object is not subscriptable/,
      (m) => ({
        titre: 'Crochets impossibles ici',
        explication: `Les crochets \`[ ]\` servent à prendre un élément dans une liste, un texte ou un dictionnaire. Ici, la variable contient ${nommer(m[1]!)}.`,
      }),
    ],
    [
      /'(.+?)' object is not iterable/,
      (m) => ({
        titre: 'Rien à parcourir',
        explication: `Une boucle a besoin d’une liste ou d’une suite. Ici, elle a reçu ${nommer(m[1]!)}. Pour répéter n fois, utilise \`range(n)\`.`,
      }),
    ],
    [
      /(.+?)\(\) missing (\d+) required positional arguments?: (.+)/,
      (m) => ({
        titre: 'Il manque une information',
        explication: `La fonction \`${m[1]}\` attend encore : ${m[3]!.replaceAll("'", '`').replace(' and ', ' et ')}. Ajoute ce qui manque entre les parenthèses.`,
      }),
    ],
    [
      /(\w+)\.(\w+)\(\) takes (.+?) positional arguments? but (\d+) (?:was|were) given/,
      (m) => ({
        titre: 'Trop d’informations pour cette méthode',
        explication: `\`${m[2]}\` a reçu ${m[4]} valeurs, en comptant l’objet que Python donne tout seul. Vérifie que \`self\` est bien le premier paramètre de sa ligne \`def\`, puis compte les autres.`,
      }),
    ],
    [
      /(.+?)\(\) takes (.+?) positional arguments? but (\d+) (?:was|were) given/,
      (m) => ({
        titre: 'Trop d’informations',
        explication: `Tu as donné ${m[3]} valeur(s) à \`${m[1]}\`, qui n’en accepte pas autant. Compare avec sa ligne \`def\`.`,
      }),
    ],
  ],
  ValueError: [
    [
      /Expected a 2-dimensional container|Expected 2D array/,
      () => ({
        titre: 'Le modèle attend un tableau',
        explication: 'Il veut des lignes et des colonnes, même pour une seule colonne. Avec pandas, mets deux paires de crochets : `df[["distance"]]`. Sans pandas, une liste de lignes : `[[10], [20]]`.',
      }),
    ],
    [
      /contains NaN|Input contains NaN/,
      () => ({
        titre: 'Il manque des valeurs',
        explication: 'Ce modèle refuse les cases vides (`NaN`). Compte-les avec `df.isna().sum()`, puis remplis-les ou retire les lignes avec `dropna`.',
      }),
    ],
    [
      /inconsistent numbers of samples: \[(\d+), (\d+)\]/,
      (m) => ({
        titre: 'Nombres de lignes différents',
        explication: `D’un côté il y a ${m[1]} lignes, de l’autre ${m[2]}. Il faut une réponse par ligne. As-tu mélangé l’entraînement et le test ?`,
      }),
    ],
    [
      /Unknown label type|mix of continuous and binary/,
      () => ({
        titre: 'Des classes, pas des nombres à virgule',
        explication: 'Cette fonction attend des classes, comme 0 et 1. Tu lui donnes des nombres à virgule. Pour prévoir une quantité, il faut un modèle de régression. Pour passer d’une probabilité à une classe, compare-la à un seuil.',
      }),
    ],
    [
      /feature names should match/,
      () => ({
        titre: 'Pas les mêmes colonnes',
        explication: 'Le modèle a appris avec certaines colonnes. Pour prévoir, il lui faut exactement les mêmes, avec les mêmes noms et dans le même ordre.',
      }),
    ],
    [
      /X has (\d+) features, but (\w+) is expecting (\d+)/,
      (m) => ({
        titre: 'Pas le bon nombre de colonnes',
        explication: `Le modèle a appris avec ${m[3]} colonne(s), et tu lui en donnes ${m[1]}. Utilise les mêmes colonnes pour apprendre et pour prévoir.`,
      }),
    ],
    [
      /only one class/,
      () => ({
        titre: 'Une seule classe',
        explication: 'Toutes les réponses d’entraînement sont identiques : le modèle n’a rien à distinguer. Vérifie la colonne donnée comme réponse.',
      }),
    ],
    [
      /unknown categories \[(.+?)\]/,
      (m) => ({
        titre: 'Catégorie jamais vue',
        explication: `\`${m[1]}\` n’était pas dans les lignes d’entraînement. Avec \`OneHotEncoder(handle_unknown="ignore")\`, une catégorie inconnue donne des zéros au lieu d’une erreur.`,
      }),
    ],
    [
      /n_samples=(\d+) should be >= n_clusters=(\d+)|n_splits=(\d+) greater than the number of samples: n_samples=(\d+)/,
      (m) => ({
        titre: 'Pas assez de lignes',
        explication: m[1] ? `Tu demandes ${m[2]} groupes avec seulement ${m[1]} lignes.` : `Tu demandes ${m[3]} morceaux avec seulement ${m[4]} lignes.`,
      }),
    ],
    [
      /truth value of an? (?:array|Series|DataFrame)/,
      () => ({
        titre: 'Vrai ou faux pour toute une colonne ?',
        explication: 'Un test sur un tableau donne une réponse par valeur, pas une seule. Pour combiner deux tests, écris `&` ou `|` au lieu de `and` ou `or`, et mets chaque test entre parenthèses : `(a > 1) & (a < 5)`.',
      }),
    ],
    [
      /operands could not be broadcast together with shapes \((.+?)\) \((.+?)\)/,
      (m) => ({
        titre: 'Tailles différentes',
        explication: `Les deux tableaux n’ont pas la même taille : \`(${m[1]})\` et \`(${m[2]})\`. Pour calculer valeur par valeur, il en faut autant de chaque côté. Vérifie avec \`.shape\`.`,
      }),
    ],
    [
      /matmul: .*\(size (\d+) is different from (\d+)\)/,
      (m) => ({
        titre: 'Tailles qui ne s’emboîtent pas',
        explication: `Avec \`A @ B\`, le nombre de colonnes de \`A\` doit être égal au nombre de lignes de \`B\`. Ici, \`A\` a ${m[2]} colonnes et \`B\` a ${m[1]} lignes. Affiche les deux \`.shape\` : tu as peut-être inversé l’ordre, ou oublié un \`.T\`.`,
      }),
    ],
    [
      /setting an array element with a sequence|inhomogeneous shape/,
      () => ({
        titre: 'Lignes de longueurs différentes',
        explication: 'Un tableau est un rectangle : toutes ses lignes doivent avoir le même nombre de valeurs. Compte-les.',
      }),
    ],
    [
      /All arrays must be of the same length|Length of values \((\d+)\) does not match length of index \((\d+)\)/,
      (m) => ({
        titre: 'Colonnes de longueurs différentes',
        explication: `${m[1] ? `La colonne a ${m[1]} valeurs, le tableau a ${m[2]} lignes. ` : ''}Dans un DataFrame, toutes les colonnes ont le même nombre de lignes.`,
      }),
    ],
    [
      /have same first dimension, but have shapes \((.+?)\) and \((.+?)\)|x and y must be the same size|shape mismatch/,
      () => ({
        titre: 'Le graphique n’a pas ses deux listes',
        explication: 'Il faut autant de valeurs en largeur qu’en hauteur : chaque barre ou chaque point a une position et une valeur. Compte les deux.',
      }),
    ],
    [
      /time data "(.+?)" doesn't match format|day is out of range|unconverted data remains/,
      (m) => ({
        titre: 'Date illisible',
        explication: `${m[1] ? `La date \`${m[1]}\` ne suit pas le format demandé. ` : ''}Compare une date de la colonne et le format, signe par signe : \`%d/%m/%Y\` lit \`31/01/2027\`. \`errors="coerce"\` remplace les dates illisibles par un manque.`,
      }),
    ],
    [
      /Unable to parse string "(.+?)"/,
      (m) => ({
        titre: 'Nombre illisible',
        explication: `La colonne contient \`${m[1]}\`, qui n’est pas un nombre. Avec \`errors="coerce"\`, une valeur illisible devient un manque, que tu peux compter puis traiter.`,
      }),
    ],
    [
      /cannot convert float NaN to integer|Cannot convert non-finite values/,
      () => ({
        titre: 'Une valeur manque',
        explication: 'Une valeur manquante (`NaN`) ne peut pas devenir un nombre entier. Remplis-la ou retire sa ligne avant de convertir.',
      }),
    ],
    [
      /invalid literal for int\(\) with base 10: (.+)/,
      (m) => ({
        titre: 'Conversion impossible',
        explication: `\`int\` ne sait pas transformer \`${m[1]}\` en nombre entier. Il faut un texte fait uniquement de chiffres, comme \`"12"\`.`,
      }),
    ],
    [
      /could not convert string to float: (.+)/,
      (m, code) => ({
        titre: 'Conversion impossible',
        explication: /sklearn/.test(code)
          ? `Le modèle ne calcule qu’avec des nombres, et une colonne contient le texte \`${m[1]}\`. Retire cette colonne, ou transforme-la avec \`OneHotEncoder\`.`
          : `\`float\` ne sait pas transformer \`${m[1]}\` en nombre. Vérifie qu’il n’y a ni lettre, ni virgule : en Python, on écrit \`7.5\`.`,
      }),
    ],
    [
      /too many values to unpack|not enough values to unpack/,
      () => ({
        titre: 'Le compte n’y est pas',
        explication: 'Tu ranges plusieurs valeurs d’un coup, mais il n’y a pas autant de noms à gauche que de valeurs à droite.',
      }),
    ],
  ],
  ZeroDivisionError: [
    [
      /./,
      () => ({
        titre: 'Division par zéro',
        explication: 'On ne peut pas diviser par zéro. Vérifie la valeur placée après `/` : elle vaut 0 à cette ligne.',
      }),
    ],
  ],
  IndexError: [
    [
      /boolean index did not match/,
      () => ({
        titre: 'Masque de mauvaise taille',
        explication: 'Le masque doit avoir autant de vrai/faux que le tableau a de valeurs. Construis-le à partir du même tableau.',
      }),
    ],
    [
      /index (-?\d+) is out of bounds for axis (\d) with size (\d+)/,
      (m) => ({
        titre: 'Position hors du tableau',
        explication: `Tu demandes la place ${m[1]}, mais il n’y a que ${m[3]} valeurs dans ce sens. Les places commencent à 0 : la dernière est ${Number(m[3]) - 1}.`,
      }),
    ],
    [
      /too many indices/,
      () => ({
        titre: 'Trop de positions',
        explication: 'Le tableau n’a qu’une seule dimension : donne une seule position entre les crochets. Vérifie avec `.shape`.',
      }),
    ],
    [
      /only integers, slices/,
      () => ({
        titre: 'Position incorrecte',
        explication: 'Entre les crochets d’un tableau numpy, il faut des nombres entiers ou un masque. Un nom de colonne ne marche qu’avec pandas.',
      }),
    ],
    [
      /./,
      () => ({
        titre: 'Position hors de la liste',
        explication: 'Tu demandes une place qui n’existe pas. Les places commencent à 0 : une liste de 3 valeurs a les places 0, 1 et 2.',
      }),
    ],
  ],
  KeyError: [
    [
      /^\((.+), (.+)\)$/,
      (m) => ({
        titre: 'Il manque des crochets',
        explication: `Pour prendre plusieurs colonnes, il faut donner une liste, donc deux paires de crochets : \`df[[${m[1]}, ${m[2]}]]\`.`,
      }),
    ],
    [
      /(.+)/,
      (m, code) =>
        /pandas/.test(code)
          ? {
              titre: 'Colonne introuvable',
              explication: `Le nom \`${/\['?(.+?)'?\] not/.exec(m[1]!)?.[1] ?? m[1]!}\` n’existe pas dans ce tableau. Affiche \`df.columns\` et compare : majuscule, accent, espace en trop, ou mauvais séparateur à la lecture du fichier.`,
            }
          : {
              titre: 'Clé absente',
              explication: `Le dictionnaire n’a pas de clé \`${m[1]}\`. Vérifie l’orthographe, les majuscules et les accents.`,
            },
    ],
  ],
  IntCastingNaNError: [
    [
      /./,
      () => ({
        titre: 'Une valeur manque',
        explication: 'Une valeur manquante (`NaN`) ne peut pas devenir un nombre entier. Remplis-la ou retire sa ligne avant de convertir.',
      }),
    ],
  ],
  NotFittedError: [
    [
      /./,
      () => ({
        titre: 'Le modèle n’a pas encore appris',
        explication: 'Avant `predict` ou `transform`, il faut entraîner le modèle avec `fit`, sur les lignes d’entraînement.',
      }),
    ],
  ],
  InvalidParameterError: [
    [
      /The '(.+?)' parameter of (\w+)/,
      (m) => ({
        titre: 'Valeur de réglage refusée',
        explication: `\`${m[2]}\` n’accepte pas cette valeur pour \`${m[1]}\`. Compare avec l’exemple de la leçon, lettre par lettre.`,
      }),
    ],
  ],
  MergeError: [
    [
      /not unique in right|not a many-to-one/,
      () => ({
        titre: 'La clé est en double à droite',
        explication: 'Dans le tableau de droite, une même clé apparaît sur plusieurs lignes : la jointure multiplierait les lignes de gauche. Retire d’abord ces doublons.',
      }),
    ],
  ],
  AttributeError: [
    [/has no attribute '_+'/, () => TROU],
    [
      /'(.+?)' object has no attribute '(\w+_)'/,
      (m) => ({
        titre: 'Le modèle n’a pas encore appris',
        explication: `\`${m[2]}\` finit par un tiret bas : cette valeur n’existe qu’après l’entraînement. Appelle d’abord \`fit\`, puis relance.`,
      }),
    ],
    [
      /Can only use \.(\w+) accessor with (string|datetime)/,
      (m) => ({
        titre: 'Mauvais type de colonne',
        explication:
          m[1] === 'dt'
            ? '`.dt` ne marche que sur une colonne de dates. La tienne contient sans doute encore des textes : convertis-la avec `pd.to_datetime`.'
            : '`.str` ne marche que sur une colonne de textes. La tienne contient autre chose : regarde `df.dtypes`.',
      }),
    ],
    [
      /'(.+?)' object has no attribute '(.+?)'/,
      (m, code) =>
        new RegExp(`^\\s*class ${m[1]}\\b`, 'm').test(code)
          ? {
              titre: 'Attribut absent de l’objet',
              explication: `Cet objet \`${m[1]}\` n’a pas de \`.${m[2]}\`. Un attribut se crée dans \`__init__\`, avec \`self.${m[2]} = ...\`. Une méthode s’écrit dans la classe, avec \`def ${m[2]}(self):\`.`,
            }
          : {
              titre: 'Action inconnue pour cet objet',
              explication: `\`.${m[2]}\` n’existe pas pour ${nommer(m[1]!)}. Vérifie l’orthographe, et que la variable contient bien ce que tu crois.`,
            },
    ],
    [
      /module '(.+?)' has no attribute '(.+?)'/,
      (m) => ({
        titre: 'Nom absent du module',
        explication: `Le module \`${m[1]}\` ne contient pas \`${m[2]}\`. Vérifie l’orthographe.`,
      }),
    ],
  ],
  ModuleNotFoundError: [
    [
      /No module named '(.+?)'/,
      (m) => ({
        titre: 'Module introuvable',
        explication: `Le module \`${m[1]}\` n’est pas disponible ici. Vérifie son nom. Dans l’app, seules les bibliothèques prévues par la leçon sont chargées.`,
      }),
    ],
  ],
  FileNotFoundError: [
    [
      /: '(.+?)'/,
      (m) => ({
        titre: 'Fichier introuvable',
        explication: `Python ne trouve pas le fichier \`${m[1]}\`. Vérifie son nom et son extension.`,
      }),
    ],
  ],
  RecursionError: [
    [
      /./,
      () => ({
        titre: 'Appels sans fin',
        explication: 'Une fonction s’appelle elle-même sans jamais s’arrêter. Il lui faut un cas où elle répond sans se rappeler.',
      }),
    ],
  ],
  RuntimeError: [
    [
      /PYQUEST_INPUT/,
      () => ({
        titre: 'Pas de saisie au clavier ici',
        explication: '`input()` ne marche pas dans l’app. Donne directement une valeur à ta variable, par exemple `quantite = 12`.',
      }),
    ],
  ],
  MemoryError: [
    [
      /./,
      () => ({
        titre: 'Mémoire pleine',
        explication: 'Le programme demande plus de mémoire que l’appareil ne peut en donner. Réduis la quantité de données.',
      }),
    ],
  ],
  SyntaxError: [
    [
      /unterminated (?:triple-quoted )?(?:f-)?string literal/,
      () => ({
        titre: 'Guillemet oublié',
        explication: 'Un texte est ouvert mais jamais refermé. Ajoute le guillemet manquant à la fin du texte.',
      }),
    ],
    [
      /'([([{])' was never closed/,
      (m) => ({
        titre: 'Parenthèse ou crochet non refermé',
        explication: `Il manque la fermeture de \`${m[1]}\` : ${m[1] === '(' ? 'ajoute une parenthèse `)`' : m[1] === '[' ? 'ajoute un crochet `]`' : 'ajoute une accolade `}`'}.`,
      }),
    ],
    [
      /unmatched '(.)'/,
      (m) => ({
        titre: 'Fermeture en trop',
        explication: `Il y a un \`${m[1]}\` sans son ouverture. Retire-le, ou ajoute l’ouverture qui manque.`,
      }),
    ],
    [
      /expected ':'/,
      () => ({
        titre: 'Deux-points oubliés',
        explication: 'Une ligne qui commence par `if`, `for`, `while`, `def` ou `else` se termine par deux-points `:`.',
      }),
    ],
    [
      /Maybe you meant '==' or ':='|cannot assign to .+ here/,
      () => ({
        titre: 'Un signe = de trop ou de moins',
        explication: 'Pour ranger une valeur, on écrit `nom = valeur`, avec le nom à gauche. Pour comparer deux valeurs, on écrit `==`.',
      }),
    ],
    [
      /cannot assign to/,
      () => ({
        titre: 'On ne peut rien ranger ici',
        explication: 'À gauche du signe `=`, il faut un nom de variable, par exemple `total = 3 + 2`.',
      }),
    ],
    [
      /invalid character '(.)'/,
      (m) => ({
        titre: 'Caractère non reconnu',
        explication: `Python ne comprend pas le caractère \`${m[1]}\`. Il vient souvent d’un copier-coller. Retape-le au clavier.`,
      }),
    ],
    [
      /Perhaps you forgot a comma/,
      () => ({
        titre: 'Virgule oubliée ?',
        explication: 'Entre deux valeurs d’une liste ou d’un `print`, il faut une virgule.',
      }),
    ],
    [
      /./,
      () => ({
        titre: 'Python ne comprend pas cette ligne',
        explication: 'La phrase est mal écrite pour Python. Regarde la ligne indiquée et celle du dessus : signe oublié, guillemet, parenthèse, deux-points.',
      }),
    ],
  ],
  IndentationError: [
    [
      /expected an indented block/,
      () => ({
        titre: 'Ligne à décaler',
        explication: 'Après une ligne qui finit par `:`, la suite doit être décalée de 4 espaces vers la droite. Utilise la touche Tab.',
      }),
    ],
    [
      /./,
      () => ({
        titre: 'Décalage inattendu',
        explication: 'Cette ligne n’est pas alignée avec les autres. Retire les espaces en trop au début, ou décale-la autant que la ligne du dessus.',
      }),
    ],
  ],
};
REGLES.TabError = REGLES.IndentationError!;

/** Un groupe de valeurs dans un calcul vient souvent d'une virgule décimale à la française. */
function virgule(types: string[]) {
  return types.includes('tuple') ? ' As-tu écrit un nombre avec une virgule ? En Python, il faut un point : `7.5`.' : '';
}

function distance(a: string, b: string) {
  let precedente = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i];
    for (let j = 1; j <= b.length; j++) {
      ligne[j] = Math.min(precedente[j]! + 1, ligne[j - 1]! + 1, precedente[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    precedente = ligne;
  }
  return precedente[b.length]!;
}

/** Cherche dans le code un nom créé par l'apprenant qui ressemble au nom inconnu. */
function nomProche(nom: string, code: string) {
  const crees = new Set([...code.matchAll(/^\s*([A-Za-zÀ-ÿ_]\w*)\s*=(?!=)/gm)].map((m) => m[1]!));
  crees.add('print');
  crees.delete(nom);
  const seuil = nom.length > 5 ? 2 : 1;
  return [...crees]
    .map((c) => ({ c, d: distance(nom.toLowerCase(), c.toLowerCase()) }))
    .filter(({ d }) => d <= seuil)
    .sort((x, y) => x.d - y.d)[0]?.c;
}

/** Message que l'apprenant a écrit lui-même avec raise. */
function messageMaison(erreur: ErreurPython, code: string): Traduction | null {
  if (!erreur.message || !new RegExp(`raise ${erreur.type}\\(`).test(code) || !code.includes(erreur.message)) return null;
  return {
    titre: 'Ton programme a signalé un problème',
    explication: `C’est ton \`raise\` qui s’est déclenché, avec le message « ${erreur.message} ». Pour que le programme continue, place l’appel dans un \`try\` et traite l’erreur dans \`except ${erreur.type}\`.`,
  };
}

/** `lignesFixes` : l'exercice donne les lignes toutes faites, seul leur ordre se change. */
export function traduireErreur(erreur: ErreurPython, code: string, lignesFixes = false): Traduction {
  const maison = messageMaison(erreur, code);
  if (maison) return maison;
  if (lignesFixes && ['IndentationError', 'TabError', 'SyntaxError'].includes(erreur.type)) {
    return {
      titre: 'Ligne mal placée',
      explication: 'Chaque ligne est bien écrite, espaces du début compris. C’est la place de cette ligne qui ne va pas : cherche celle qui doit venir juste avant.',
    };
  }
  for (const [motif, traduire] of REGLES[erreur.type] ?? []) {
    const m = motif.exec(erreur.message);
    if (m) return traduire(m, code);
  }
  return {
    titre: 'Le programme s’est arrêté',
    explication: 'Je n’ai pas de traduction pour cette erreur. Lis le message original ci-dessous et regarde la ligne indiquée.',
  };
}
