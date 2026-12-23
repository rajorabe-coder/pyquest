import { ecrire, egal, enLatex, entre, tracer, type Graphique, type Point } from './types.ts';

/** e^x et ln sont le reflet l'une de l'autre dans la diagonale. */
export const exponentielle: Graphique = {
  curseurs: [{ id: 'x', nom: 'Valeur de $x$', min: -2, max: 2, pas: 0.25, depart: 1 }],
  dessiner: ({ x = 0 }) => {
    const y = Math.exp(x);
    return {
      formules: [`e^{${enLatex(x)}} ${egal(y)} ${enLatex(y)}`, `\\sym{logarithme}{\\ln}(${enLatex(y)}) ${egal(y)} ${enLatex(x)}`],
      phrase: 'Le logarithme ramène toujours au nombre de départ.',
      valeurs: { exponentielle: y, retour: Math.log(y) },
      cadre: { x: [-3, 8], y: [-3, 8], carre: true },
      formes: [
        { forme: 'segment', de: [-3, -3], a: [8, 8], trait: 'neutre', tirets: true },
        { forme: 'courbe', points: tracer(Math.exp, -3, Math.log(8)), trait: 'principal' },
        { forme: 'courbe', points: tracer((t) => Math.log(t), 0.04, 8, 200), trait: 'second' },
        { forme: 'segment', de: [x, y], a: [y, x], trait: 'repere', tirets: true },
        { forme: 'point', en: [x, y], trait: 'principal', nom: 'exp' },
        { forme: 'point', en: [y, x], trait: 'second', nom: 'ln' },
      ],
    };
  },
};

export const norme: Graphique = {
  curseurs: [
    { id: 'u1', nom: 'Vers la droite, $u_1$', min: -6, max: 6, pas: 1, depart: 3 },
    { id: 'u2', nom: 'Vers le haut, $u_2$', min: -6, max: 6, pas: 1, depart: 4 },
  ],
  dessiner: ({ u1 = 0, u2 = 0 }) => {
    const carre = u1 * u1 + u2 * u2;
    const n2 = Math.sqrt(carre);
    const n1 = Math.abs(u1) + Math.abs(u2);
    return {
      formules: [
        `\\sym{norme}{\\lVert \\mathbf{u} \\rVert} = \\sqrt{${entre(u1)}^2 + ${entre(u2)}^2} = \\sqrt{${carre}} ${egal(n2)} ${enLatex(n2)}`,
        `\\sym{norme-1}{\\lVert \\mathbf{u} \\rVert_1} = |${u1}| + |${u2}| = ${n1}`,
      ],
      phrase: n1 === n2 ? 'Un seul déplacement : les deux longueurs sont égales.' : `Tout droit : ${ecrire(n2)}. En suivant les allées : ${n1}.`,
      valeurs: { norme2: n2, norme1: n1 },
      cadre: { x: [-7, 7], y: [-7, 7], carre: true },
      formes: [
        { forme: 'segment', de: [0, 0], a: [u1, 0], trait: 'second', tirets: true },
        { forme: 'segment', de: [u1, 0], a: [u1, u2], trait: 'second', tirets: true },
        { forme: 'segment', de: [0, 0], a: [u1, u2], trait: 'principal', fleche: true, nom: 'u' },
      ],
    };
  },
};

const COMPOSANTES_V = (v1: number, v2: number) => [
  { id: 'v1', nom: 'Vers la droite, $v_1$', min: -5, max: 5, pas: 1, depart: v1 },
  { id: 'v2', nom: 'Vers le haut, $v_2$', min: -5, max: 5, pas: 1, depart: v2 },
];

export const produitScalaire: Graphique = {
  curseurs: COMPOSANTES_V(4, 3),
  dessiner: ({ v1 = 0, v2 = 0 }) => {
    const [u1, u2] = [3, 4];
    const p = u1 * v1 + u2 * v2;
    const longueur = Math.hypot(v1, v2);
    const cos = longueur === 0 ? NaN : p / (5 * longueur);
    return {
      formules: [
        `\\sym{vecteur-u}{\\mathbf{u}} \\sym{produit-scalaire}{\\cdot} \\sym{vecteur-v}{\\mathbf{v}} = ${u1} \\times ${entre(v1)} + ${u2} \\times ${entre(v2)} = ${p}`,
        longueur === 0
          ? '\\text{pas d’angle}'
          : `\\sym{cosinus}{\\cos}(\\sym{angle}{\\theta}) = \\frac{${p}}{5 \\times ${enLatex(longueur)}} ${egal(cos)} ${enLatex(cos)}`,
      ],
      phrase:
        longueur === 0
          ? 'Le vecteur nul n’a pas de direction, donc pas d’angle.'
          : p === 0
            ? 'Produit nul : les deux flèches sont perpendiculaires.'
            : p > 0
              ? cos > 1 - 1e-12
                ? 'Cosinus égal à 1 : exactement la même direction.'
                : 'Produit positif : les flèches vont plutôt dans le même sens.'
              : 'Produit négatif : les flèches vont plutôt en sens contraires.',
      valeurs: { produit: p, ...(longueur > 0 && { cosinus: cos }) },
      cadre: { x: [-6, 6], y: [-6, 6], carre: true },
      formes: [
        { forme: 'segment', de: [0, 0], a: [u1, u2], trait: 'principal', fleche: true, nom: 'u' },
        { forme: 'segment', de: [0, 0], a: [v1, v2], trait: 'second', fleche: true, nom: 'v' },
      ],
    };
  },
};

