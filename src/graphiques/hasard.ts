import { ecrire, egal, enLatex, tracer, type Forme, type Graphique, type Point } from './types.ts';

const moyenne = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;

export const dispersion: Graphique = {
  curseurs: [
    { id: 'centre', nom: 'Centre', min: 5, max: 15, pas: 1, depart: 10 },
    { id: 'ecart', nom: 'Écart entre deux valeurs', min: 0, max: 3, pas: 0.5, depart: 1 },
  ],
  dessiner: ({ centre = 10, ecart = 1 }) => {
    const x = [-2, -1, 0, 1, 2].map((k) => centre + k * ecart);
    const mu = moyenne(x);
    const variance = moyenne(x.map((v) => (v - mu) ** 2));
    const sigma = Math.sqrt(variance);
    return {
      formules: [
        `\\sym{moyenne}{\\bar{x}} = ${enLatex(mu)}`,
        `\\sym{variance}{\\sigma^2} = ${enLatex(variance)} \\qquad \\sym{ecart-type}{\\sigma} ${egal(sigma)} ${enLatex(sigma)}`,
      ],
      phrase: ecart === 0 ? 'Toutes les valeurs sont égales : aucun écart, donc variance nulle.' : 'Changer le centre déplace tout, sans toucher à l’écart-type.',
      valeurs: { moyenne: mu, variance, ecartType: sigma },
      cadre: { x: [-2, 22], y: [0, 3], gradues: 'x', noms: ['délai en jours', ''] },
      formes: [
        { forme: 'segment', de: [mu, 0], a: [mu, 2.6], trait: 'second', tirets: true, nom: 'moyenne' },
        ...(sigma > 0
          ? ([
              { forme: 'segment', de: [mu, 1.7], a: [mu + sigma, 1.7], trait: 'repere', fleche: true, nom: 'σ' },
              { forme: 'segment', de: [mu, 1.7], a: [mu - sigma, 1.7], trait: 'repere', fleche: true },
            ] satisfies Forme[])
          : []),
        ...x.map((v): Forme => ({ forme: 'point', en: [v, 0.6], trait: 'principal' })),
      ],
    };
  },
};

/** Probabilité d'être sous z écarts-types : intégrale de la cloche, par la méthode de Simpson. */
export function repartition(z: number): number {
  if (Math.abs(z) > 8) return z > 0 ? 1 : 0;
  const cloche = (t: number) => Math.exp((-t * t) / 2) / Math.sqrt(2 * Math.PI);
  const n = 400;
  const h = z / n;
  let s = cloche(0) + cloche(z);
  for (let i = 1; i < n; i++) s += cloche(i * h) * (i % 2 ? 4 : 2);
  return 0.5 + (s * h) / 3;
}

export const loiNormale: Graphique = {
  curseurs: [
    { id: 'mu', nom: 'Moyenne $\\mu$', min: 80, max: 120, pas: 5, depart: 100 },
    { id: 'sigma', nom: 'Écart-type $\\sigma$', min: 5, max: 25, pas: 5, depart: 10 },
    { id: 'x', nom: 'Seuil $x$', min: 40, max: 160, pas: 5, depart: 110 },
  ],
  dessiner: ({ mu = 100, sigma = 10, x = 100 }) => {
    const z = (x - mu) / sigma;
    const p = repartition(z);
    const cloche = (t: number) => Math.exp(-(((t - mu) / sigma) ** 2) / 2) / (sigma * Math.sqrt(2 * Math.PI));
    return {
      formules: [
        `\\sym{cote}{z} = \\frac{${x} - ${mu}}{${sigma}} ${egal(z)} ${enLatex(z)}`,
        `\\sym{proba}{P}(X \\le ${x}) \\approx ${enLatex(100 * p, 1)}\\ \\%`,
      ],
      phrase: `Environ ${ecrire(100 * p, 1)} jours sur 100, la demande reste sous ${x}.`,
      valeurs: { cote: z, probabilite: p, sommet: cloche(mu) },
      cadre: { x: [30, 170], y: [0, 0.085], gradues: 'x', noms: ['demande du jour', ''] },
      formes: [
        ...(x > 30 ? [{ forme: 'aire' as const, points: [[30, 0], ...tracer(cloche, 30, x), [x, 0]] as Point[], trait: 'principal' as const }] : []),
        { forme: 'courbe', points: tracer(cloche, 30, 170, 200), trait: 'principal' },
        { forme: 'segment', de: [x, 0], a: [x, Math.max(cloche(x), 0.012)], trait: 'second', nom: 'seuil' },
      ],
    };
  },
};

