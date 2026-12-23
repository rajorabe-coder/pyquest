// Graphiques des fiches sans bonne réponse connue : k-means et analyse en composantes principales.
import { ecrire, egal, enLatex, type Forme, type Graphique, type Point, type Trait } from './types.ts';

export const CLIENTS: Point[] = [[1, 3], [1, 7], [2, 8], [3, 2], [3, 4], [3, 7], [7, 3], [8, 6], [9, 2], [9, 4], [10, 4], [10, 7]];
/** Deux paires de centres de départ : la première finit bien, la seconde reste coincée. */
export const DEPARTS: [Point, Point][] = [[[1, 3], [3, 4]], [[3, 2], [3, 4]]];

const carre = ([a, b]: Point, [c, d]: Point) => (a - c) ** 2 + (b - d) ** 2;

/** Une étape impaire range les clients, une étape paire déplace les centres. */
function avancer(depart: number, etapes: number) {
  let centres = DEPARTS[depart]!;
  let anciens = centres;
  let groupe: number[] = [];
  let bouge = true;
  for (let e = 1; e <= etapes; e++) {
    if (e % 2) {
      const nouveau = CLIENTS.map((p) => (carre(p, centres[0]) <= carre(p, centres[1]) ? 0 : 1));
      bouge = nouveau.some((g, i) => g !== groupe[i]);
      groupe = nouveau;
    } else {
      anciens = centres;
      centres = [0, 1].map((k): Point => {
        const tas = CLIENTS.filter((_, i) => groupe[i] === k);
        return [tas.reduce((s, p) => s + p[0], 0) / tas.length, tas.reduce((s, p) => s + p[1], 0) / tas.length];
      }) as [Point, Point];
    }
  }
  const inertie = groupe.length ? CLIENTS.reduce((s, p, i) => s + carre(p, centres[groupe[i]!]!), 0) : undefined;
  return { centres, anciens, groupe, bouge, inertie };
}
const MEILLEURE_INERTIE = avancer(0, 8).inertie!;

export const kMeans: Graphique = {
  curseurs: [
    { id: 'etape', nom: 'Étape', min: 0, max: 8, pas: 1, depart: 0 },
    { id: 'depart', nom: 'Centres de départ', min: 0, max: 1, pas: 1, depart: 0, options: ['Départ 1', 'Départ 2'] },
  ],
  dessiner: ({ etape = 0, depart = 0 }) => {
    const { centres, anciens, groupe, bouge, inertie } = avancer(depart, etape);
    const trait = (k: number | undefined): Trait => (k === undefined ? 'neutre' : k ? 'second' : 'principal');
    const phrase =
      etape === 0
        ? 'Deux centres sont posés sur deux clients. Les autres n’ont pas encore de groupe.'
        : !bouge
          ? depart
            ? `Plus rien ne bouge, mais les groupes sont mauvais : l’autre départ descend jusqu’à ${ecrire(MEILLEURE_INERTIE)}.`
            : 'Plus rien ne bouge : l’algorithme a terminé. Les deux familles sont trouvées.'
          : etape % 2
            ? 'Chaque client rejoint le centre le plus proche.'
            : 'Chaque centre se déplace au milieu de son groupe.';
    return {
      formules: inertie === undefined ? [] : [`\\sym{inertie}{J} ${egal(inertie)} ${enLatex(inertie)}`],
      phrase,
      valeurs: { x1: centres[0][0], y1: centres[0][1], x2: centres[1][0], y2: centres[1][1], ...(inertie !== undefined && { inertie }) },
      cadre: { x: [0, 11], y: [0, 9], carre: true, noms: ['commandes par mois', 'panier moyen'] },
      legende: [{ trait: 'principal', nom: 'groupe 1', points: true }, { trait: 'second', nom: 'groupe 2', points: true }],
      formes: [
        ...CLIENTS.map((en, i): Forme => ({ forme: 'point', en, trait: trait(groupe[i]) })),
        ...([0, 1] as const).flatMap((k): Forme[] => {
          const [x, y] = centres[k];
          return [
            { forme: 'segment', de: anciens[k], a: centres[k], trait: 'repere', tirets: true },
            { forme: 'rectangle', de: [x - 0.3, y - 0.3], a: [x + 0.36, y + 0.3], trait: trait(k) },
            { forme: 'segment', de: [x, y + 0.28], a: [x, y + 0.3], trait: 'repere', nom: `centre ${k + 1}` },
          ];
        }),
      ],
    };
  },
};

/** Les quatre palettes de la fiche, déjà centrées. */
export const PALETTES: Point[] = [[-3, -1], [-1, -3], [1, 3], [3, 1]];

export const acp: Graphique = {
  curseurs: [{ id: 'angle', nom: 'Direction, en degrés', min: 0, max: 175, pas: 5, depart: 0 }],
  dessiner: ({ angle = 0 }) => {
    const t = (angle * Math.PI) / 180;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const ombres = PALETTES.map(([x, y]) => x * c + y * s);
    const variance = ombres.reduce((a, o) => a + o * o, 0) / ombres.length;
    const part = variance / 10;
    return {
      formules: [`\\text{variance des ombres} ${egal(variance)} ${enLatex(variance)}`, `\\frac{${enLatex(variance)}}{5 + 5} ${egal(part)} ${enLatex(part)}`],
      phrase:
        angle === 45
          ? 'C’est le premier axe : les ombres sont le plus étalées possible, avec 80 % de la variance.'
          : angle === 135
            ? 'C’est le second axe, perpendiculaire au premier : il ne garde que 20 % de la variance.'
            : `Cette direction garde ${ecrire(100 * part, 0)} % de la variance. ${variance < 5 - 1e-9 ? 'Les ombres sont serrées.' : 'Peut-on faire mieux ?'}`,
      valeurs: { variance, part },
      cadre: { x: [-4.5, 4.5], y: [-4.5, 4.5], carre: true, noms: ['longueur, centrée', 'largeur, centrée'] },
      legende: [{ trait: 'principal', nom: 'palettes', points: true }, { trait: 'second', nom: 'leurs ombres', points: true }],
      formes: [
        { forme: 'segment', de: [-6 * c, -6 * s], a: [6 * c, 6 * s], trait: 'second' },
        ...PALETTES.map((p, i): Forme => ({ forme: 'segment', de: p, a: [ombres[i]! * c, ombres[i]! * s], trait: 'repere', tirets: true })),
        ...ombres.map((o): Forme => ({ forme: 'point', en: [o * c, o * s], trait: 'second' })),
        ...PALETTES.map((en): Forme => ({ forme: 'point', en, trait: 'principal' })),
      ],
    };
  },
};
