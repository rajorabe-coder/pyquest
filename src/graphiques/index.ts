// Tous les graphiques à curseurs des fiches, par nom. Le contenu les appelle avec `graphique: { type: … }`.
import { exponentielle, norme, produitMatriciel, produitScalaire, projection, vecteursPropres } from './algebre.ts';
import { convexite, gradient, tangente } from './analyse.ts';
import { bayes, correlation, dispersion, intervalles, loiNormale, vraisemblance } from './hasard.ts';
import type { Graphique } from './types.ts';

export const GRAPHIQUES = {
  exponentielle,
  norme,
  'produit-scalaire': produitScalaire,
  projection,
  'produit-matriciel': produitMatriciel,
  'vecteurs-propres': vecteursPropres,
  tangente,
  gradient,
  convexite,
  dispersion,
  'loi-normale': loiNormale,
  bayes,
  correlation,
  intervalles,
  vraisemblance,
} satisfies Record<string, Graphique>;
export type NomGraphique = keyof typeof GRAPHIQUES;
