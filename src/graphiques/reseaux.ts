// Graphiques des fiches sur les réseaux de neurones : neurone, activation, softmax, rétropropagation, couches, optimiseurs, normalisation, convolution, récurrence.
import { ecrire, egal, enLatex, entre, tracer, type Forme, type Graphique, type Point, type Trait } from './types.ts';

const moyenne = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
/** Les curseurs avancent par pas décimaux : 0,1 + 0,2 ne doit pas donner 0,30000000000000004. */
const net = (x: number) => Math.round(x * 1000) / 1000;
const sigma = (z: number) => 1 / (1 + Math.exp(-z));
/** Un mot posé sur le dessin, sans forme autour. */
const mot = (nom: string, x: number, y: number): Forme => ({ forme: 'rectangle', de: [x, y], a: [x, y], trait: 'neutre', nom });

/** Dix livraisons : distance en dizaines de km, nombre d'arrêts, puis 1 si elle est arrivée en retard. */
export const QUAI: [number, number, number][] = [[1, 2, 0], [2, 1, 0], [3, 2, 0], [5, 1, 0], [1, 3, 0], [4, 3, 1], [6, 2, 1], [2, 5, 1], [8, 1, 1], [7, 4, 1]];

export const neurone: Graphique = {
  curseurs: [
    { id: 'w1', nom: 'Poids de la distance', min: -1, max: 3, pas: 0.5, depart: 1 },
    { id: 'w2', nom: 'Poids des arrêts', min: -1, max: 3, pas: 0.5, depart: 0 },
    { id: 'b', nom: 'Biais, $b$', min: -15, max: 0, pas: 0.5, depart: -5 },
  ],
  dessiner: ({ w1 = 1, w2 = 0, b = -5 }) => {
    const score = (x: number, y: number) => w1 * x + w2 * y + b;
    const erreurs = QUAI.filter(([x, y, retard]) => Number(score(x, y) > 0) !== retard).length;
    const [z, taille] = [score(4, 3), w1 * w1 + w2 * w2];
    // Le point de la frontière le plus proche du milieu du dessin : la flèche part de là.
    const recul = taille ? score(5, 3) / taille : 0;
    const pied: Point = [5 - recul * w1, 3 - recul * w2];
    const [dx, dy] = taille ? [w1 / Math.sqrt(taille), w2 / Math.sqrt(taille)] : [0, 0];
    return {
      formules: [
        `\\sym{score}{z} = ${enLatex(w1)} \\times 4 + ${entre(w2)} \\times 3 ${b ? `- ${enLatex(-b)}` : '+ 0'} = ${enLatex(z)}`,
        `\\sym{sortie-neurone}{a} = \\sym{sigmoide}{\\sigma}(${enLatex(z)}) ${egal(sigma(z))} ${enLatex(sigma(z))}`,
      ],
      phrase: !taille
        ? `Les deux poids sont nuls : le neurone répond la même chose pour toutes les livraisons. ${erreurs} erreurs sur 10.`
        : erreurs
          ? `${erreurs} erreur${erreurs > 1 ? 's' : ''} sur 10. Le calcul du haut est celui de la livraison « exemple ».`
          : 'Bravo : aucune erreur. La frontière sépare les deux groupes.',
      valeurs: { erreurs, z, a: sigma(z) },
      cadre: { x: [0, 10], y: [0, 6], noms: ['distance, en dizaines de km', 'arrêts'], carre: true },
      legende: [{ trait: 'second', nom: 'en retard', points: true }, { trait: 'principal', nom: 'à l’heure', points: true }, { trait: 'repere', nom: 'frontière' }],
      formes: [
        ...(taille
          ? ([
              { forme: 'segment', de: [pied[0] - 20 * dy, pied[1] + 20 * dx], a: [pied[0] + 20 * dy, pied[1] - 20 * dx], trait: 'repere' },
              { forme: 'segment', de: pied, a: [pied[0] + 1.1 * dx, pied[1] + 1.1 * dy], trait: 'repere', fleche: true },
            ] satisfies Forme[])
          : []),
        ...QUAI.map(([x, y, retard]): Forme => ({ forme: 'point', en: [x, y], trait: retard ? 'second' : 'principal', nom: x === 4 ? 'exemple' : undefined })),
      ],
    };
  },
};

