import { beforeAll, describe, expect, it } from 'vitest';
import { traduireErreur } from '../../src/python/erreurs.ts';
import { demarrer } from './python.ts';

let python: Awaited<ReturnType<typeof demarrer>>;
beforeAll(async () => {
  python = await demarrer();
  await python.charger(['numpy', 'pandas', 'matplotlib', 'scikit-learn']);
}, 60_000);

const erreur = (code: string) => {
  const e = python.executer(code).erreur;
  if (!e) throw new Error('ce code aurait dû échouer');
  return { ...e, ...traduireErreur(e, code) };
};

describe('harnais', () => {
  it('repart d’un espace neuf à chaque exécution', () => {
    python.executer('secret = 1');
    expect(python.executer('print(secret)').erreur?.type).toBe('NameError');
  });
  it('coupe une sortie trop longue sans planter', () => {
    const r = python.executer('for i in range(100000):\n    print("ligne", i)');
    expect(r.coupee).toBe(true);
    expect(r.sortie.length).toBe(20_000);
  });
  it('dans un exercice de lignes à remettre en ordre, conseille de déplacer la ligne, pas de changer ses espaces', () => {
    const code = 'x = 1\n    y = 2';
    const e = python.executer(code).erreur!;
    expect(traduireErreur(e, code, true).titre).toBe('Ligne mal placée');
    expect(traduireErreur(e, code).titre).toBe('Décalage inattendu');
  });
  it('ne lance pas les tests après une erreur', () => {
    const r = python.executer('x = 1\nx / 0', [{ code: 'assert x == 1' }]);
    expect(r.tests).toEqual([false]);
  });
  it('un test cassé compte comme un échec, pas comme une panne', () => {
    expect(python.executer('x = 1', [{ code: 'assert y == 1' }]).tests).toEqual([false]);
  });
});

describe('outils des tests', () => {
  it('rejouer change les valeurs de départ, pas les calculs', () => {
    const code = 'a = 1\nb = a * 2';
    expect(python.executer(code, [{ code: 'assert rejouer(a=5)["b"] == 10' }]).tests).toEqual([true]);
    expect(python.executer('a = 1\nb = 2', [{ code: 'assert rejouer(a=5)["b"] == 10' }]).tests).toEqual([false]);
  });
  it('rejouer accepte aussi un tableau numpy', () => {
    const code = 'import numpy as np\na = np.array([1, 2])\nb = a * 2';
    expect(python.executer(code, [{ code: 'import numpy as np\nassert rejouer(a=np.array([5]))["b"][0] == 10' }]).tests).toEqual([true]);
  });
  it('graphique donne accès au dessin, même après plt.show ou une relance', () => {
    const code = 'import matplotlib.pyplot as plt\nv = [3, 5]\nplt.bar(["a", "b"], v)\nplt.title("Ventes")\nplt.show()\nplt.plot([1, 2])';
    const r = python.executer(code, [
      { code: 'rejouer(v=[7, 8])\nassert graphique(2).patches[0].get_height() == 7' },
      { code: 'assert graphique(0).get_title() == "Ventes" and len(graphique().lines) == 1' },
      { code: 'graphique(2)' },
    ]);
    expect(r.images).toHaveLength(2);
    expect(r.sortie).toBe('');
    expect(r.tests).toEqual([true, true, false]);
  });
  it('un graphique resté ouvert après une erreur ne revient pas dans le suivant', () => {
    python.executer('import matplotlib.pyplot as plt\nplt.bar([1], [2])\n1 / 0');
    expect(python.executer('import matplotlib.pyplot as plt\nplt.plot([1, 2])').images).toHaveLength(1);
  });
  it('un tableau large reste en un seul morceau', () => {
    const code = 'import pandas as pd\nprint(pd.DataFrame({f"une_longue_colonne_{i}": [1] for i in range(9)}))';
    expect(python.executer(code).sortie.trim().split('\n')).toHaveLength(2);
  });
  it('noms_dans lit la partie droite du signe =', () => {
    const tests = [{ code: 'assert noms_dans("t") == {"a", "b"}' }];
    expect(python.executer('a = 1\nb = 2\nt = a + b', tests).tests).toEqual([true]);
    expect(python.executer('a = 1\nb = 2\nt = 3', tests).tests).toEqual([false]);
  });
});

