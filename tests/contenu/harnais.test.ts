import { beforeAll, describe, expect, it } from 'vitest';
import { traduireErreur } from '../../src/python/erreurs.ts';
import { demarrer } from './python.ts';

let python: Awaited<ReturnType<typeof demarrer>>;
beforeAll(async () => {
  python = await demarrer();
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
  it('noms_dans lit la partie droite du signe =', () => {
    const tests = [{ code: 'assert noms_dans("t") == {"a", "b"}' }];
    expect(python.executer('a = 1\nb = 2\nt = a + b', tests).tests).toEqual([true]);
    expect(python.executer('a = 1\nb = 2\nt = 3', tests).tests).toEqual([false]);
  });
});

describe('erreurs en français', () => {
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
