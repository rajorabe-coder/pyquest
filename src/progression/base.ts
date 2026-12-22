// Progression gardée sur l'appareil, dans IndexedDB. Rien n'est envoyé ailleurs.
import { openDB, type DBSchema } from 'idb';

export interface ProgressionEtape {
  id: string;
  /** Position atteinte dans la leçon ou la fiche. */
  position: number;
  terminee: string | null;
  exercices: Record<string, { reussi: string | null; indices: number; solutionVue: boolean }>;
  brouillons: Record<string, string>;
}

interface Base extends DBSchema {
  etapes: { key: string; value: ProgressionEtape };
  reglages: { key: string; value: string };
}

// Pour changer le format : augmenter VERSION et ajouter un cas, sans toucher aux précédents.
const VERSION = 1;
const base = openDB<Base>('pyquest', VERSION, {
  upgrade(db, ancienne) {
    if (ancienne < 1) {
      db.createObjectStore('etapes', { keyPath: 'id' });
      db.createObjectStore('reglages');
    }
  },
});

export const etapeVide = (id: string): ProgressionEtape => ({
  id,
  position: 0,
  terminee: null,
  exercices: {},
  brouillons: {},
});

export const lireEtape = async (id: string) => (await (await base).get('etapes', id)) ?? etapeVide(id);
export const lireEtapes = async () => (await base).getAll('etapes');
export const ecrireEtape = async (e: ProgressionEtape) => void (await (await base).put('etapes', e));
export const lireReglage = async (cle: string) => (await base).get('reglages', cle);
export const ecrireReglage = async (cle: string, valeur: string) => void (await (await base).put('reglages', valeur, cle));
export async function toutEffacer() {
  const db = await base;
  await Promise.all([db.clear('etapes'), db.clear('reglages')]);
}