export const projection: Graphique = {
  curseurs: COMPOSANTES_V(3, 4),
  dessiner: ({ v1 = 0, v2 = 0 }) => {
    const u: Point = [2, 1];
    const p = u[0] * v1 + u[1] * v2;
    const c = p / 5;
    const ombre: Point = [c * u[0], c * u[1]];
    const reste = Math.hypot(v1 - ombre[0], v2 - ombre[1]);
    return {
      formules: [
        `\\sym{coefficient-projection}{c} = \\frac{2 \\times ${entre(v1)} + 1 \\times ${entre(v2)}}{5} = \\frac{${p}}{5} = ${enLatex(c)}`,
        `\\sym{projection}{\\hat{\\mathbf{v}}} = ${enLatex(c)} \\times (2\\,;\\,1) = (${enLatex(ombre[0])}\\,;\\,${enLatex(ombre[1])})`,
      ],
      phrase: reste < 1e-9 ? 'v est déjà sur la droite de u : la projection ne change rien.' : `Il reste une distance de ${ecrire(reste)} entre v et son ombre, à angle droit avec u.`,
      valeurs: { coefficient: c, ombre1: ombre[0], ombre2: ombre[1], reste },
      cadre: { x: [-6, 6], y: [-6, 6], carre: true },
      formes: [
        { forme: 'segment', de: [-6, -3], a: [6, 3], trait: 'neutre' },
        { forme: 'segment', de: [v1, v2], a: ombre, trait: 'repere', tirets: true, nom: 'reste', nomAuMilieu: true },
        { forme: 'segment', de: [0, 0], a: [v1, v2], trait: 'second', fleche: true, nom: 'v' },
        { forme: 'segment', de: [0, 0], a: ombre, trait: 'principal', fleche: true, nom: 'ombre' },
      ],
    };
  },
};

const A = [[2, 0, 1], [1, 3, 2]];
const B = [[5, 20], [4, 10], [8, 30]];
const matrice = (m: number[][], choisi: (i: number, j: number) => boolean) =>
  `\\begin{pmatrix} ${m.map((l, i) => l.map((x, j) => (choisi(i, j) ? `\\htmlData{accent=oui}{${x}}` : x)).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;

export const produitMatriciel: Graphique = {
  curseurs: [
    { id: 'i', nom: 'Ligne de $\\mathbf{A}$', min: 1, max: 2, pas: 1, depart: 1, options: ['1', '2'] },
    { id: 'j', nom: 'Colonne de $\\mathbf{B}$', min: 1, max: 2, pas: 1, depart: 1, options: ['1', '2'] },
  ],
  dessiner: ({ i = 1, j = 1 }) => {
    const C = A.map((l) => B[0]!.map((_, c) => l.reduce((s, x, k) => s + x * B[k]![c]!, 0)));
    const ligne = A[i - 1]!;
    const resultat = C[i - 1]![j - 1]!;
    return {
      formules: [
        `${matrice(A, (l) => l === i - 1)} ${matrice(B, (_, c) => c === j - 1)} = ${matrice(C, (l, c) => l === i - 1 && c === j - 1)}`,
        `c_{${i}${j}} = ${ligne.map((x, k) => `${x} \\times ${B[k]![j - 1]}`).join(' + ')} = ${resultat}`,
      ],
      phrase: `Ligne ${i} de A, colonne ${j} de B : on obtient la case (${i}, ${j}) du résultat.`,
      valeurs: { case: resultat },
    };
  },
};

export const vecteursPropres: Graphique = {
  curseurs: [{ id: 'angle', nom: 'Direction de $\\mathbf{v}$, en degrés', min: 0, max: 180, pas: 5, depart: 0 }],
  dessiner: ({ angle = 0 }) => {
    const t = (angle * Math.PI) / 180;
    const v: Point = [Math.cos(t), Math.sin(t)];
    const Av: Point = [2 * v[0] + v[1], v[0] + 2 * v[1]];
    const ecart = v[0] * Av[1] - v[1] * Av[0];
    const lambda = v[0] * Av[0] + v[1] * Av[1];
    const propre = Math.abs(ecart) < 1e-9;
    return {
      formules: [
        `\\sym{vecteur-v}{\\mathbf{v}} = (${enLatex(v[0])}\\,;\\,${enLatex(v[1])}) \\qquad \\sym{matrice-a}{\\mathbf{A}}\\mathbf{v} = (${enLatex(Av[0])}\\,;\\,${enLatex(Av[1])})`,
        propre ? `\\mathbf{A}\\mathbf{v} = ${enLatex(lambda)} \\times \\mathbf{v}` : '\\mathbf{A}\\mathbf{v} \\neq \\sym{valeur-propre}{\\lambda} \\times \\mathbf{v}',
      ],
      phrase: propre
        ? `Les deux flèches sont sur la même droite : v est un vecteur propre, et la valeur propre est ${ecrire(lambda)}.`
        : 'La matrice fait tourner v : ce n’est pas un vecteur propre.',
      valeurs: { av1: Av[0], av2: Av[1], ecart, ...(propre && { lambda }) },
      cadre: { x: [-3.5, 3.5], y: [-3.5, 3.5], carre: true },
      formes: [
        { forme: 'segment', de: [0, 0], a: Av, trait: 'second', fleche: true, nom: 'Av' },
        { forme: 'segment', de: [0, 0], a: v, trait: 'principal', fleche: true, nom: 'v' },
      ],
    };
  },
};
