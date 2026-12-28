// Graphiques des fiches sur le langage : similarité, attention, position, perplexité, température, recherche.
import { ecrire, egal, enLatex, tracer, type Forme, type Graphique, type Point } from './types.ts';

const somme = (l: number[]) => l.reduce((a, b) => a + b, 0);
const produit = (u: Point, v: Point) => u[0] * v[0] + u[1] * v[1];
const radians = (degres: number) => (degres * Math.PI) / 180;
const fleche = (angle: number, longueur = 1): Point => [longueur * Math.cos(radians(angle)), longueur * Math.sin(radians(angle))];
const pourcent = (x: number) => `${ecrire(100 * x, 0)} %`;
/** Un mot posé sur le dessin, sans forme autour. */
const mot = (nom: string, x: number, y: number): Forme => ({ forme: 'rectangle', de: [x, y], a: [x, y], trait: 'neutre', nom });
/** Le softmax. On retire d’abord le plus grand score : le résultat est le même, sans nombre géant. */
function parts(scores: number[]): number[] {
  const haut = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - haut));
  return e.map((v) => v / somme(e));
}

const CAMION: Point = [3, 4];
const CIMENT: Point = [-4, 3];

export const similarite: Graphique = {
  curseurs: [
    { id: 'angle', nom: 'Direction du mot mystère, en degrés', min: 0, max: 180, pas: 1, depart: 20 },
    { id: 'longueur', nom: 'Longueur de sa flèche', min: 1, max: 7, pas: 0.5, depart: 4 },
  ],
  dessiner: ({ angle = 20, longueur = 4 }) => {
    const e = fleche(angle, longueur);
    const sim = (v: Point) => produit(e, v) / (longueur * Math.hypot(...v));
    const [a, b] = [sim(CAMION), sim(CIMENT)];
    const ligne = (nom: string, s: number) => `\\sym{similarite}{\\text{sim}}(\\text{mystère}\\,;\\,\\text{${nom}}) ${egal(s)} ${enLatex(s)}`;
    const proche = a > b ? '« camion »' : '« ciment »';
    return {
      formules: [ligne('camion', a), ligne('ciment', b)],
      phrase:
        Math.abs(a - b) < 0.02
          ? 'À mi-chemin : le mot mystère ressemble autant à « camion » qu’à « ciment ».'
          : Math.max(a, b) > 0.98
            ? `Même direction que ${proche} : pour le modèle, ce sont presque des synonymes.`
            : `Le mot mystère est plus proche de ${proche}. Sa longueur n’y change rien.`,
      valeurs: { camion: a, ciment: b },
      cadre: { x: [-7, 7], y: [0, 7.4], carre: true },
      formes: [
        { forme: 'segment', de: [0, 0], a: CAMION, trait: 'principal', fleche: true, nom: 'camion' },
        { forme: 'segment', de: [0, 0], a: CIMENT, trait: 'principal', fleche: true, nom: 'ciment' },
        { forme: 'segment', de: [0, 0], a: e, trait: 'second', fleche: true, nom: 'mystère' },
      ],
    };
  },
};

/** Les clés de trois mots de la phrase. L’axe horizontal veut dire « véhicule », l’axe vertical « lieu ». */
const CLES: [string, Point][] = [['camion', [2, 0.5]], ['portail', [0.5, 2]], ['sous', [0.3, 0.9]]];

