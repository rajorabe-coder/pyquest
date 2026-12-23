// Graphiques des fiches sur les modèles supervisés : droite, descente, sigmoïde, seuil, surapprentissage, pénalité, coupure.
import { ecrire, egal, enLatex, entre, tracer, type Forme, type Graphique, type Point } from './types.ts';

const moyenne = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
/** Les curseurs avancent par pas décimaux : 0,1 + 0,2 ne doit pas donner 0,30000000000000004. */
const net = (x: number) => Math.round(x * 1000) / 1000;

export const TOURNEES: Point[] = [[1, 3], [2, 3], [3, 6], [4, 5], [5, 8]];

export const moindresCarres: Graphique = {
  curseurs: [
    { id: 'w', nom: 'Pente, $w$', min: 0, max: 2.5, pas: 0.1, depart: 0.4 },
    { id: 'b', nom: 'Hauteur au départ, $b$', min: 0, max: 5, pas: 0.2, depart: 2 },
  ],
  dessiner: ({ w: brutW = 0.4, b: brutB = 2 }) => {
    const [w, b] = [net(brutW), net(brutB)];
    const cout = (p: number, h: number) => moyenne(TOURNEES.map(([x, y]) => (y - p * x - h) ** 2));
    const [mx, my] = [moyenne(TOURNEES.map((t) => t[0])), moyenne(TOURNEES.map((t) => t[1]))];
    const pente = moyenne(TOURNEES.map(([x, y]) => (x - mx) * (y - my))) / moyenne(TOURNEES.map(([x]) => (x - mx) ** 2));
    const minimum = cout(pente, my - pente * mx);
    const J = cout(w, b);
    return {
      formules: [
        `\\sym{prevision}{\\hat{y}_i} = ${enLatex(w)} \\times \\sym{valeur-indicee}{x_i} + ${enLatex(b)}`,
        `\\sym{cout}{J} ${egal(J)} ${enLatex(J)}`,
      ],
      phrase: J - minimum < 1e-9 ? `Bravo : ${ecrire(minimum)} est le plus petit coût possible. Aucune autre droite ne fait mieux.` : `Le plus petit coût possible est ${ecrire(minimum)}. Continue à chercher.`,
      valeurs: { cout: J, minimum },
      cadre: { x: [0, 6], y: [0, 10], noms: ['arrêts', 'durée, en heures'] },
      legende: [{ trait: 'principal', nom: 'tournées', points: true }, { trait: 'second', nom: 'ta droite' }, { trait: 'repere', nom: 'résidus', tirets: true }],
      formes: [
        ...TOURNEES.map(([x, y]): Forme => ({ forme: 'segment', de: [x, y], a: [x, w * x + b], trait: 'repere', tirets: true })),
        { forme: 'segment', de: [0, b], a: [6, 6 * w + b], trait: 'second' },
        ...TOURNEES.map((en): Forme => ({ forme: 'point', en, trait: 'principal' })),
      ],
    };
  },
};

export const metriques: Graphique = {
  curseurs: [
    { id: 'petite', nom: 'Erreur des quatre jours ordinaires', min: 1, max: 5, pas: 1, depart: 2 },
    { id: 'grosse', nom: 'Erreur du cinquième jour', min: 1, max: 20, pas: 1, depart: 10 },
  ],
  dessiner: ({ petite = 2, grosse = 10 }) => {
    const erreurs = [petite, petite, petite, petite, grosse];
    const mae = moyenne(erreurs);
    const rmse = Math.sqrt(moyenne(erreurs.map((e) => e * e)));
    return {
      formules: [
        `\\sym{mae}{\\operatorname{MAE}} = \\frac{4 \\times ${petite} + ${grosse}}{5} = ${enLatex(mae)}`,
        `\\sym{rmse}{\\operatorname{RMSE}} = \\sqrt{\\frac{4 \\times ${petite}^2 + ${grosse}^2}{5}} ${egal(rmse)} ${enLatex(rmse)}`,
      ],
      phrase: petite === grosse ? 'Toutes les erreurs sont égales : les deux mesures donnent le même nombre.' : `La RMSE vaut ${ecrire(rmse / mae)} fois la MAE : ${rmse / mae > 1.3 ? 'une grosse erreur se cache dans les données.' : 'les erreurs se ressemblent.'}`,
      valeurs: { mae, rmse },
      cadre: { x: [0.4, 5.6], y: [0, 21], noms: ['jour', 'erreur, en sacs'] },
      legende: [{ trait: 'principal', nom: 'MAE' }, { trait: 'second', nom: 'RMSE' }],
      formes: [
        ...erreurs.map((e, i): Forme => ({ forme: 'rectangle', de: [i + 0.7, 0], a: [i + 1.3, e], trait: 'neutre' })),
        { forme: 'segment', de: [0.4, mae], a: [5.6, mae], trait: 'principal' },
        { forme: 'segment', de: [0.4, rmse], a: [5.6, rmse], trait: 'second' },
      ],
    };
  },
};

