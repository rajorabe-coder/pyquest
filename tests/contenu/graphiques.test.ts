// Les graphiques à curseurs calculent en TypeScript. Ici, Python refait chaque calcul de son côté.
import katex from 'katex';
import { beforeAll, describe, expect, it } from 'vitest';
import { GRAPHIQUES, type NomGraphique } from '../../src/graphiques/index.ts';
import type { Graphique, Reglages } from '../../src/graphiques/types.ts';
import { etapes, fiches, rang, symboles } from './lire.ts';
import { demarrer } from './python.ts';

let python: Awaited<ReturnType<typeof demarrer>>;
beforeAll(async () => {
  python = await demarrer();
  await python.charger(['numpy']);
}, 60_000);

/** Pour chaque graphique, une fonction Python qui reçoit les réglages et rend les mêmes valeurs. */
const PYTHON: Record<NomGraphique, string> = {
  exponentielle: `return dict(exponentielle=math.exp(x), retour=x)`,
  norme: `u = np.array([u1, u2]); return dict(norme2=np.linalg.norm(u), norme1=np.linalg.norm(u, 1))`,
  'produit-scalaire': `
    u, v = np.array([3, 4]), np.array([v1, v2])
    r = dict(produit=u @ v)
    if v.any(): r["cosinus"] = u @ v / np.linalg.norm(u) / np.linalg.norm(v)
    return r`,
  projection: `
    u, v = np.array([2.0, 1.0]), np.array([v1, v2], dtype=float)
    c = np.linalg.lstsq(u.reshape(2, 1), v, rcond=None)[0][0]
    return dict(coefficient=c, ombre1=2 * c, ombre2=c, reste=np.linalg.norm(v - c * u))`,
  'produit-matriciel': `
    A, B = np.array([[2, 0, 1], [1, 3, 2]]), np.array([[5, 20], [4, 10], [8, 30]])
    return dict(case=(A @ B)[i - 1, j - 1])`,
  'vecteurs-propres': `
    A = np.array([[2, 1], [1, 2]]); t = math.radians(angle); v = np.array([math.cos(t), math.sin(t)]); w = A @ v
    r = dict(av1=w[0], av2=w[1], ecart=np.linalg.det(np.array([v, w])))
    if angle in (45, 135): r["lambda"] = {45: max, 135: min}[angle](np.linalg.eigvalsh(A))
    return r`,
  tangente: `
    f = lambda t: t ** 2
    return dict(corde=(f(x + h) - f(x)) / h, pente=(f(x + 1e-5) - f(x - 1e-5)) / 2e-5)`,
  gradient: `
    f = lambda a, b: a ** 2 + 2 * b ** 2
    d = 1e-5
    return dict(valeur=f(x1, x2), g1=(f(x1 + d, x2) - f(x1 - d, x2)) / (2 * d), g2=(f(x1, x2 + d) - f(x1, x2 - d)) / (2 * d))`,
  convexite: `
    g = [lambda t: t ** 2 / 2 + 1, lambda t: t ** 4 / 4 - 2 * t ** 2 + t / 2 + 5][int(f)]
    s = np.linspace(a, b, 2001)
    corde = np.interp(s, [a, b], [g(a), g(b)])
    return dict(courbe=g((a + b) / 2), corde=(g(a) + g(b)) / 2, dessous=int((corde - g(s) < -1e-9).any()))`,
  dispersion: `
    x = np.array([centre + k * ecart for k in range(-2, 3)])
    return dict(moyenne=x.mean(), variance=x.var(), ecartType=x.std())`,
  'loi-normale': `
    from statistics import NormalDist
    d = NormalDist(mu, sigma)
    return dict(cote=(x - mu) / sigma, probabilite=d.cdf(x), sommet=d.pdf(mu))`,
  bayes: `
    a, d, q = abimes / 100, detection / 100, fausses / 100
    return dict(justes=1000 * a * d, tort=1000 * (1 - a) * q, apres=a * d / (a * d + (1 - a) * q))`,
  correlation: `
    p = np.array([[1, 2], [2, 3], [3, 3], [4, 5], [5, 4], [6, 6], [7, 7], [8, 7], [x, y]], dtype=float).T
    return dict(covariance=np.cov(p, bias=True)[0, 1], correlation=np.corrcoef(p)[0, 1])`,
  intervalles: `return dict(marge=1.96 * 10 / math.sqrt(n))`,
  vraisemblance: `
    p = round(p, 2)
    L = lambda q: math.prod([q] * int(k) + [1 - q] * int(10 - k))
    grille = [q / 1000 for q in range(1, 1000)]
    s = max(grille, key=L)
    return dict(vraisemblance=L(p), log=k * math.log(p) + (10 - k) * math.log(1 - p), sommet=0 if k == 0 else 1 if k == 10 else s)`,
};

