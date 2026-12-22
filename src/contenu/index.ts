// Accès au contenu validé. Les leçons et les fiches sont chargées une par une.
import brutNotions from '../../contenu/notions.yaml';
import brutParcours from '../../contenu/parcours.yaml';
import brutSymboles from '../../contenu/symboles.yaml';
import type { Fiche, Lecon, Notions, Parcours, Symboles } from '../schemas/contenu.ts';

export const parcours = brutParcours as Parcours;
export const notions = brutNotions as Notions;
export const symboles = brutSymboles as Symboles;

const fichiers = import.meta.glob<{ default: unknown }>('../../contenu/monde-*/{lecons,fiches}/*.yaml');
const parId = new Map(Object.entries(fichiers).map(([chemin, charger]) => [/([^/]+)\.yaml$/.exec(chemin)![1]!, charger]));

export type Etape = Parcours['mondes'][number]['etapes'][number];
export const etapes = parcours.mondes.flatMap((m) => m.etapes.map((e) => ({ ...e, monde: m.numero })));
export const estEcrite = (id: string) => parId.has(id);
export const trouverEtape = (id: string) => etapes.find((e) => e.id === id);
export const lienVers = (e: Etape) => `#/${e.type}/${e.id}`;

async function charger(id: string) {
  const f = parId.get(id);
  if (!f) throw new Error(`Contenu absent : ${id}`);
  return (await f()).default;
}
export const chargerLecon = (id: string) => charger(id) as Promise<Lecon>;
export const chargerFiche = (id: string) => charger(id) as Promise<Fiche>;