export const descente: Graphique = {
  curseurs: [
    { id: 'eta', nom: 'Taux d’apprentissage, $\\eta$', min: 0.05, max: 0.5, pas: 0.05, depart: 0.1 },
    { id: 'pas', nom: 'Nombre de pas', min: 0, max: 12, pas: 1, depart: 2 },
  ],
  dessiner: ({ eta: brut = 0.1, pas = 2 }) => {
    const eta = net(brut);
    const J = (w: number) => 2.5 * (w - 2) ** 2;
    const chemin = [0];
    for (let i = 0; i < pas; i++) chemin.push(chemin[i]! - eta * 5 * (chemin[i]! - 2));
    const w = chemin[pas]!;
    const avant = chemin[pas - 1] ?? 0;
    const pente = 5 * (avant - 2);
    const perdu = w < -3 || w > 7;
    const phrase = perdu
      ? 'La descente s’est enfuie : le point est sorti du dessin. Le pas est trop grand.'
      : Math.abs(w - 2) < 0.005
        ? `Arrivé au fond : w vaut ${ecrire(w)}.`
        : Math.abs(eta - 0.4) < 1e-9
          ? 'Avec 0,4, la descente saute d’un bord à l’autre sans jamais descendre.'
          : eta > 0.4
            ? 'Chaque pas envoie le point plus loin que le précédent.'
            : `Il reste ${ecrire(Math.abs(w - 2))} à parcourir jusqu’au fond, en w = 2.`;
    return {
      formules: [
        pas === 0 ? '\\sym{coefficient}{w} = 0' : `\\sym{coefficient}{w} \\sym{devient}{\\leftarrow} ${enLatex(avant)} - ${enLatex(eta)} \\times ${entre(pente)} ${egal(w)} ${enLatex(w)}`,
        `\\sym{cout}{J} ${egal(J(w))} ${enLatex(J(w))}`,
      ],
      phrase,
      valeurs: { w, cout: J(w) },
      cadre: { x: [-3, 7], y: [0, 62], noms: ['w', 'coût J'] },
      formes: [
        { forme: 'courbe', points: tracer(J, -3, 7), trait: 'principal' },
        ...chemin.slice(1).map((v, i): Forme => ({ forme: 'segment', de: [chemin[i]!, J(chemin[i]!)], a: [v, J(v)], trait: 'repere', tirets: true })),
        ...(perdu ? [] : [{ forme: 'point' as const, en: [w, J(w)] as Point, trait: 'second' as const }]),
      ],
    };
  },
};

export const LIVRAISONS: Point[] = [[1, 0], [2, 0], [3, 0], [4, 1], [5, 0], [6, 1], [7, 1], [8, 1]];
const sigma = (z: number) => 1 / (1 + Math.exp(-z));
const logLoss = (w: number, b: number) => moyenne(LIVRAISONS.map(([x, y]) => -Math.log(y ? sigma(w * x + b) : 1 - sigma(w * x + b))));
/** La plus petite log-loss que les curseurs permettent d'atteindre. */
const PLUS_BASSE = Math.min(...Array.from({ length: 12 }, (_, i) => Array.from({ length: 29 }, (_, j) => logLoss((i + 1) / 4, -j / 2))).flat());

