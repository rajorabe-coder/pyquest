// Tous les graphiques à curseurs des fiches, par nom. Le contenu les appelle avec `graphique: { type: … }`.
import { exponentielle, norme, produitMatriciel, produitScalaire, projection, vecteursPropres } from './algebre.ts';
import { convexite, gradient, tangente } from './analyse.ts';
import { acp, kMeans } from './groupes.ts';
import { bayes, correlation, dispersion, intervalles, loiNormale, vraisemblance } from './hasard.ts';
import { attention, perplexite, position, recherche, similarite, temperature } from './langue.ts';
import { coupure, descente, metriques, moindresCarres, regularisation, seuil, sigmoide, surapprentissage } from './modeles.ts';
import { activation, convolution, gradientCouches, neurone, normalisation, optimiseurs, recurrence, retropropagation, softmax } from './reseaux.ts';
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
  'moindres-carres': moindresCarres,
  metriques,
  descente,
  sigmoide,
  seuil,
  surapprentissage,
  regularisation,
  coupure,
  'k-means': kMeans,
  acp,
  neurone,
  activation,
  softmax,
  retropropagation,
  'gradient-couches': gradientCouches,
  optimiseurs,
  normalisation,
  convolution,
  recurrence,
  similarite,
  attention,
  position,
  perplexite,
  temperature,
  recherche,
} satisfies Record<string, Graphique>;
export type NomGraphique = keyof typeof GRAPHIQUES;