const ACTIVATIONS = [
  { latex: '\\sym{sigmoide}{\\sigma}', prime: '\\sym{pente-sigmoide}{\\sigma\'}', f: sigma, pente: (z: number) => sigma(z) * (1 - sigma(z)) },
  { latex: '\\sym{tanh}{\\tanh}', prime: '\\sym{pente-tanh}{\\tanh\'}', f: Math.tanh, pente: (z: number) => 1 - Math.tanh(z) ** 2 },
  { latex: '\\sym{relu}{\\operatorname{ReLU}}', prime: '\\sym{pente-relu}{\\operatorname{ReLU}\'}', f: (z: number) => Math.max(0, z), pente: (z: number) => Number(z > 0) },
];

export const activation: Graphique = {
  curseurs: [
    { id: 'fonction', nom: 'Activation', min: 0, max: 2, pas: 1, depart: 0, options: ['Sigmoïde', 'tanh', 'ReLU'] },
    { id: 'z', nom: 'Score, $z$', min: -4, max: 4, pas: 0.25, depart: 1 },
  ],
  dessiner: ({ fonction = 0, z = 1 }) => {
    const { latex, prime, f, pente } = ACTIVATIONS[fonction]!;
    const [a, p] = [f(z), pente(z)];
    return {
      formules: [`${latex}(${enLatex(z)}) ${egal(a)} ${enLatex(a)}`, `${prime}(${enLatex(z)}) ${egal(p)} ${enLatex(p)}`],
      phrase: p === 0 ? 'Pente nulle : l’erreur ne passe pas. Pour cet exemple, le neurone n’apprend rien.' : p < 0.1 ? 'C’est presque plat : l’erreur ne passe presque plus.' : p === 1 ? 'Pente de 1 : l’erreur passe entière.' : `L’erreur sera multipliée par ${ecrire(p)} en traversant ce neurone.`,
      valeurs: { a, pente: p },
      cadre: { x: [-4, 4], y: [-1.5, 4.2], noms: ['score', 'sortie'], carre: true },
      legende: [{ trait: 'principal', nom: 'activation' }, { trait: 'second', nom: 'pente au point choisi' }],
      formes: [
        { forme: 'courbe', points: fonction === 2 ? [[-4, 0], [0, 0], [4, 4]] : tracer(f, -4, 4), trait: 'principal' },
        { forme: 'segment', de: [z - 1.2, a - 1.2 * p], a: [z + 1.2, a + 1.2 * p], trait: 'second' },
        { forme: 'point', en: [z, a], trait: 'principal' },
      ],
    };
  },
};

const VEHICULES = ['camionnette', 'porteur', 'semi'];

