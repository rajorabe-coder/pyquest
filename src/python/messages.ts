// Messages échangés entre l'écran et l'atelier Python (Web Worker).
import type { BIBLIOTHEQUES } from '../schemas/contenu.ts';
import type { ErreurPython } from './erreurs.ts';

export type Bibliotheque = (typeof BIBLIOTHEQUES)[number];

export interface Demande {
  id: number;
  code: string;
  tests: { code: string }[];
  bibliotheques: Bibliotheque[];
}

export interface ResultatPython {
  sortie: string;
  coupee: boolean;
  erreur: ErreurPython | null;
  images: string[];
  tests: boolean[];
}

export type Reponse =
  | { type: 'pret'; version: string }
  | { type: 'echec'; message: string }
  | { type: 'chargement'; id: number; bibliotheque: Bibliotheque }
  /** Tout est chargé : le chronomètre de 10 s démarre ici. */
  | { type: 'debut'; id: number }
  | { type: 'sortie'; id: number; texte: string }
  | { type: 'fin'; id: number; resultat: ResultatPython; memoireMo: number; dureeMs: number };
