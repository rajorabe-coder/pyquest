// Fichier de progression : pour passer du Mac à l'iPhone, ou garder une copie.
import type { Progression, ProgressionEtape, Reponse, SuiviExercice } from './regles.ts';
import { pointsExercice, suiviVide } from './regles.ts';

const FORMAT = 'pyquest-progression';
const VERSION = 1;

export const nomFichier = (maintenant: Date) => `pyquest-progression-${maintenant.toISOString().slice(0, 10)}.json`;

export const exporter = (p: Progression, maintenant: Date) =>
  JSON.stringify(
    { format: FORMAT, version: VERSION, exporte: maintenant.toISOString(), etapes: Object.values(p.etapes), reponses: p.reponses },
    null,
    1,
  );

// Un fichier importé peut être abîmé ou modifié : on ne garde que ce que l'on reconnaît.
type Objet = Record<string, unknown>;
const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
const estId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v);
const estDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) && !Number.isNaN(Date.parse(v));
const estEntier = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const estTexte = (v: unknown): v is string => typeof v === 'string';

const garder = <T>(objet: unknown, lire: (v: unknown) => T | null): Record<string, T> =>
  Object.fromEntries(
    Object.entries(estObjet(objet) ? objet : {}).flatMap(([cle, v]) => {
      const lu = estId(cle) ? lire(v) : null;
      return lu === null ? [] : [[cle, lu]];
    }),
  );

function lireSuivi(v: unknown): SuiviExercice | null {
  if (!estObjet(v)) return null;
  return {
    reussi: estDate(v.reussi) ? v.reussi : null,
    indices: estEntier(v.indices) ? Math.min(v.indices, 3) : 0,
    solutionVue: v.solutionVue === true,
    ...(estDate(v.avant) && { avant: v.avant }),
  };
}

function lireEtape(v: unknown): ProgressionEtape[] {
  if (!estObjet(v) || !estId(v.id)) return [];
  return [
    {
      id: v.id,
      position: estEntier(v.position) ? v.position : 0,
      terminee: estDate(v.terminee) ? v.terminee : null,
      exercices: garder(v.exercices, lireSuivi),
      brouillons: garder(v.brouillons, (b) => (estTexte(b) ? b : null)),
      ...(v.parTest === true && { parTest: true }),
      ...(estDate(v.modifie) && { modifie: v.modifie }),
    },
  ];
}

function lireReponse(v: unknown): Reponse[] {
  if (!estObjet(v) || !estId(v.notion) || !estDate(v.le) || typeof v.juste !== 'boolean') return [];
  return [{ id: `${v.notion}|${v.le}`, notion: v.notion, le: v.le, juste: v.juste }];
}

export class FichierRefuse extends Error {}

export function lireFichier(texte: string): { exporte: string | null; progression: Progression } {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    throw new FichierRefuse('Ce fichier est illisible. Choisis le fichier .json créé par « Exporter ».');
  }
  if (!estObjet(brut) || brut.format !== FORMAT) {
    throw new FichierRefuse('Ce fichier ne vient pas de PyQuest. Choisis un fichier dont le nom commence par « pyquest-progression ».');
  }
  if (!estEntier(brut.version) || brut.version > VERSION) {
    throw new FichierRefuse('Ce fichier vient d’une version plus récente de PyQuest. Mets d’abord l’app à jour sur cet appareil.');
  }
  const liste = (v: unknown) => (Array.isArray(v) ? (v as unknown[]) : []);
  return {
    exporte: estDate(brut.exporte) ? brut.exporte : null,
    progression: {
      etapes: Object.fromEntries(liste(brut.etapes).flatMap(lireEtape).map((e) => [e.id, e])),
      reponses: liste(brut.reponses).flatMap(lireReponse),
    },
  };
}

const premiere = (...dates: (string | null | undefined)[]) => dates.filter((d) => d != null).sort()[0] ?? null;

const rang = (date: string | null) => (date ? Date.parse(date) : Number.MAX_SAFE_INTEGER);
/** Négatif si a est un meilleur suivi que b : plus de points, puis réussi plus tôt, puis avec moins d'aide. */
const comparer = (a: SuiviExercice, b: SuiviExercice) =>
  pointsExercice(b) - pointsExercice(a) ||
  rang(a.reussi) - rang(b.reussi) ||
  a.indices - b.indices ||
  Number(a.solutionVue) - Number(b.solutionVue);

function fusionnerSuivi(a: SuiviExercice, b: SuiviExercice): SuiviExercice {
  // Personne n'a réussi : l'aide déjà vue reste vue.
  const { avant: _, ...mieux } =
    a.reussi || b.reussi || a.avant || b.avant
      ? comparer(a, b) <= 0 ? a : b
      : { ...suiviVide, indices: Math.max(a.indices, b.indices), solutionVue: a.solutionVue || b.solutionVue };
  // Une réussite plus ancienne reste notée, même aidée : elle compte dans les jours actifs.
  const avant = premiere(a.avant, b.avant, a.reussi, b.reussi);
  return avant && avant < (mieux.reussi ?? '~') ? { ...mieux, avant } : mieux;
}

function fusionnerEtape(a: ProgressionEtape, b: ProgressionEtape): ProgressionEtape {
  const [vieille, recente] = (a.modifie ?? '') < (b.modifie ?? '') ? [a, b] : [b, a];
  const exercices: ProgressionEtape['exercices'] = {};
  for (const id of new Set([...Object.keys(a.exercices), ...Object.keys(b.exercices)])) {
    exercices[id] = fusionnerSuivi(a.exercices[id] ?? suiviVide, b.exercices[id] ?? suiviVide);
  }
  const suivieEnVrai = [a, b].some((e) => e.terminee && !e.parTest);
  return {
    id: a.id,
    position: recente.position,
    terminee: premiere(a.terminee, b.terminee),
    exercices,
    brouillons: { ...vieille.brouillons, ...recente.brouillons },
    ...((a.parTest || b.parTest) && !suivieEnVrai && { parTest: true }),
    ...(recente.modifie && { modifie: recente.modifie }),
  };
}

/** Réunit deux progressions sans jamais rien perdre : le plus avancé gagne, étape par étape. */
export function fusionner(ici: Progression, fichier: Progression): Progression {
  const etapes = { ...ici.etapes };
  for (const e of Object.values(fichier.etapes)) etapes[e.id] = etapes[e.id] ? fusionnerEtape(etapes[e.id]!, e) : e;
  const reponses = new Map([...ici.reponses, ...fichier.reponses].map((r) => [r.id, r]));
  return { etapes, reponses: [...reponses.values()].sort((a, b) => (a.id < b.id ? -1 : 1)) };
}