export const attention: Graphique = {
  curseurs: [
    { id: 'angle', nom: 'Direction de la requête, en degrés', min: 0, max: 90, pas: 5, depart: 20 },
    { id: 'longueur', nom: 'Longueur de la requête', min: 0.5, max: 4, pas: 0.5, depart: 1.5 },
    { id: 'division', nom: 'Division par la racine de $d_k$', min: 0, max: 1, pas: 1, depart: 0, options: ['Avec', 'Sans'] },
  ],
  dessiner: ({ angle = 20, longueur = 1.5, division = 0 }) => {
    const q = fleche(angle, longueur);
    const diviseur = division ? 1 : Math.SQRT2;
    const s = CLES.map(([, k]) => produit(q, k) / diviseur);
    const alpha = parts(s);
    const premier = alpha.indexOf(Math.max(...alpha));
    const liste = (l: number[]) => `(${l.map((x) => enLatex(x)).join('\\,;\\,')})`;
    return {
      formules: [`\\sym{score-attention}{s_j} \\approx ${liste(s)}`, `\\sym{poids-attention}{\\alpha_j} \\approx ${liste(alpha)}`],
      phrase:
        alpha[premier]! > 0.9
          ? `Presque toute l’attention va à « ${CLES[premier]![0]} » : c’est du tout ou rien.`
          : Math.abs(alpha[0]! - alpha[1]!) < 0.02
            ? '« il » hésite : « camion » et « portail » reçoivent la même part.'
            : `« il » regarde surtout « ${CLES[premier]![0]} », et garde un œil sur les autres.`,
      valeurs: { s1: s[0]!, s2: s[1]!, a1: alpha[0]!, a2: alpha[1]!, a3: alpha[2]! },
      cadre: { x: [0, 4], y: [0, 4], noms: ['véhicule', 'lieu'], carre: true },
      legende: [{ trait: 'second', nom: 'requête de « il »' }, { trait: 'principal', nom: 'clés, et leur part d’attention' }],
      formes: [
        ...CLES.map(([nom, k], j): Forme => ({ forme: 'segment', de: [0, 0], a: k, trait: 'principal', fleche: true, nom: `${nom} ${pourcent(alpha[j]!)}` })),
        { forme: 'segment', de: [0, 0], a: q, trait: 'second', fleche: true },
      ],
    };
  },
};

export const position: Graphique = {
  curseurs: [{ id: 'p', nom: 'Place du mot, $p$', min: 0, max: 200, pas: 1, depart: 3 }],
  dessiner: ({ p = 3 }) => {
    const angles = [1, 10, 100, 1000].map((lenteur) => p / lenteur);
    const theta = (i: number) => `\\sym{angle-aiguille}{\\theta_${i}} = \\frac{${p}}{${[1, 10, 100, '1\\,000'][i]}} = ${enLatex(angles[i]!, 3)}`;
    const tours = angles[0]! / (2 * Math.PI);
    const centre = (i: number) => 1.5 + 3 * i;
    return {
      formules: [`${theta(0)} \\qquad ${theta(1)}`, `${theta(2)} \\qquad ${theta(3)}`],
      phrase:
        p === 0
          ? 'Place 0, le premier mot : toutes les aiguilles sont au départ.'
          : tours < 1
            ? 'L’aiguille 0 tourne déjà bien, les deux dernières bougent à peine.'
            : `L’aiguille 0 a fait ${ecrire(tours, 1)} tours : seule, elle ne dit plus où l’on est. L’aiguille 3 n’a tourné que de ${ecrire((angles[3]! * 180) / Math.PI, 1)} degrés.`,
      valeurs: { s0: Math.sin(angles[0]!), c0: Math.cos(angles[0]!), s1: Math.sin(angles[1]!), c1: Math.cos(angles[1]!), s2: Math.sin(angles[2]!), c3: Math.cos(angles[3]!) },
      cadre: { x: [0, 12], y: [-2.1, 1.5], carre: true, gradues: 'aucun' },
      legende: [{ trait: 'second', nom: 'ce mot' }, { trait: 'repere', nom: 'le mot suivant', tirets: true }],
      formes: angles.flatMap((angle, i): Forme[] => {
        const suivant = (p + 1) / 10 ** i;
        const bout = (t: number): Point => [centre(i) + 1.2 * Math.cos(t), 1.2 * Math.sin(t)];
        return [
          { forme: 'courbe', points: tracer((t) => t, 0, 2 * Math.PI, 60).map(([t]) => bout(t)), trait: 'neutre' },
          { forme: 'segment', de: [centre(i), 0], a: bout(suivant), trait: 'repere', tirets: true },
          { forme: 'segment', de: [centre(i), 0], a: bout(angle), trait: 'second', fleche: true },
          mot(`aiguille ${i}`, centre(i), -1.75),
        ];
      }),
    };
  },
};