export const softmax: Graphique = {
  curseurs: VEHICULES.map((_, i) => ({ id: `z${i + 1}`, nom: `Score ${['de la camionnette', 'du porteur', 'de la semi'][i]}`, min: -2, max: 5, pas: 0.5, depart: 2 - i })),
  dessiner: ({ z1 = 2, z2 = 1, z3 = 0 }) => {
    const z = [z1, z2, z3];
    const total = z.reduce((s, v) => s + Math.exp(v), 0);
    const p = z.map((v) => Math.exp(v) / total);
    const perte = -Math.log(p[1]!);
    const e = (v: number) => `\\sym{exponentielle}{e}^{${enLatex(v)}}`;
    return {
      formules: [
        `\\sym{proba-classe}{\\hat{p}_2} = \\frac{${e(z2)}}{${z.map(e).join(' + ')}} \\approx ${enLatex(p[1]!)}`,
        `\\sym{cout}{J} = -\\sym{logarithme}{\\ln} \\sym{proba-classe}{\\hat{p}_2} \\approx ${enLatex(perte)}`,
      ],
      phrase: Math.abs(perte - Math.log(3)) < 1e-9 ? 'Le modèle hésite entre les trois. Le coût vaut 1,10 : c’est le logarithme de 3.' : perte > Math.log(3) ? 'C’est pire que de répondre au hasard, qui donne 1,10.' : perte < 0.1 ? 'Le modèle est sûr de lui, et il a raison : le coût est presque nul.' : 'C’est mieux que le hasard, qui donne 1,10.',
      valeurs: { p1: p[0]!, p2: p[1]!, p3: p[2]!, perte },
      cadre: { x: [0.4, 3.6], y: [-0.14, 1.12], gradues: 'aucun' },
      legende: [{ trait: 'second', nom: 'le bon véhicule', points: true }, { trait: 'principal', nom: 'les autres', points: true }, { trait: 'repere', nom: 'au hasard : une chance sur trois', tirets: true }],
      formes: [
        ...p.flatMap((v, i): Forme[] => [
          { forme: 'rectangle', de: [i + 0.7, 0], a: [i + 1.3, v], trait: i === 1 ? 'second' : 'principal' },
          mot(`${ecrire(100 * v, 0)} %`, i + 1, v + 0.06),
          mot(VEHICULES[i]!, i + 1, -0.08),
        ]),
        { forme: 'segment', de: [0.4, 1 / 3], a: [3.6, 1 / 3], trait: 'repere', tirets: true },
      ],
    };
  },
};

/** Le réseau du calcul à la main : x = 4, b₁ = 1, b₂ = −1, et la vraie réponse y = 1. */
function allerRetour(w1: number, w2: number) {
  const z1 = net(4 * w1 + 1);
  const a1 = Math.max(0, z1);
  const z2 = w2 * a1 - 1;
  const d2 = 2 * (z2 - 1);
  const d1 = d2 * w2 * Number(z1 > 0);
  return { z1, a1, z2, d2, d1, cout: (z2 - 1) ** 2, pente1: 4 * d1, pente2: a1 * d2 };
}

export const retropropagation: Graphique = {
  curseurs: [
    { id: 'w1', nom: 'Poids de la couche 1, $w_1$', min: -1, max: 1, pas: 0.05, depart: 0.25 },
    { id: 'w2', nom: 'Poids de la couche 2, $w_2$', min: -1, max: 2, pas: 0.25, depart: 1.5 },
  ],
  dessiner: ({ w1: brut = 0.25, w2 = 1.5 }) => {
    const w1 = net(brut);
    const { z1, a1, d1, d2, cout, pente1, pente2 } = allerRetour(w1, w2);
    const pente = (n: 1 | 2) => `\\frac{\\sym{derivee-partielle}{\\partial} \\sym{cout}{J}}{\\sym{derivee-partielle}{\\partial} \\sym{poids-${n}}{w_${n}}}`;
    return {
      formules: [
        `\\sym{signal-2}{\\delta_2} ${egal(d2)} ${enLatex(d2)} \\qquad ${pente(2)} ${egal(pente2)} ${enLatex(pente2)}`,
        `\\sym{signal-1}{\\delta_1} ${egal(d1)} ${enLatex(d1)} \\qquad ${pente(1)} ${egal(pente1)} ${enLatex(pente1)}`,
      ],
      phrase:
        z1 <= 0
          ? `Le score du premier neurone vaut ${ecrire(z1)} : ReLU l’éteint. Aucune pente ne passe, et les deux poids restent bloqués pour cet exemple.`
          : Math.abs(d2) < 0.05
            ? 'La prévision est juste, ou presque : le signal d’erreur est nul, il n’y a plus rien à corriger.'
            : Math.abs(pente1) < 1e-9
              ? 'Le second poids vaut 0 : il coupe le chemin du retour. Le premier poids ne reçoit aucun signal.'
              : `Le coût vaut ${ecrire(cout)}. Pour le baisser, il faut ${pente1 > 0 ? 'diminuer' : 'augmenter'} le premier poids.`,
      valeurs: { cout, pente1, pente2, a1 },
      cadre: { x: [-1, 1], y: [0, 12], noms: ['poids de la couche 1', 'coût'] },
      legende: [{ trait: 'principal', nom: 'coût' }, { trait: 'second', nom: 'pente trouvée par le retour' }],
      formes: [
        { forme: 'courbe', points: tracer((w) => allerRetour(w, w2).cout, -1, 1, 160), trait: 'principal' },
        { forme: 'segment', de: [w1 - 0.3, cout - 0.3 * pente1], a: [w1 + 0.3, cout + 0.3 * pente1], trait: 'second' },
        { forme: 'point', en: [w1, cout], trait: 'principal' },
      ],
    };
  },
};