/** Toutes les positions des curseurs, ou un échantillon régulier s'il y en a trop. */
function positions({ curseurs }: Graphique): Reglages[] {
  const toutes = curseurs.reduce<Reglages[]>(
    (liste, c) => {
      const crans = Array.from({ length: Math.round((c.max - c.min) / c.pas) + 1 }, (_, i) => Number((c.min + i * c.pas).toFixed(6)));
      return liste.flatMap((r) => crans.map((v) => ({ ...r, [c.id]: v })));
    },
    [{}],
  );
  const pas = Math.max(1, Math.floor(toutes.length / 400));
  return toutes.filter((_, i) => i % pas === 0);
}

describe.each(Object.entries(GRAPHIQUES) as [NomGraphique, Graphique][])('graphique %s', (nom, graphique) => {
  it('donne les mêmes valeurs que Python', () => {
    const essais = positions(graphique);
    const corps = PYTHON[nom].trim().replaceAll('\n    ', '\n');
    const code = `def attendu(${graphique.curseurs.map((c) => c.id).join(', ')}):\n${corps.replace(/^/gm, '    ')}\nresultats = [{k: float(v) for k, v in attendu(**e).items()} for e in essais]`;
    const attendus = JSON.parse(python.calculer(`import json, math\nimport numpy as np\nessais = json.loads('''${JSON.stringify(essais)}''')\n${code}\njson.dumps(resultats)`)) as Record<string, number>[];
    essais.forEach((r, i) => {
      const { valeurs } = graphique.dessiner(r);
      for (const [k, v] of Object.entries(attendus[i]!)) {
        expect(Math.abs(valeurs[k]! - v), `${nom} ${JSON.stringify(r)} ${k} : ${valeurs[k]} au lieu de ${v}`).toBeLessThan(1e-6);
      }
    });
  });

  it('écrit des formules lisibles, avec des symboles déjà enseignés', () => {
    const limite = Math.min(...fiches.filter((f) => f.fiche.graphique?.type === nom).map((f) => rang.get(f.fiche.id)!), etapes.length);
    for (const r of positions(graphique)) {
      const { formules, phrase, formes = [] } = graphique.dessiner(r);
      for (const f of formules) {
        for (const [, id] of f.matchAll(/\\sym\{([a-z0-9-]+)\}/g)) {
          expect(symboles[id!], `symbole ${id}`).toBeDefined();
          expect(rang.get(symboles[id!]!.fiche)!, `${nom} : ${id}`).toBeLessThanOrEqual(limite);
        }
        const html = katex.renderToString(f.replace(/\\sym\{[a-z0-9-]+\}/g, ''), { throwOnError: true, strict: false, trust: true });
        expect(html).not.toContain('NaN');
      }
      expect(phrase + JSON.stringify(formes)).not.toMatch(/NaN|undefined|\bnull\b|Infinity/);
    }
  });
});

it('chaque graphique sert dans une fiche', () => {
  const utilises = fiches.map((f) => f.fiche.graphique?.type);
  expect(Object.keys(GRAPHIQUES).filter((n) => !utilises.includes(n as NomGraphique))).toEqual([]);
});
