// Les graphiques à curseurs calculent en TypeScript. Ici, Python refait chaque calcul de son côté.
import katex from 'katex';
import { beforeAll, describe, expect, it } from 'vitest';
import { GRAPHIQUES, type NomGraphique } from '../../src/graphiques/index.ts';
import { CLIENTS, DEPARTS, PALETTES } from '../../src/graphiques/groupes.ts';
import { ABSCISSES, ECHANTILLONS, LIVRAISONS, RETARDS, RISQUES, TOURNEES } from '../../src/graphiques/modeles.ts';
import { COLIS, QUAI, SCORES } from '../../src/graphiques/reseaux.ts';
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
  'moindres-carres': `
    x, y = np.array(${JSON.stringify(TOURNEES)}, dtype=float).T
    A = np.column_stack([x, np.ones(5)])
    meilleur = np.linalg.lstsq(A, y, rcond=None)[0]
    return dict(cout=((y - w * x - b) ** 2).mean(), minimum=((y - A @ meilleur) ** 2).mean())`,
  metriques: `
    e = np.array([petite] * 4 + [grosse])
    return dict(mae=np.abs(e).mean(), rmse=np.linalg.norm(e) / math.sqrt(5))`,
  descente: `
    x, y, w = np.array([1, 2]), np.array([2, 4]), 0.0
    for _ in range(int(pas)): w = w - eta * 2 * ((w * x - y) * x).mean()
    return dict(w=w, cout=((w * x - y) ** 2).mean())`,
  sigmoide: `
    x, y = np.array(${JSON.stringify(LIVRAISONS)}, dtype=float).T
    p = 1 / (1 + np.exp(-(w * x + b)))
    return dict(perte=-(y * np.log(p) + (1 - y) * np.log(1 - p)).mean(), bascule=-b / w)`,
  seuil: `
    r = np.array(${JSON.stringify([...RISQUES.retard, ...RISQUES.heure])}) / 100
    y = np.arange(len(r)) < ${RISQUES.retard.length}
    a = r >= round(s, 2)
    return dict(precision=y[a].mean(), rappel=a[y].mean(), fausses=a[~y].mean())`,
  surapprentissage: `
    x, y = np.array(${JSON.stringify(ABSCISSES)}), np.array(${JSON.stringify(ECHANTILLONS)})[int(echantillon) - 1]
    f, g = np.polynomial.Polynomial.fit(x, y, int(degre)), np.linspace(-1, 1, 101)
    return dict(points=math.sqrt(((f(x) - y) ** 2).mean()), verite=math.sqrt(((f(g) - g ** 2) ** 2).mean()), reponse=f(0.9))`,
  regularisation: `
    x, y = np.array([1.0, 2.0]), lien / 5 * np.array([1.0, 2.0])
    ridge = np.linalg.lstsq(np.append(x, math.sqrt(alpha)).reshape(3, 1), np.append(y, 0), rcond=None)[0][0]
    pente = lambda w: -(x * (y - w * x)).mean() + alpha
    bas, haut = 0.0, 5.0
    for _ in range(60):
        milieu = (bas + haut) / 2
        bas, haut = (milieu, haut) if pente(milieu) < 0 else (bas, milieu)
    return dict(ridge=ridge, lasso=bas)`,
  coupure: `
    x, y = np.array(${JSON.stringify(RETARDS)}, dtype=float).T
    g = lambda t: 2 * t.mean() * (1 - t.mean())
    a, b = y[x <= seuil], y[x > seuil]
    return dict(gauche=g(a), droite=g(b), gain=g(y) - (len(a) * g(a) + len(b) * g(b)) / 10)`,
  'k-means': `
    P = np.array(${JSON.stringify(CLIENTS)}, dtype=float); c = np.array(${JSON.stringify(DEPARTS)}, dtype=float)[int(depart)]; g = None
    for e in range(1, int(etape) + 1):
        if e % 2: g = np.argmin(np.linalg.norm(P[:, None] - c[None], axis=2), axis=1)
        else: c = np.array([P[g == k].mean(axis=0) for k in range(2)])
    r = dict(x1=c[0, 0], y1=c[0, 1], x2=c[1, 0], y2=c[1, 1])
    if g is not None: r["inertie"] = (np.linalg.norm(P - c[g], axis=1) ** 2).sum()
    return r`,
  acp: `
    P = np.array(${JSON.stringify(PALETTES)}, dtype=float); t = math.radians(angle); v = np.array([math.cos(t), math.sin(t)])
    return dict(variance=(P @ v).var(), part=v @ np.cov(P.T, bias=True) @ v / np.linalg.eigvalsh(np.cov(P.T, bias=True)).sum())`,  neurone: `
    Q = np.array(${JSON.stringify(QUAI)}); w = np.array([w1, w2]); z = np.array([4, 3]) @ w + b
    return dict(erreurs=((Q[:, :2] @ w + b > 0) != Q[:, 2]).sum(), z=z, a=1 / (1 + math.exp(-z)))`,
  activation: `
    f = [lambda t: 1 / (1 + math.exp(-t)), math.tanh, lambda t: max(0, t)][int(fonction)]
    return dict(a=f(z), pente=(z > 0) if fonction == 2 else (f(z + 1e-5) - f(z - 1e-5)) / 2e-5)`,
  softmax: `
    e = np.exp([z1, z2, z3]); p = e / e.sum()
    return dict(p1=p[0], p2=p[1], p3=p[2], perte=math.log(e.sum()) - z2)`,
  retropropagation: `
    J = lambda u, v: (v * max(0, 4 * u + 1) - 2) ** 2
    d = 1e-4; w1 = round(w1, 6)
    return dict(cout=J(w1, w2), pente1=(3 * J(w1, w2) - 4 * J(w1 - d, w2) + J(w1 - 2 * d, w2)) / (2 * d), pente2=(J(w1, w2 + d) - J(w1, w2 - d)) / (2 * d))`,
  'gradient-couches': `return dict(puissance=math.log10(np.full(int(l), q).prod()))`,
  optimiseurs: `
    raideur = np.array([1, 20]); w = np.array([-4.0, 1.0]); v = np.zeros(2); s = np.zeros(2)
    for t in range(1, int(pas) + 1):
        g = raideur * w
        if optimiseur == 0: w = w - eta * g
        elif optimiseur == 1:
            v = 0.9 * v + g; w = w - eta * v
        else:
            v = 0.9 * v + 0.1 * g; s = 0.999 * s + 0.001 * g ** 2
            w = w - eta * v / (1 - 0.9 ** t) / (np.sqrt(s / (1 - 0.999 ** t)) + 1e-8)
    return dict(cout=min(1000, (raideur * w ** 2).sum() / 2))`,
  normalisation: `
    z = centre + etale * np.array(${JSON.stringify(SCORES)}); c = (z - z.mean()) / z.std()
    return dict(mu=z.mean(), variance=z.var(), premier=c[0], dernier=c[7], plats=(abs(z) > 2).sum())`,
  convolution: `
    I = np.array(${JSON.stringify(COLIS)}); v = np.array([[-1, 0, 1]] * 3); K = [v, v.T, np.full((3, 3), 1 / 9)][int(filtre)]
    i, j = int(ligne) - 1, int(colonne) - 1
    return dict(sortie=(I[i:i + 3, j:j + 3] * K).sum())`,
  recurrence: `
    h = g = math.tanh(1)
    for jour in range(11): h, g = math.tanh(wh * h), porte * g
    return dict(simple=h, porte=g)`,
  similarite: `
    t = math.radians(angle); e = longueur * np.array([math.cos(t), math.sin(t)])
    cos = lambda v: e @ np.array(v) / np.linalg.norm(e) / np.linalg.norm(v)
    return dict(camion=cos([3, 4]), ciment=cos([-4, 3]))`,
  attention: `
    t = math.radians(angle); q = longueur * np.array([math.cos(t), math.sin(t)])
    s = np.array([[2, 0.5], [0.5, 2], [0.4, 0.4]]) @ q
    if division == 0: s = s / math.sqrt(2)
    a = np.exp(s) / np.exp(s).sum()
    return dict(s1=s[0], s2=s[1], a1=a[0], a2=a[1], a3=a[2])`,
  position: `
    t = p / 10000 ** (2 * np.arange(4) / 8); s, c = np.sin(t), np.cos(t)
    return dict(s0=s[0], c0=c[0], s1=s[1], c1=c[1], s2=s[2], c3=c[3])`,
  perplexite: `
    p = np.array([p1, p2, p3]); inverse = lambda l: (1 / np.prod(l)) ** (1 / len(l))
    return dict(cout=-np.log(p).mean(), perplexite=inverse(p), reste=inverse(np.sort(p)[1:]))`,
  temperature: `
    e = np.exp(np.array([3, 2, 1, 0.5, -1]) / t); p = e / e.sum()
    n = 5 if tri == 0 else 2 if tri == 1 else int(1 + (np.cumsum(p) < 0.9).sum())
    f = np.where(np.arange(5) < n, p, 0); f = f / f.sum()
    return dict(brute=p[0], premier=f[0], dernier=f[4], gardes=n)`,
  recherche: `
    s = np.sort(np.cos(np.radians(np.array([8, 20, 38, 55, 73, 84]) - angle)))[::-1]
    return dict(meilleur=s[0], dernier=s[int(k) - 1], place=np.argmin(abs(np.array([8, 20, 38, 55, 73, 84]) - angle)))`,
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