export const gradientCouches: Graphique = {
  curseurs: [
    { id: 'q', nom: 'Facteur d’une couche, $q$', min: 0.25, max: 1.5, pas: 0.05, depart: 0.5 },
    { id: 'l', nom: 'Nombre de couches, $L$', min: 1, max: 30, pas: 1, depart: 10 },
  ],
  dessiner: ({ q: brut = 0.5, l = 10 }) => {
    const q = net(brut);
    const puissance = l * Math.log10(q);
    const reste = q ** l;
    const lisible = reste >= 0.001 && reste < 10000;
    return {
      formules: [`\\sym{facteur-couche}{q}^{\\sym{nombre-couches}{L}} = ${enLatex(q)}^{${l}} \\approx ${lisible ? enLatex(reste, 3) : `10^{${enLatex(puissance, 0)}}`}`],
      phrase: q === 1 ? 'Facteur 1 : le signal arrive intact, même après 30 couches.' : reste < 0.001 ? 'Le signal a disparu : les premières couches n’apprennent presque plus.' : reste > 1000 ? 'Le signal explose : le prochain pas enverra les poids très loin.' : q < 1 ? `Il reste ${ecrire(100 * reste, 1)} % du signal. Ajoute des couches pour voir la suite.` : `Le signal est multiplié par ${ecrire(reste, 1)}. Ajoute des couches pour voir la suite.`,
      valeurs: { puissance },
      cadre: { x: [0, 30], y: [-19, 6], noms: ['couches remontées', 'signal, en puissances de 10'] },
      legende: [{ trait: 'principal', nom: 'taille du signal' }, { trait: 'repere', nom: 'signal intact', tirets: true }],
      formes: [
        { forme: 'segment', de: [0, 0], a: [30, 0], trait: 'repere', tirets: true },
        { forme: 'segment', de: [0, 0], a: [l, puissance], trait: 'principal' },
        { forme: 'point', en: [l, puissance], trait: 'principal' },
      ],
    };
  },
};

/** Le ravin de la fiche : vingt fois plus raide dans un sens que dans l'autre. */
const RAIDEUR = [1, 20] as const;
const ravin = ([a, b]: Point) => (RAIDEUR[0] * a * a + RAIDEUR[1] * b * b) / 2;
function descendre(optimiseur: number, eta: number, pas: number): Point[] {
  const chemin: Point[] = [[-4, 1]];
  const [v, s] = [[0, 0], [0, 0]];
  for (let t = 1; t <= pas; t++) {
    const w = chemin[t - 1]!;
    chemin.push(
      [0, 1].map((k) => {
        const g = RAIDEUR[k]! * w[k]!;
        if (optimiseur === 0) return w[k]! - eta * g;
        if (optimiseur === 1) return w[k]! - eta * (v[k] = 0.9 * v[k]! + g);
        v[k] = 0.9 * v[k]! + 0.1 * g;
        s[k] = 0.999 * s[k]! + 0.001 * g * g;
        return w[k]! - (eta * (v[k]! / (1 - 0.9 ** t))) / (Math.sqrt(s[k]! / (1 - 0.999 ** t)) + 1e-8);
      }) as Point,
    );
  }
  return chemin;
}