export const bayes: Graphique = {
  curseurs: [
    { id: 'abimes', nom: 'Colis abîmés, en %', min: 1, max: 50, pas: 1, depart: 2 },
    { id: 'detection', nom: 'Abîmés détectés, en %', min: 50, max: 100, pas: 5, depart: 90 },
    { id: 'fausses', nom: 'Intacts signalés à tort, en %', min: 0, max: 30, pas: 1, depart: 5 },
  ],
  dessiner: ({ abimes = 2, detection = 90, fausses = 5 }) => {
    const justes = abimes * detection / 10;
    const tort = (100 - abimes) * fausses / 10;
    const apres = justes / (justes + tort);
    const barre = (y: number, part: number, gauche: string, droite: string): Forme[] => [
      { forme: 'rectangle', de: [0, y], a: [100 * part, y + 1], trait: 'second', ...(part > 0.22 && { nom: gauche }) },
      ...(part < 1 ? [{ forme: 'rectangle' as const, de: [100 * part, y] as Point, a: [100, y + 1] as Point, trait: 'neutre' as const, ...(part < 0.78 && { nom: droite }) }] : []),
    ];
    return {
      formules: [
        `\\sym{proba-a}{P(A)} = ${abimes}\\ \\%`,
        `\\sym{proba-a-sachant-b}{P(A \\mid B)} = \\frac{${enLatex(justes, 1)}}{${enLatex(justes, 1)} + ${enLatex(tort, 1)}} ${egal(100 * apres, 1)} ${enLatex(100 * apres, 1)}\\ \\%`,
      ],
      phrase: `Sur 1 000 colis : ${ecrire(justes, 1)} alertes justes et ${ecrire(tort, 1)} fausses alertes. La barre du haut montre tous les colis, celle du bas seulement les colis signalés. La partie colorée est abîmée.`,
      valeurs: { justes, tort, apres },
      cadre: { x: [0, 100], y: [0, 2.6], gradues: 'x', noms: ['part des colis, en %', ''] },
      formes: [...barre(1.45, abimes / 100, 'abîmés', 'intacts'), ...barre(0.2, apres, 'abîmés', 'intacts')],
    };
  },
};

export const NUAGE: Point[] = [[1, 2], [2, 3], [3, 3], [4, 5], [5, 4], [6, 6], [7, 7], [8, 7]];

export const correlation: Graphique = {
  curseurs: [
    { id: 'x', nom: 'Point ajouté, distance', min: 0, max: 10, pas: 1, depart: 9 },
    { id: 'y', nom: 'Point ajouté, délai', min: 0, max: 10, pas: 1, depart: 8 },
  ],
  dessiner: ({ x = 9, y = 8 }) => {
    const tous: Point[] = [...NUAGE, [x, y]];
    const [mx, my] = [moyenne(tous.map((p) => p[0])), moyenne(tous.map((p) => p[1]))];
    const cov = moyenne(tous.map((p) => (p[0] - mx) * (p[1] - my)));
    const sx = Math.sqrt(moyenne(tous.map((p) => (p[0] - mx) ** 2)));
    const sy = Math.sqrt(moyenne(tous.map((p) => (p[1] - my) ** 2)));
    const r = cov / (sx * sy);
    return {
      formules: [`\\sym{correlation}{r} = \\frac{${enLatex(cov)}}{${enLatex(sx)} \\times ${enLatex(sy)}} \\approx ${enLatex(r)}`],
      phrase: r > 0.9 ? 'Les points sont presque alignés, et ils montent.' : r > 0.5 ? 'Le lien reste visible, mais un seul point l’affaiblit.' : 'Un seul point suffit à casser le lien : regarde toujours le nuage.',
      valeurs: { covariance: cov, correlation: r },
      cadre: { x: [0, 10.5], y: [0, 10.5], noms: ['distance', 'délai'] },
      formes: [
        ...NUAGE.map((p): Forme => ({ forme: 'point', en: p, trait: 'principal' })),
        { forme: 'point', en: [x, y], trait: 'second', nom: 'ajouté' },
      ],
    };
  },
};