export const perplexite: Graphique = {
  curseurs: [1, 2, 3].map((i) => ({ id: `p${i}`, nom: `Probabilité du mot ${i}, $p_${i}$`, min: 0.05, max: 1, pas: 0.05, depart: [0.5, 0.25, 0.1][i - 1]! })),
  dessiner: ({ p1 = 0.5, p2 = 0.25, p3 = 0.1 }) => {
    const p = [p1, p2, p3];
    const cout = -somme(p.map(Math.log)) / 3;
    const hesitation = Math.exp(cout);
    const pire = Math.min(...p);
    const reste = Math.exp(-(somme(p.map(Math.log)) - Math.log(pire)) / 2);
    const mots = (x: number) => `${ecrire(x, 1)} mot${x >= 1.95 ? 's' : ''}`;
    return {
      formules: [`\\sym{cout}{J} ${egal(cout)} ${enLatex(cout)}`, `\\sym{perplexite}{\\text{perplexité}} = \\sym{exponentielle}{e}^{\\sym{cout}{J}} ${egal(hesitation)} ${enLatex(hesitation)}`],
      phrase:
        pire === 1
          ? 'Le modèle était sûr de lui, et il avait raison trois fois : il n’hésite pas.'
          : Math.max(...p) >= 4 * pire
            ? `Il hésite comme entre ${mots(hesitation)}. Sans le mot le plus surprenant, ce serait ${mots(reste)}.`
            : `Le modèle hésite, en moyenne, comme entre ${mots(hesitation)}.`,
      valeurs: { cout, perplexite: hesitation, reste },
      cadre: { x: [0.4, 3.6], y: [-0.14, 1.14], gradues: 'aucun' },
      formes: p.flatMap((v, i): Forme[] => [
        { forme: 'rectangle', de: [i + 0.7, 0], a: [i + 1.3, v], trait: v === pire && pire < Math.max(...p) ? 'second' : 'principal' },
        mot(ecrire(v), i + 1, v + 0.06),
        mot(`mot ${i + 1}`, i + 1, -0.08),
      ]),
    };
  },
};

/** Après « le chauffeur conduit le ». */
export const SUIVANTS: [string, number][] = [['camion', 3], ['fourgon', 2], ['porteur', 1], ['chariot', 0.5], ['ciment', -1]];