export const sigmoide: Graphique = {
  curseurs: [
    { id: 'w', nom: 'Pente, $w$', min: 0.25, max: 3, pas: 0.25, depart: 0.5 },
    { id: 'b', nom: 'Hauteur au départ, $b$', min: -14, max: 0, pas: 0.5, depart: -1 },
  ],
  dessiner: ({ w = 0.5, b = -1 }) => {
    const perte = logLoss(w, b);
    const bascule = -b / w;
    return {
      formules: [
        `\\sym{score}{z} = ${enLatex(w)} \\times \\sym{variable}{x} ${b < 0 ? '-' : '+'} ${enLatex(Math.abs(b))}`,
        `\\sym{cout}{J} \\approx ${enLatex(perte, 3)}`,
      ],
      phrase: `${bascule <= 9 ? `Le modèle hésite, à une chance sur deux, pour ${ecrire(10 * bascule, 0)} km. ` : ''}${perte - PLUS_BASSE < 1e-9 ? 'Bravo : ces curseurs ne peuvent pas descendre plus bas.' : perte > Math.log(2) ? 'C’est pire que de répondre toujours 0,5, qui donne 0,69.' : `On peut encore descendre, jusqu’à ${ecrire(PLUS_BASSE, 3)}.`}`,
      valeurs: { perte, bascule },
      cadre: { x: [0, 9], y: [-0.05, 1.05], noms: ['distance, en dizaines de km', 'probabilité de retard'] },
      legende: [{ trait: 'principal', nom: 'le modèle' }, { trait: 'second', nom: 'livraisons réelles', points: true }],
      formes: [
        ...(bascule <= 9 ? [{ forme: 'segment' as const, de: [bascule, 0] as Point, a: [bascule, 0.5] as Point, trait: 'repere' as const, tirets: true }] : []),
        { forme: 'courbe', points: tracer((x) => sigma(w * x + b), 0, 9, 120), trait: 'principal' },
        ...LIVRAISONS.map((en): Forme => ({ forme: 'point', en, trait: 'second' })),
      ],
    };
  },
};

/** Risques annoncés, en pour cent, pour les livraisons vraiment en retard puis pour les autres. */
export const RISQUES = { retard: [32, 58, 71, 84, 93], heure: [4, 9, 16, 23, 28, 41, 47, 66] };

export const seuil: Graphique = {
  curseurs: [{ id: 's', nom: 'Seuil d’alerte', min: 0.05, max: 0.9, pas: 0.05, depart: 0.5 }],
  dessiner: ({ s: brut = 0.5 }) => {
    const s = net(brut);
    const alertes = (l: number[]) => l.filter((r) => r / 100 >= s).length;
    const [VP, FP] = [alertes(RISQUES.retard), alertes(RISQUES.heure)];
    const [FN, VN] = [RISQUES.retard.length - VP, RISQUES.heure.length - FP];
    const [precision, rappel, fausses] = [VP / (VP + FP), VP / (VP + FN), FP / (FP + VN)];
    return {
      formules: [
        `\\sym{precision}{\\text{précision}} = \\frac{${VP}}{${VP} + ${FP}} ${egal(precision)} ${enLatex(precision)}`,
        `\\sym{rappel}{\\text{rappel}} = \\frac{${VP}}{${VP} + ${FN}} ${egal(rappel)} ${enLatex(rappel)}`,
        `\\sym{taux-fausses-alertes}{\\text{fausses alertes}} = \\frac{${FP}}{${FP} + ${VN}} ${egal(fausses, 3)} ${enLatex(fausses, 3)}`,
      ],
      phrase: FN === 0 ? `Tous les retards sont attrapés, au prix de ${FP} fausse${FP > 1 ? 's' : ''} alerte${FP > 1 ? 's' : ''}.` : `${VP + FP} alerte${VP + FP > 1 ? 's' : ''} : ${VP} juste${VP > 1 ? 's' : ''}, ${FP} fausse${FP > 1 ? 's' : ''}. ${FN} retard${FN > 1 ? 's' : ''} raté${FN > 1 ? 's' : ''}.`,
      valeurs: { precision, rappel, fausses },
      cadre: { x: [0, 1], y: [0, 3], gradues: 'x', noms: ['risque annoncé', ''] },
      legende: [{ trait: 'second', nom: 'vraiment en retard', points: true }, { trait: 'principal', nom: 'à l’heure', points: true }],
      formes: [
        { forme: 'rectangle', de: [s, 0.15], a: [1, 2.6], trait: 'neutre' },
        { forme: 'segment', de: [s, 0.15], a: [s, 2.6], trait: 'repere', nom: 'seuil' },
        ...RISQUES.retard.map((r): Forme => ({ forme: 'point', en: [r / 100, 1.9], trait: 'second' })),
        ...RISQUES.heure.map((r): Forme => ({ forme: 'point', en: [r / 100, 0.85], trait: 'principal' })),
      ],
    };
  },
};

/** Cinq échantillons bruités de la même parabole, tirés une fois pour toutes. */
export const ABSCISSES = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1];
export const ECHANTILLONS = [
  [0.87, 0.61, 0.69, 0.29, -0.29, 0, -0.08, 0.19, 0.04, 0.69, 1.05],
  [1.08, 0.62, 0.66, -0.21, 0.04, -0.18, 0.2, -0.26, 0.29, 0.68, 0.7],
  [1.2, 0.68, 0.56, 0.35, -0.16, -0.16, 0, 0.31, 0.53, 0.5, 0.88],
  [0.84, 0.52, 0.31, 0.13, 0.45, -0.1, -0.02, 0.25, 0.17, 0.57, 1],
  [1.15, 0.38, 0.63, 0.09, 0.07, 0.17, 0.17, 0.37, 0.39, 0.64, 1.06],
];

