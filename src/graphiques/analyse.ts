import { ecrire, egal, enLatex, entre, tracer, type Graphique, type Point } from './types.ts';

export const tangente: Graphique = {
  curseurs: [
    { id: 'x', nom: 'Point $x$', min: -2, max: 2, pas: 0.5, depart: 1 },
    { id: 'h', nom: 'Écart $h$', min: 0.1, max: 1.5, pas: 0.1, depart: 1.5 },
  ],
  dessiner: ({ x = 0, h = 1 }) => {
    const f = (t: number) => t * t;
    const corde = (f(x + h) - f(x)) / h;
    const pente = 2 * x;
    const droite = (p: number): [Point, Point] => [[-3, f(x) + p * (-3 - x)], [4, f(x) + p * (4 - x)]];
    return {
      formules: [
        `\\frac{(${enLatex(x + h)})^2 - ${entre(x)}^2}{${enLatex(h)}} = ${enLatex(corde)}`,
        `\\sym{derivee}{f'}(${enLatex(x)}) = 2 \\times ${entre(x)} = ${enLatex(pente)}`,
      ],
      phrase: `La corde a une pente de ${ecrire(corde)}, la tangente de ${ecrire(pente)}. Il reste ${ecrire(Math.abs(corde - pente))} d’écart.`,
      valeurs: { corde, pente },
      cadre: { x: [-3, 4], y: [-2, 13], noms: ['x', 'x²'] },
      legende: [{ trait: 'principal', nom: 'tangente' }, { trait: 'second', nom: 'corde', tirets: true }],
      formes: [
        { forme: 'courbe', points: tracer(f, -3, 3.7), trait: 'neutre' },
        { forme: 'segment', de: droite(corde)[0], a: droite(corde)[1], trait: 'second', tirets: true },
        { forme: 'segment', de: droite(pente)[0], a: droite(pente)[1], trait: 'principal' },
        { forme: 'point', en: [x + h, f(x + h)], trait: 'second', nom: 'x + h' },
        { forme: 'point', en: [x, f(x)], trait: 'principal', nom: 'x' },
      ],
    };
  },
};

/** Lignes de niveau de x1² + 2 x2² : tous les points d'une même ellipse ont la même altitude. */
const niveau = (c: number): Point[] =>
  Array.from({ length: 73 }, (_, i) => {
    const t = (i * Math.PI) / 36;
    return [Math.sqrt(c) * Math.cos(t), Math.sqrt(c / 2) * Math.sin(t)];
  });

export const gradient: Graphique = {
  curseurs: [
    { id: 'x1', nom: 'Position $x_1$', min: -3, max: 3, pas: 0.5, depart: 2 },
    { id: 'x2', nom: 'Position $x_2$', min: -2, max: 2, pas: 0.5, depart: 1 },
  ],
  dessiner: ({ x1 = 0, x2 = 0 }) => {
    const valeur = x1 * x1 + 2 * x2 * x2;
    const g: Point = [2 * x1, 4 * x2];
    const nul = g[0] === 0 && g[1] === 0;
    const [reduit, oppose] = [0.25, -0.25].map((k): Point => [x1 + k * g[0], x2 + k * g[1]]) as [Point, Point];
    return {
      formules: [
        `\\sym{fonction}{f} = ${entre(x1)}^2 + 2 \\times ${entre(x2)}^2 = ${enLatex(valeur)}`,
        `\\sym{gradient}{\\nabla f} = (2 \\times ${entre(x1)}\\,;\\,4 \\times ${entre(x2)}) = (${enLatex(g[0])}\\,;\\,${enLatex(g[1])})`,
      ],
      phrase: nul ? 'Le gradient est nul : tu es au fond de la cuvette.' : 'La flèche « monte » suit le gradient, la flèche « descend » va à l’opposé. Elles sont dessinées 4 fois plus courtes.',
      valeurs: { valeur, g1: g[0], g2: g[1] },
      cadre: { x: [-5, 5], y: [-4, 4], carre: true, noms: ['x₁', 'x₂'] },
      formes: [
        ...[1, 4, 9, 16, 25].map((c) => ({ forme: 'courbe' as const, points: niveau(c), trait: 'neutre' as const })),
        ...(nul
          ? []
          : [
              { forme: 'segment' as const, de: [x1, x2] as Point, a: reduit, trait: 'second' as const, fleche: true, nom: 'monte' },
              { forme: 'segment' as const, de: [x1, x2] as Point, a: oppose, trait: 'principal' as const, fleche: true, nom: 'descend' },
            ]),
        { forme: 'point', en: [x1, x2], trait: 'repere' },
      ],
    };
  },
};

export const VALLEES = [(x: number) => x * x / 2 + 1, (x: number) => x ** 4 / 4 - 2 * x * x + x / 2 + 5];

export const convexite: Graphique = {
  curseurs: [
    { id: 'f', nom: 'Courbe', min: 0, max: 1, pas: 1, depart: 0, options: ['Une vallée', 'Deux vallées'] },
    { id: 'a', nom: 'Point $a$', min: -3, max: 0, pas: 0.5, depart: -2 },
    { id: 'b', nom: 'Point $b$', min: 0.5, max: 3, pas: 0.5, depart: 2 },
  ],
  dessiner: ({ f: choix = 0, a = -1, b = 1 }) => {
    const f = VALLEES[choix]!;
    const milieu = (a + b) / 2;
    const corde = (x: number) => f(a) + ((f(b) - f(a)) * (x - a)) / (b - a);
    const dessous = tracer((x) => corde(x) - f(x), a, b, 200).some(([, d]) => d < -1e-9);
    return {
      formules: [
        `f(${enLatex(milieu)}) ${egal(f(milieu))} ${enLatex(f(milieu))}`,
        `\\frac{f(${enLatex(a)}) + f(${enLatex(b)})}{2} ${egal(corde(milieu))} ${enLatex(corde(milieu))}`,
      ],
      phrase: dessous ? 'La corde passe sous la courbe : cette fonction n’est pas convexe.' : 'Entre a et b, la corde reste au-dessus de la courbe.',
      valeurs: { courbe: f(milieu), corde: corde(milieu), dessous: Number(dessous) },
      cadre: { x: [-3.4, 3.4], y: [-1, 10] },
      legende: [{ trait: 'principal', nom: 'courbe' }, { trait: 'second', nom: 'corde' }],
      formes: [
        { forme: 'courbe', points: tracer(f, -3.4, 3.4, 160), trait: 'principal' },
        { forme: 'segment', de: [a, f(a)], a: [b, f(b)], trait: 'second' },
        { forme: 'segment', de: [milieu, f(milieu)], a: [milieu, corde(milieu)], trait: 'repere', tirets: true },
        { forme: 'point', en: [a, f(a)], trait: 'second', nom: 'a' },
        { forme: 'point', en: [b, f(b)], trait: 'second', nom: 'b' },
      ],
    };
  },
};
