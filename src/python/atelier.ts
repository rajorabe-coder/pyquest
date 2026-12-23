// Pilote l'atelier Python depuis l'écran : une exécution à la fois, arrêt après 10 secondes.
import type { Bibliotheque, Demande, Reponse, ResultatPython } from './messages.ts';

export const DELAI_MS = 10_000;
/** Au-delà, on considère que Python n'arrivera pas à démarrer ou à charger une bibliothèque. */
const DELAI_CHARGEMENT_MS = 120_000;

export type Etat =
  | { nom: 'arrete' }
  | { nom: 'demarrage' }
  | { nom: 'pret'; version: string }
  | { nom: 'chargement'; bibliotheque: Bibliotheque }
  | { nom: 'execution' }
  | { nom: 'panne'; message: string; bibliotheque?: Bibliotheque };

export type Issue =
  | { type: 'termine'; resultat: ResultatPython; memoireMo: number; dureeMs: number }
  | { type: 'delai'; sortie: string }
  | { type: 'interrompu'; sortie: string }
  | { type: 'panne'; message: string };

interface EnCours {
  id: number;
  sortie: string;
  surSortie?: (sortie: string) => void;
  minuterie: ReturnType<typeof setTimeout>;
  finir: (issue: Issue) => void;
}

let ouvrier: Worker | null = null;
let etat: Etat = { nom: 'arrete' };
let version = '';
let compteur = 0;
let enCours: EnCours | null = null;
const abonnes = new Set<() => void>();

function changer(e: Etat) {
  etat = e;
  for (const a of abonnes) a();
}
export const lireEtat = () => etat;
export function abonner(f: () => void) {
  abonnes.add(f);
  return () => void abonnes.delete(f);
}

function terminer(issue: Issue) {
  if (!enCours) return;
  clearTimeout(enCours.minuterie);
  const { finir } = enCours;
  enCours = null;
  finir(issue);
}

function panne(message: string, bibliotheque?: Bibliotheque) {
  ouvrier?.terminate();
  ouvrier = null;
  changer({ nom: 'panne', message, bibliotheque });
  terminer({ type: 'panne', message });
}

/** Coupe l'atelier. C'est le seul moyen sûr d'arrêter une boucle infinie. */
function couper(issue: Issue) {
  ouvrier?.terminate();
  ouvrier = null;
  terminer(issue);
  preparer();
}

/** Démarre Python s'il ne l'est pas déjà. */
export function preparer() {
  if (ouvrier) return;
  changer({ nom: 'demarrage' });
  const neuf = new Worker(new URL('./atelier.worker.ts', import.meta.url), { type: 'module', name: 'python' });
  ouvrier = neuf;
  neuf.onmessage = ({ data }: MessageEvent<Reponse>) => {
    if (ouvrier !== neuf) return;
    if (data.type === 'pret') {
      version = data.version;
      if (etat.nom === 'demarrage') changer({ nom: 'pret', version });
    } else if (data.type === 'echec') {
      panne(data.message, data.bibliotheque);
    } else if (enCours && data.id === enCours.id) {
      suivre(enCours, data);
    }
  };
  neuf.onerror = (e) => {
    if (ouvrier === neuf) panne(e.message || 'L’atelier Python s’est arrêté.');
  };
}

function suivre(course: EnCours, data: Extract<Reponse, { id: number }>) {
  if (data.type === 'chargement') {
    changer({ nom: 'chargement', bibliotheque: data.bibliotheque });
  } else if (data.type === 'debut') {
    clearTimeout(course.minuterie);
    course.minuterie = setTimeout(() => couper({ type: 'delai', sortie: course.sortie }), DELAI_MS);
    changer({ nom: 'execution' });
  } else if (data.type === 'sortie') {
    course.sortie += data.texte;
    course.surSortie?.(course.sortie);
  } else {
    changer({ nom: 'pret', version });
    terminer({ type: 'termine', resultat: data.resultat, memoireMo: data.memoireMo, dureeMs: data.dureeMs });
  }
}

export function interrompre() {
  if (enCours) couper({ type: 'interrompu', sortie: enCours.sortie });
}

export interface Programme {
  code: string;
  tests?: { code: string }[];
  bibliotheques?: Bibliotheque[];
  fichiers?: Record<string, string>;
}

export function executer(
  demande: Programme,
  surSortie?: (sortie: string) => void,
): Promise<Issue> {
  if (enCours) couper({ type: 'interrompu', sortie: enCours.sortie });
  preparer();
  const id = ++compteur;
  return new Promise((finir) => {
    enCours = {
      id,
      sortie: '',
      surSortie,
      finir,
      minuterie: setTimeout(() => panne('Python met trop de temps à se charger.'), DELAI_CHARGEMENT_MS),
    };
    const message: Demande = {
      id,
      code: demande.code,
      tests: (demande.tests ?? []).map(({ code }) => ({ code })),
      bibliotheques: demande.bibliotheques ?? [],
      fichiers: demande.fichiers ?? {},
    };
    ouvrier!.postMessage(message);
  });
}