/** Polynôme de degré d ajusté par les moindres carrés. Les polynômes de Tchebychev évitent les erreurs d'arrondi. */
function ajuster(x: number[], y: number[], d: number): (t: number) => number {
  const base = (t: number) => {
    const T = [1, t];
    while (T.length <= d) T.push(2 * t * T.at(-1)! - T.at(-2)!);
    return T.slice(0, d + 1);
  };
  const B = x.map(base);
  // Équations normales, une ligne par coefficient, le second membre dans la dernière colonne.
  const M = Array.from({ length: d + 1 }, (_, i) => [
    ...Array.from({ length: d + 1 }, (_, j) => B.reduce((s, l) => s + l[i]! * l[j]!, 0)),
    B.reduce((s, l, k) => s + l[i]! * y[k]!, 0),
  ]);
  for (let c = 0; c <= d; c++) {
    const pivot = M.slice(c).reduce((m, l, i) => (Math.abs(l[c]!) > Math.abs(M[m]![c]!) ? c + i : m), c);
    [M[c], M[pivot]] = [M[pivot]!, M[c]!];
    for (let l = 0; l <= d; l++) {
      if (l === c) continue;
      const k = M[l]![c]! / M[c]![c]!;
      for (let j = c; j <= d + 1; j++) M[l]![j]! -= k * M[c]![j]!;
    }
  }
  const coefficients = M.map((l, i) => l[d + 1]! / l[i]!);
  return (t) => base(t).reduce((s, v, i) => s + v * coefficients[i]!, 0);
}

export const surapprentissage: Graphique = {
  curseurs: [
    { id: 'degre', nom: 'Degré du polynôme', min: 1, max: 8, pas: 1, depart: 1 },
    { id: 'echantillon', nom: 'Numéro d’échantillon', min: 1, max: 5, pas: 1, depart: 1 },
  ],
  dessiner: ({ degre = 1, echantillon = 1 }) => {
    const y = ECHANTILLONS[echantillon - 1]!;
    const f = ajuster(ABSCISSES, y, degre);
    const points = Math.sqrt(moyenne(ABSCISSES.map((x, i) => (y[i]! - f(x)) ** 2)));
    const verite = Math.sqrt(moyenne(tracer(f, -1, 1, 100).map(([x, v]) => (v - x * x) ** 2)));
    return {
      formules: [`\\text{écart aux points} \\approx ${enLatex(points)}`, `\\text{écart à la vraie courbe} \\approx ${enLatex(verite)}`],
      phrase: degre === 1 ? 'La droite est trop simple : elle rate la courbe à chaque échantillon. C’est le biais.' : degre <= 3 ? 'La courbe apprise reste proche de la vraie, quel que soit l’échantillon.' : degre <= 5 ? 'La courbe commence à suivre le hasard des points.' : 'La courbe poursuit chaque point. Change d’échantillon : sa forme change aussi. C’est la variance.',
      valeurs: { points, verite, reponse: f(0.9) },
      cadre: { x: [-1.05, 1.05], y: [-0.6, 1.5] },
      legende: [{ trait: 'principal', nom: 'modèle appris' }, { trait: 'repere', nom: 'vraie courbe', tirets: true }, { trait: 'second', nom: 'points observés', points: true }],
      formes: [
        { forme: 'courbe', points: tracer((x) => x * x, -1, 1), trait: 'repere', tirets: true },
        { forme: 'courbe', points: tracer(f, -1, 1, 120), trait: 'principal' },
        ...ABSCISSES.map((x, i): Forme => ({ forme: 'point', en: [x, y[i]!], trait: 'second' })),
      ],
    };
  },
};