export const optimiseurs: Graphique = {
  curseurs: [
    { id: 'optimiseur', nom: 'Optimiseur', min: 0, max: 2, pas: 1, depart: 0, options: ['Descente', 'Momentum', 'Adam'] },
    { id: 'eta', nom: 'Taux d’apprentissage, $\\eta$', min: 0.02, max: 0.2, pas: 0.02, depart: 0.08 },
    { id: 'pas', nom: 'Nombre de pas', min: 0, max: 40, pas: 1, depart: 5 },
  ],
  dessiner: ({ optimiseur = 0, eta: brut = 0.08, pas = 5 }) => {
    const chemin = descendre(optimiseur, net(brut), pas);
    // Un coût qui explose dépasse vite tous les nombres lisibles : on s'arrête à 1 000.
    const cout = Math.min(1000, ravin(chemin[pas]!));
    const sorti = chemin.findIndex(([a, b]) => Math.abs(a) > 5 || Math.abs(b) > 1.6);
    const visible = sorti < 0 ? chemin : chemin.slice(0, sorti + 1);
    const ellipse = (J: number) => tracer((t) => t, 0, 2 * Math.PI, 72).map(([t]): Point => [Math.sqrt(2 * J) * Math.cos(t), Math.sqrt(J / 10) * Math.sin(t)]);
    const [devient, w, taux, g] = ['\\; \\sym{devient}{\\leftarrow} \\;', '\\sym{coefficient}{w}', `${enLatex(net(brut))}`, '\\sym{pente-lot}{g}'];
    return {
      formules: [
        optimiseur === 0
          ? `${w} ${devient} ${w} - ${taux} \\times ${g}`
          : optimiseur === 1
            ? `\\sym{vitesse}{v} ${devient} 0{,}9 \\, \\sym{vitesse}{v} + ${g} \\qquad ${w} ${devient} ${w} - ${taux} \\times \\sym{vitesse}{v}`
            : `${w} ${devient} ${w} - ${taux} \\times \\frac{\\sym{vitesse-corrigee}{\\hat{v}}}{\\sqrt{\\sym{carres-corriges}{\\hat{s}}} + \\sym{epsilon}{\\varepsilon}}`,
        cout >= 1000 ? '\\sym{cout}{J} > 1000' : `\\sym{cout}{J} ${egal(cout, 3)} ${enLatex(cout, 3)}`,
      ],
      phrase: pas === 0 ? 'Le départ, sur le flanc du ravin. Le coût vaut 18.' : cout > 18 ? 'Raté : chaque pas éloigne du but. Le taux est trop grand pour cet optimiseur.' : cout < 0.05 ? `Arrivé tout près du but en ${pas} pas.` : `Après ${pas} pas, le coût est passé de 18 à ${ecrire(cout)}.`,
      valeurs: { cout },
      cadre: { x: [-5, 5], y: [-1.6, 1.6], noms: ['premier réglage', 'second réglage'] },
      legende: [{ trait: 'principal', nom: 'chemin suivi' }, { trait: 'neutre', nom: 'même hauteur' }],
      formes: [
        ...[0.5, 3, 8, 18].map((J): Forme => ({ forme: 'courbe', points: ellipse(J), trait: 'neutre' })),
        { forme: 'courbe', points: visible, trait: 'principal' },
        { forme: 'point', en: [0, 0], trait: 'repere' },
        ...(sorti < 0 ? ([{ forme: 'point', en: chemin[pas]!, trait: 'principal' }] satisfies Forme[]) : []),
      ],
    };
  },
};

/** Huit scores de moyenne 0, avant que les curseurs ne les déplacent et ne les étalent. */
export const SCORES = [-1.6, -1.1, -0.5, -0.2, 0.3, 0.6, 1, 1.5];