export const temperature: Graphique = {
  curseurs: [
    { id: 't', nom: 'Température, $T$', min: 0.2, max: 4, pas: 0.1, depart: 1 },
    { id: 'tri', nom: 'Mots gardés', min: 0, max: 2, pas: 1, depart: 0, options: ['Tous', 'Top-k, k = 2', 'Top-p, p = 0,9'] },
  ],
  dessiner: ({ t = 1, tri = 0 }) => {
    const p = parts(SUIVANTS.map(([, z]) => z / t));
    let cumul = 0;
    // Les mots sont déjà rangés du plus probable au moins probable.
    const gardes = p.filter((v, i) => {
      const garder = tri === 1 ? i < 2 : tri === 2 ? cumul < 0.9 : true;
      cumul += v;
      return garder;
    }).length;
    const total = somme(p.slice(0, gardes));
    const finales = p.map((v, i) => (i < gardes ? v / total : 0));
    const [premier, dernier] = [finales[0]!, finales[4]!];
    const conseil = premier > 0.95 ? 'Presque toujours « camion » : le texte sera régulier, et répétitif.' : dernier > 0.1 ? `« ciment » sort ${ecrire(100 * dernier, 0)} fois sur 100 : la phrase devient souvent absurde.` : '« camion » domine, mais les autres mots gardent leur chance.';
    return {
      formules: [
        `\\sym{proba-classe}{\\hat{p}_1} = \\frac{\\sym{exponentielle}{e}^{3 / ${enLatex(t)}}}{${SUIVANTS.map(([, z]) => `\\sym{exponentielle}{e}^{${enLatex(z)} / ${enLatex(t)}}`).join(' + ')}} \\approx ${enLatex(p[0]!)}`,
        `\\sym{proba-gardee}{\\hat{p}_1^{\\,\\prime}} \\approx \\frac{${enLatex(p[0]!)}}{${enLatex(total)}} \\approx ${enLatex(premier)}`,
      ],
      phrase: tri ? `${gardes} mot${gardes > 1 ? 's' : ''} gardé${gardes > 1 ? 's' : ''} : les autres ne peuvent plus sortir.` : conseil,
      valeurs: { brute: p[0]!, premier, dernier, gardes },
      cadre: { x: [0.4, 5.6], y: [-0.14, 1.14], gradues: 'aucun' },
      formes: finales.flatMap((v, i): Forme[] => [
        ...(i < gardes ? [{ forme: 'rectangle', de: [i + 0.65, 0], a: [i + 1.35, v], trait: i === 4 ? 'second' : 'principal' } satisfies Forme] : []),
        mot(i < gardes ? pourcent(v) : 'écarté', i + 1, v + 0.06),
        mot(SUIVANTS[i]![0], i + 1, -0.08),
      ]),
    };
  },
};

/** Six pages, rangées par direction : de « chargement » (0°) à « stockage » (90°). */
export const PAGES = [8, 20, 38, 55, 73, 84];

export const recherche: Graphique = {
  curseurs: [
    { id: 'angle', nom: 'Direction de la question, en degrés', min: 0, max: 90, pas: 5, depart: 15 },
    { id: 'k', nom: 'Pages demandées, $k$', min: 1, max: 6, pas: 1, depart: 2 },
  ],
  dessiner: ({ angle = 15, k = 2 }) => {
    const q = fleche(angle);
    const classees = PAGES.map((a, i) => ({ nom: 'ABCDEF'[i]!, en: fleche(a), score: produit(q, fleche(a)) })).sort((a, b) => b.score - a.score);
    const [retenues, autres] = [classees.slice(0, k), classees.slice(k)];
    const pire = retenues.at(-1)!;
    return {
      formules: [`\\sym{scores-documents}{\\mathbf{s}} \\approx (${classees.map((d) => enLatex(d.score)).join('\\,;\\,')})`],
      phrase: `Page${k > 1 ? 's' : ''} retenue${k > 1 ? 's' : ''}, dans l’ordre : ${retenues.map((d) => d.nom).join(', ')}.${pire.score < 0.6 ? ` La page ${pire.nom} n’a que ${ecrire(pire.score)} : elle parle d’autre chose.` : ''}`,
      valeurs: { meilleur: classees[0]!.score, dernier: pire.score, place: classees[0]!.nom.charCodeAt(0) - 65 },
      cadre: { x: [0, 1.2], y: [0, 1.2], noms: ['chargement', 'stockage'], carre: true },
      legende: [{ trait: 'repere', nom: 'question' }, { trait: 'second', nom: 'pages retenues', points: true }, { trait: 'principal', nom: 'autres pages', points: true }],
      formes: [
        { forme: 'courbe', points: tracer((x) => x, 0, 90, 60).map(([a]) => fleche(a)), trait: 'neutre' },
        { forme: 'segment', de: [0, 0], a: fleche(angle, 0.9), trait: 'repere', fleche: true },
        ...autres.map((d): Forme => ({ forme: 'point', en: d.en, trait: 'principal', nom: d.nom })),
        ...retenues.map((d): Forme => ({ forme: 'point', en: d.en, trait: 'second', nom: d.nom })),
      ],
    };
  },
};