export const regularisation: Graphique = {
  curseurs: [
    { id: 'alpha', nom: 'Force de la pénalité, $\\alpha$', min: 0, max: 15, pas: 0.5, depart: 0 },
    { id: 'lien', nom: 'Lien entre la colonne et la réponse, $\\sum x_i y_i$', min: 2, max: 10, pas: 1, depart: 10 },
  ],
  dessiner: ({ alpha = 0, lien = 10 }) => {
    const ridge = (a: number) => lien / (5 + a);
    const lasso = (a: number) => Math.max(0, lien - 2 * a) / 5;
    const [r, l] = [ridge(alpha), lasso(alpha)];
    return {
      formules: [
        `\\text{Ridge : } \\sym{coefficient}{w} = \\frac{${lien}}{5 + ${enLatex(alpha)}} ${egal(r)} ${enLatex(r)}`,
        l > 0 ? `\\text{Lasso : } \\sym{coefficient}{w} = \\frac{${lien} - 2 \\times ${enLatex(alpha)}}{5} ${egal(l)} ${enLatex(l)}` : '\\text{Lasso : } \\sym{coefficient}{w} = 0',
      ],
      phrase: alpha === 0 ? 'Sans pénalité, les deux modèles donnent le même coefficient.' : l > 0 ? `Lasso éliminera cette colonne à partir de alpha = ${ecrire(lien / 2, 1)}.` : 'Lasso n’utilise plus cette colonne. Ridge lui garde un petit coefficient.',
      valeurs: { ridge: r, lasso: l },
      cadre: { x: [0, 15], y: [0, 2.2], noms: ['alpha', 'coefficient w'] },
      legende: [{ trait: 'principal', nom: 'Ridge' }, { trait: 'second', nom: 'Lasso' }],
      formes: [
        { forme: 'segment', de: [alpha, 0], a: [alpha, Math.max(r, l)], trait: 'repere', tirets: true },
        { forme: 'courbe', points: tracer(ridge, 0, 15), trait: 'principal' },
        { forme: 'courbe', points: [[0, lasso(0)], [lien / 2, 0], [15, 0]], trait: 'second' },
        { forme: 'point', en: [alpha, r], trait: 'principal' },
        { forme: 'point', en: [alpha, l], trait: 'second' },
      ],
    };
  },
};

/** Dix livraisons : distance en km, puis 1 si elle est arrivée en retard. */
export const RETARDS: Point[] = [[10, 0], [20, 0], [30, 0], [40, 0], [55, 0], [65, 1], [70, 1], [80, 0], [90, 1], [95, 1]];

function couper(seuil: number) {
  const gini = (tas: Point[]) => {
    const p = moyenne(tas.map((t) => t[1]));
    return 1 - p * p - (1 - p) ** 2;
  };
  const gauche = RETARDS.filter(([x]) => x <= seuil);
  const droite = RETARDS.filter(([x]) => x > seuil);
  const [G, g, d] = [gini(RETARDS), gini(gauche), gini(droite)];
  return { gauche, droite, G, g, d, gain: G - (gauche.length * g + droite.length * d) / RETARDS.length };
}
const MEILLEUR_GAIN = Math.max(...Array.from({ length: 17 }, (_, i) => couper(10 + 5 * i).gain));

export const coupure: Graphique = {
  curseurs: [{ id: 'seuil', nom: 'Question : plus de … km ?', min: 10, max: 90, pas: 5, depart: 30 }],
  dessiner: ({ seuil: s = 30 }) => {
    const { gauche, droite, G, g, d, gain } = couper(s);
    return {
      formules: [
        `\\sym{impurete-gauche}{I_g} ${egal(g)} ${enLatex(g)} \\qquad \\sym{impurete-droite}{I_d} ${egal(d)} ${enLatex(d)}`,
        `\\sym{gain}{\\text{gain}} = ${enLatex(G)} - \\left( \\frac{${gauche.length}}{10} \\times ${enLatex(g)} + \\frac{${droite.length}}{10} \\times ${enLatex(d)} \\right) ${egal(gain)} ${enLatex(gain)}`,
      ],
      phrase: MEILLEUR_GAIN - gain < 1e-9 ? 'C’est la meilleure question possible : à gauche, il n’y a plus aucun retard.' : gain < 0.07 ? 'Cette question ne sert presque à rien : les tas restent mélangés.' : `Gain de ${ecrire(gain)}. La meilleure question gagne ${ecrire(MEILLEUR_GAIN)}.`,
      valeurs: { gauche: g, droite: d, gain },
      cadre: { x: [0, 100], y: [0, 3], gradues: 'x', noms: ['distance, en km', ''] },
      legende: [{ trait: 'second', nom: 'en retard', points: true }, { trait: 'principal', nom: 'à l’heure', points: true }],
      formes: [
        { forme: 'rectangle', de: [s, 0.15], a: [100, 2.6], trait: 'neutre' },
        { forme: 'segment', de: [s, 0.15], a: [s, 2.6], trait: 'repere', nom: `${s} km` },
        ...RETARDS.map(([x, y]): Forme => ({ forme: 'point', en: [x, y ? 1.9 : 0.85], trait: y ? 'second' : 'principal' })),
      ],
    };
  },
};
