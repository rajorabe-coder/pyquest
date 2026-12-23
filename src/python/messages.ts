// Messages échangés entre l'écran et l'atelier Python (Web Worker).
import type { BIBLIOTHEQUES } from '../schemas/contenu.ts';
import type { ErreurPython } from './erreurs.ts';

export type Bibliotheque = (typeof BIBLIOTHEQUES)[number];

export interface Demande {
  id: number;
  code: string;
  tests: { code: string }[];
  bibliotheques: Bibliotheque[];
  /** Fichiers posés à côté du programme avant son lancement : nom, puis contenu. */
  fichiers: Record<string, string>;
}

export interface ResultatPython {
  sortie: string;
  coupee: boolean;
  erreur: ErreurPython | null;
  images: string[];
  /** Fichiers créés ou modifiés par le programme. */
  fichiers: { nom: string; contenu: string }[];
  tests: boolean[];
}

export type Reponse =
  | { type: 'pret'; version: string }
  /** Python n'a pas démarré, ou une bibliothèque n'a pas pu être chargée. */
  | { type: 'echec'; message: string; bibliotheque?: Bibliotheque }
  | { type: 'chargement'; id: number; bibliotheque: Bibliotheque }
  /** Tout est chargé : le chronomètre de 10 s démarre ici. */
  | { type: 'debut'; id: number }
  | { type: 'sortie'; id: number; texte: string }
  | { type: 'fin'; id: number; resultat: ResultatPython; memoireMo: number; dureeMs: number };