/** Générateur pseudo-aléatoire : le même numéro de tirage donne toujours les mêmes échantillons. */
function hasard(graine: number) {
  let s = graine * 7919 + 1;
  const uniforme = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(1 - uniforme())) * Math.cos(2 * Math.PI * uniforme());
}

export const intervalles: Graphique = {
  curseurs: [
    { id: 'n', nom: 'Colis par échantillon, $n$', min: 5, max: 100, pas: 5, depart: 25 },
    { id: 'tirage', nom: 'Numéro du tirage', min: 1, max: 30, pas: 1, depart: 1 },
  ],
  dessiner: ({ n = 25, tirage = 1 }) => {
    const [mu, sigma, series] = [50, 10, 20];
    const marge = (1.96 * sigma) / Math.sqrt(n);
    const tirer = hasard(tirage);
    const moyennes = Array.from({ length: series }, () => moyenne(Array.from({ length: n }, () => mu + sigma * tirer())));
    const contient = (m: number) => Math.abs(m - mu) <= marge;
    const bons = moyennes.filter(contient).length;
    return {
      formules: [`1{,}96 \\times \\frac{\\sym{ecart-type}{\\sigma}}{\\sqrt{\\sym{nombre}{n}}} = 1{,}96 \\times \\frac{10}{\\sqrt{${n}}} ${egal(marge)} ${enLatex(marge)}`],
      phrase: `${bons} intervalles sur ${series} contiennent la vraie moyenne, 50.`,
      valeurs: { marge, bons },
      cadre: { x: [35, 65], y: [0, series + 1.5], gradues: 'x', noms: ['poids moyen, en kg', ''] },
      legende: [{ trait: 'principal', nom: 'contient 50' }, { trait: 'second', nom: 'rate 50' }],
      formes: [
        { forme: 'segment', de: [mu, 0], a: [mu, series + 1], trait: 'repere', tirets: true },
        ...moyennes.flatMap((m, i): Forme[] => {
          const trait = contient(m) ? 'principal' : 'second';
          return [
            { forme: 'segment', de: [m - marge, i + 1], a: [m + marge, i + 1], trait },
            { forme: 'point', en: [m, i + 1], trait },
          ];
        }),
      ],
    };
  },
};

export const vraisemblance: Graphique = {
  curseurs: [
    { id: 'k', nom: 'Livraisons à l’heure sur 10, $k$', min: 0, max: 10, pas: 1, depart: 7 },
    { id: 'p', nom: 'Valeur essayée pour $p$', min: 0.05, max: 0.95, pas: 0.05, depart: 0.5 },
  ],
  dessiner: ({ k = 7, p: brut = 0.5 }) => {
    const p = Math.round(brut * 100) / 100;
    const L = (q: number) => q ** k * (1 - q) ** (10 - k);
    const sommet = k / 10;
    return {
      formules: [
        `\\sym{vraisemblance}{L}(${enLatex(p)}) = ${enLatex(p)}^{${k}} \\times ${enLatex(1 - p)}^{${10 - k}} \\approx ${enLatex(L(p), 6)}`,
        `\\sym{log-vraisemblance}{\\ell}(${enLatex(p)}) \\approx ${enLatex(Math.log(L(p)))}`,
      ],
      phrase: Math.abs(p - sommet) < 1e-9 ? `C’est le sommet : ${ecrire(p)} explique le mieux ces 10 livraisons.` : `Essaie de monter : le sommet est ${p < sommet ? 'plus à droite' : 'plus à gauche'}.`,
      valeurs: { vraisemblance: L(p), log: Math.log(L(p)), sommet },
      cadre: { x: [0, 1], y: [0, 1.15 * L(sommet)], gradues: 'x', noms: ['p', 'vraisemblance'] },
      formes: [
        { forme: 'courbe', points: tracer(L, 0, 1, 200), trait: 'principal' },
        { forme: 'segment', de: [p, 0], a: [p, L(p)], trait: 'repere', tirets: true },
        { forme: 'point', en: [p, L(p)], trait: 'second', nom: 'essai' },
      ],
    };
  },
};
