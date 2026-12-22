// Petites phrases partagées par les écrans de progression.
import { ecartJours, jour } from '../progression/regles.ts';

export const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

/** « aujourd'hui », « demain » ou « dans 5 jours, le 29 décembre ». */
export function quand(echeance: string, maintenant: Date) {
  const n = ecartJours(jour(maintenant), echeance);
  if (n <= 0) return 'aujourd’hui';
  if (n === 1) return 'demain';
  const [a, m, d] = echeance.split('-').map(Number);
  const date = new Date(a!, m! - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return `dans ${n} jours, le ${date.replace(/^1 /, '1er ')}`;
}