describe('erreurs en français', () => {
  const NP = 'import numpy as np\na = np.array([1, 2])\n';
  const PD = 'import pandas as pd\ndf = pd.DataFrame({"stock": ["12", "?"]})\n';
  const PL = 'import matplotlib.pyplot as plt\n';
  const SK = 'import pandas as pd\nfrom sklearn.cluster import KMeans\nfrom sklearn.linear_model import LinearRegression, LogisticRegression\ndf = pd.DataFrame({"depot": ["Pau", "Dax", "Pau"], "km": [10, None, 30], "arrets": [1, 2, 3], "duree": [1.5, 2.5, 3.5]})\nm = LinearRegression()\n';
  const cas: [string, string, number, RegExp][] = [
    ['valeur = ___', 'NameError', 1, /trou/],
    ['stock = 3\nprint(stok)', 'NameError', 2, /`stok`.*`stock`/s],
    ['print("a" + 3)', 'TypeError', 1, /texte.*nombre/s],
    ['x = 7,5\nprint(x * 2.5)', 'TypeError', 2, /point/],
    ['print("bonjour)', 'SyntaxError', 1, /guillemet/],
    ['print((1 + 2)', 'SyntaxError', 1, /parenthèse/],
    ['if 3 > 2\n    print(1)', 'SyntaxError', 1, /deux-points/],
    ['for i in range(3):\nprint(i)', 'IndentationError', 2, /décal/],
    ['x = 1\n  y = 2', 'IndentationError', 2, /décal/],
    ['print(10 / 0)', 'ZeroDivisionError', 1, /zéro/],
    ['int("douze")', 'ValueError', 1, /`'douze'`/],
    ['x = [1, 2]\nprint(x[5])', 'IndexError', 2, /0/],
    ['d = {"a": 1}\nprint(d["b"])', 'KeyError', 2, /`'b'`/],
    ['x = 5\nx.append(1)', 'AttributeError', 2, /append/],
    ['import pandaz', 'ModuleNotFoundError', 1, /pandaz/],
    ['open("absent.csv")', 'FileNotFoundError', 1, /absent\.csv/],
    ['def f():\n    return f()\nf()', 'RecursionError', 2, /elle-même/],
    ['nom = input("Ton nom ?")', 'RuntimeError', 1, /input/],
    ['prix = 5\nprix()', 'TypeError', 2, /parenthèses/],
    [`${NP}[2, 1] - [1, 1]`, 'TypeError', 3, /np\.array/],
    [`${NP}a + np.array([1, 2, 3])`, 'ValueError', 3, /même taille.*`\(2,\)`/s],
    [`${NP}a[(a > 1) and (a < 3)]`, 'ValueError', 3, /`&`/],
    [`${NP}a[5]`, 'IndexError', 3, /la dernière est 1/],
    [`${NP}np.array([[1, 2], [3]])`, 'ValueError', 3, /rectangle/],
    [`${NP}np.array(["1", "2"]).sum()`, 'TypeError', 3, /textes/],
    [`${NP}np.array(["1", "2"]) * 2`, 'TypeError', 3, /textes/],
    [`${PD}df["Stock"]`, 'KeyError', 3, /`'Stock'`.*df\.columns/s],
    [`${PD}df[["stock", "prix"]]`, 'KeyError', 3, /`prix`/],
    ['import numpy as np\nA = np.ones((4, 2))\nB = np.ones((3, 5))\nprint(A @ B)', 'ValueError', 4, /`A` a 2 colonnes.*`B` a 3 lignes/],
    [`${PD}df["ref", "stock"]`, 'KeyError', 3, /`df\[\['ref', 'stock'\]\]`/],
    [`${PD}df["stock"].mean()`, 'TypeError', 3, /df\.dtypes/],
    [`${PD}df["stock"].dt.month`, 'AttributeError', 3, /to_datetime/],
    [`${PD}pd.to_numeric(df["stock"])`, 'ValueError', 3, /`\?`/],
    [`${PD}pd.to_datetime(df["stock"], format="%d/%m/%Y")`, 'ValueError', 3, /`12`.*format/s],
    [`${PD}pd.to_numeric(df["stock"], errors="coerce").astype(int)`, 'IntCastingNaNError', 3, /manquante/],
    [`${PD}df["prix"] = [1, 2, 3]`, 'ValueError', 3, /3 valeurs.*2 lignes/s],
    [`${PD}df.merge(df, on="ref")`, 'KeyError', 3, /`'ref'`/],
    [`${PD}df.merge(pd.concat([df, df]), on="stock", validate="many_to_one")`, 'MergeError', 3, /double/],
    [`${PL}plt.bar(["a", "b"], [1, 2, 3])`, 'ValueError', 2, /autant de valeurs/],
    [`${PL}plt.plot([1, 2], [1, 2, 3])`, 'ValueError', 2, /autant de valeurs/],
    [`${PD}df.___()`, 'AttributeError', 3, /trou/],
    [`${SK}m.___(df)`, 'AttributeError', 6, /trou/],
    [`${SK}KMeans(___=3)`, 'TypeError', 6, /trou/],
    [`${SK}KMeans(n_cluster=3)`, 'TypeError', 6, /`KMeans`.*`n_clusters`/],
    [`${SK}m.fit(df["arrets"], df["duree"])`, 'ValueError', 6, /deux paires de crochets/],
    [`${SK}m.fit([1, 2], [1, 2])`, 'ValueError', 6, /deux paires de crochets/],
    [`${SK}m.fit(df[["depot"]], df["duree"])`, 'ValueError', 6, /`'Pau'`.*OneHotEncoder/],
    [`${SK}m.fit(df[["km"]], df["duree"])`, 'ValueError', 6, /cases vides/],
    [`${SK}m.fit(df[["arrets"]], [1, 2])`, 'ValueError', 6, /3 lignes, de l’autre 2/],
    [`${SK}LogisticRegression().fit(df[["arrets"]], df["duree"])`, 'ValueError', 6, /classes/],
    [`${SK}LogisticRegression().fit(df[["arrets"]], [1, 1, 1])`, 'ValueError', 6, /identiques/],
    [`${SK}m.predict(df[["arrets"]])`, 'NotFittedError', 6, /`fit`/],
    [`${SK}print(m.coef_)`, 'AttributeError', 6, /`coef_`.*`fit`/],
    [`${SK}m.fit(df[["arrets"]], df["duree"])\nm.predict(df[["duree"]])`, 'ValueError', 7, /mêmes noms/],
    [`${SK}m.fit([[1], [2]], [1, 2])\nm.predict([[1, 2]])`, 'ValueError', 7, /1 colonne\(s\).*2/],
    [`${SK}KMeans(n_clusters=5).fit(df[["arrets"]])`, 'ValueError', 6, /5 groupes.*3 lignes/],
  ];
  it.each(cas)('%j', (code, type, ligne, motif) => {
    const e = erreur(code);
    expect(e.type).toBe(type);
    expect(e.ligne).toBe(ligne);
    expect(`${e.titre} ${e.explication}`).toMatch(motif);
    expect(e.original).toContain(type);
  });
  it('explique aussi une erreur inconnue, sans l’inventer', () => {
    const e = erreur('donnees = bytearray(b"x")\nvue = memoryview(donnees)\ndonnees.append(1)');
    expect(e.type).toBe('BufferError');
    expect(e.explication).toMatch(/message original/);
  });
});
