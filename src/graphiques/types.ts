// Un graphique à curseurs est une fonction : des valeurs entrent, une vue sort.
// Il ne contient aucun affichage, donc les tests comparent ses résultats à ceux de Python.
export type Point = [number, number];
/** Deux couleurs seulement, principal et second, puis l'encre pour un repère et le gris pour le décor. */
export type Trait = 'principal' | 'second' | 'repere' | 'neutre';

export type Forme =
  | { forme: 'courbe'; points: Point[]; trait: Trait; tirets?: boolean }
  | { forme: 'segment'; de: Point; a: Point; trait: Trait; fleche?: boolean; tirets?: boolean; nom?: string; nomAuMilieu?: boolean }
  | { forme: 'point'; en: Point; trait: Trait; nom?: string }
  | { forme: 'aire'; points: Point[]; trait: Trait }
  | { forme: 'rectangle'; de: Point; a: Point; trait: Trait; nom?: string };

export interface Cadre {
  x: [number, number];
  y: [number, number];
  noms?: [string, string];
  /** Même échelle sur les deux axes : indispensable pour lire un angle ou une longueur. */
  carre?: boolean;
  /** Axes gradués. Par défaut, les deux. */
  gradues?: 'xy' | 'x' | 'aucun';
}

export interface Vue {
  formules: string[];
  /** Ce qu'il faut retenir de la position actuelle, en une phrase. */
  phrase: string;
  /** Pour les courbes, les droites et les points qui n'ont pas leur nom écrit à côté. */
  legende?: { trait: Trait; nom: string; tirets?: boolean; points?: boolean }[];
  /** Résultats bruts, comparés à Python par les tests. */
  valeurs: Record<string, number>;
  cadre?: Cadre;
  formes?: Forme[];
}

export interface Curseur {
  id: string;
  nom: string;
  min: number;
  max: number;
  pas: number;
  depart: number;
  /** Boutons à la place du curseur, pour choisir entre deux ou trois cas. */
  options?: string[];
}

export type Reglages = Record<string, number>;
export interface Graphique {
  curseurs: Curseur[];
  dessiner: (v: Reglages) => Vue;
}

/** Nombre arrondi, écrit à la française. */
export function ecrire(x: number, decimales = 2): string {
  const s = (Object.is(x, -0) || Math.abs(x) < 0.5 * 10 ** -decimales ? 0 : x).toLocaleString('fr-FR', { maximumFractionDigits: decimales, useGrouping: false });
  return s.replace('-', '−');
}
/** Le même nombre dans une formule LaTeX, entre parenthèses s'il est négatif et suit une opération. */
export const enLatex = (x: number, decimales = 2) => ecrire(x, decimales).replace(',', '{,}').replace('−', '-');
export const entre = (x: number, decimales = 2) => (enLatex(x, decimales).startsWith('-') ? `(${enLatex(x, decimales)})` : enLatex(x, decimales));
/** Signe égal si le nombre affiché est exact, « environ » sinon. */
export const egal = (x: number, decimales = 2) => (Math.abs(x - Number(x.toFixed(decimales))) < 1e-9 ? '=' : '\\approx');

export const tracer = (f: (x: number) => number, de: number, a: number, pas = 80): Point[] =>
  Array.from({ length: pas + 1 }, (_, i) => {
    const x = de + ((a - de) * i) / pas;
    return [x, f(x)];
  });