export const normalisation: Graphique = {
  curseurs: [
    { id: 'centre', nom: 'Déplacer les scores', min: -6, max: 6, pas: 0.5, depart: 4 },
    { id: 'etale', nom: 'Étaler les scores', min: 0.5, max: 2.5, pas: 0.25, depart: 1.5 },
  ],
  dessiner: ({ centre = 4, etale = 1.5 }) => {
    const z = SCORES.map((s) => centre + etale * s);
    const mu = moyenne(z);
    const variance = moyenne(z.map((v) => (v - mu) ** 2));
    const zn = z.map((v) => (v - mu) / Math.sqrt(variance));
    const plats = z.filter((v) => Math.abs(v) > 2).length;
    const dernier = z[7]!;
    return {
      formules: [
        `\\sym{moyenne-lot}{\\mu} = ${enLatex(mu)} \\qquad \\sym{variance}{\\sigma^2} ${egal(variance)} ${enLatex(variance)}`,
        `\\sym{score-normalise}{\\hat{z}} = \\frac{${enLatex(dernier)} - ${entre(mu)}}{\\sqrt{${enLatex(variance)}}} \\approx ${enLatex(zn[7]!)}`,
      ],
      phrase: `${plats ? `Avant, ${plats} score${plats > 1 ? 's' : ''} sur 8 tombe${plats > 1 ? 'nt' : ''} dans la zone presque plate de tanh.` : 'Avant, aucun score ne tombe dans la zone presque plate de tanh.'} Après, rien ne bouge : moyenne 0, écart-type 1, quels que soient tes réglages.`,
      valeurs: { mu, variance, dernier: zn[7]!, premier: zn[0]!, plats },
      cadre: { x: [-10, 10], y: [0, 3], gradues: 'x', noms: ['score', ''] },
      legende: [{ trait: 'second', nom: 'avant', points: true }, { trait: 'principal', nom: 'après', points: true }, { trait: 'neutre', nom: 'zone presque plate de tanh' }],
      formes: [
        ...([[-10, -2], [2, 10]] satisfies Point[]).map(([a, b]): Forme => ({ forme: 'aire', points: [[a, 0], [b, 0], [b, 3], [a, 3]], trait: 'neutre' })),
        ...z.map((v): Forme => ({ forme: 'point', en: [v, 2.1], trait: 'second' })),
        ...zn.map((v): Forme => ({ forme: 'point', en: [v, 0.9], trait: 'principal' })),
      ],
    };
  },
};

/** Un colis clair, posé sur un tapis sombre. */
export const COLIS = [
  [0, 0, 0, 0, 0],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
  [0, 0, 9, 9, 9],
];
const FILTRES = [
  { noyau: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], diviseur: 1 },
  { noyau: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], diviseur: 1 },
  { noyau: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], diviseur: 9 },
];
const tableau = (m: number[][]) => `\\begin{pmatrix} ${m.map((l) => l.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
/** Une case du dessin, un peu plus petite que sa place. */
const carreau = (x: number, y: number, trait: Trait): Forme => ({ forme: 'aire', points: [[x + 0.04, y + 0.04], [x + 0.96, y + 0.04], [x + 0.96, y + 0.96], [x + 0.04, y + 0.96]], trait });
const contour = (x: number, y: number, c: number): Forme => ({ forme: 'courbe', points: [[x, y], [x + c, y], [x + c, y + c], [x, y + c], [x, y]], trait: 'second' });

export const convolution: Graphique = {
  curseurs: [
    { id: 'filtre', nom: 'Filtre', min: 0, max: 2, pas: 1, depart: 0, options: ['Droite − gauche', 'Bas − haut', 'Moyenne'] },
    { id: 'ligne', nom: 'Ligne', min: 1, max: 3, pas: 1, depart: 1 },
    { id: 'colonne', nom: 'Colonne', min: 1, max: 3, pas: 1, depart: 1 },
  ],
  dessiner: ({ filtre = 0, ligne = 1, colonne = 1 }) => {
    const { noyau, diviseur } = FILTRES[filtre]!;
    const zone = (i: number, j: number) => [0, 1, 2].map((u) => [0, 1, 2].map((v) => COLIS[i - 1 + u]![j - 1 + v]!));
    const reponse = (i: number, j: number) => zone(i, j).flat().reduce((s, x, k) => s + x * noyau.flat()[k]!, 0) / diviseur;
    const sortie = reponse(ligne, colonne);
    const places = [1, 2, 3].flatMap((i) => [1, 2, 3].map((j) => [i, j] as const));
    return {
      formules: [
        `\\text{zone : } ${tableau(zone(ligne, colonne))} \\quad \\text{filtre : } ${diviseur > 1 ? `\\frac{1}{${diviseur}} ` : ''}${tableau(noyau)}`,
        `\\sym{case-sortie}{s_{${ligne}${colonne}}} = ${enLatex(sortie)}`,
      ],
      phrase: filtre === 2 ? 'Ce filtre fait la moyenne de 9 cases : l’image devient floue.' : sortie === 0 ? 'Réponse nulle : dans cette zone, rien ne change dans le sens que ce filtre surveille.' : sortie === 27 ? 'Réponse la plus forte possible ici : le bord est sous le filtre.' : 'Le bord ne traverse qu’une partie de la zone : la réponse est plus faible.',
      valeurs: { sortie },
      cadre: { x: [0, 9.4], y: [0, 5.7], gradues: 'aucun', carre: true },
      formes: [
        ...COLIS.flatMap((l, i) => l.flatMap((v, j) => [carreau(j, 4 - i, v ? 'principal' : 'neutre'), mot(String(v), j + 0.5, 4.5 - i)])),
        contour(colonne - 1, 5 - ligne - 2, 3),
        ...places.map(([i, j]) => carreau(5.3 + j, 4 - i, 'neutre')),
        ...places.filter(([i, j]) => i < ligne || (i === ligne && j <= colonne)).map(([i, j]) => mot(ecrire(reponse(i, j)), 5.8 + j, 4.5 - i)),
        contour(5.3 + colonne, 4 - ligne, 1),
        mot('image', 2.5, 5.4),
        mot('sortie', 7.8, 4.4),
      ],
    };
  },
};

export const recurrence: Graphique = {
  curseurs: [
    { id: 'wh', nom: 'Poids de l’état, $w_h$', min: 0, max: 1.5, pas: 0.1, depart: 0.5 },
    { id: 'porte', nom: 'Porte', min: 0, max: 1, pas: 0.05, depart: 0.9 },
  ],
  dessiner: ({ wh: brut = 0.5, porte: brutPorte = 0.9 }) => {
    const [wh, porte] = [net(brut), net(brutPorte)];
    const suivre = (pas: (h: number) => number) => {
      const etats = [Math.tanh(1)];
      while (etats.length < 12) etats.push(pas(etats.at(-1)!));
      return etats;
    };
    const simple = suivre((h) => Math.tanh(wh * h));
    const gardee = suivre((h) => porte * h);
    const points = (l: number[]) => l.map((h, i): Point => [i + 1, h]);
    const [fin, finPorte] = [simple[11]!, gardee[11]!];
    const part = (h: number) => `${ecrire((100 * h) / Math.tanh(1), 0)} %`;
    return {
      formules: [
        `\\sym{etat}{h_t} = \\sym{tanh}{\\tanh}(${enLatex(wh)} \\times \\sym{etat-avant}{h_{t-1}})`,
        `\\sym{etat}{h_t} = ${enLatex(porte)} \\times \\sym{etat-avant}{h_{t-1}}`,
      ],
      phrase: wh > 1 ? 'Avec un poids plus grand que 1, l’état ne s’efface plus : il reste bloqué à la même valeur, même si plus rien n’arrive.' : `Au jour 12, la récurrence simple garde ${part(fin)} du signal, et la porte ${part(finPorte)}.`,
      valeurs: { simple: fin, porte: finPorte },
      cadre: { x: [1, 12], y: [0, 1], noms: ['jour', 'état'] },
      legende: [{ trait: 'principal', nom: 'récurrence simple' }, { trait: 'second', nom: 'avec une porte' }],
      formes: [
        { forme: 'courbe', points: points(gardee), trait: 'second' },
        { forme: 'courbe', points: points(simple), trait: 'principal' },
        ...points(gardee).map((en): Forme => ({ forme: 'point', en, trait: 'second' })),
        ...points(simple).map((en): Forme => ({ forme: 'point', en, trait: 'principal' })),
      ],
    };
  },
};
