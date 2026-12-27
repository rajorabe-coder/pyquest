// Accès au contenu validé. Les leçons et les fiches sont chargées une par une.
import brutBadges from '../../contenu/badges.yaml';
import brutNotions from '../../contenu/notions.yaml';
import brutParcours from '../../contenu/parcours.yaml';
import brutSymboles from '../../contenu/symboles.yaml';
import type { QuestionNotion } from '../progression/positionnement.ts';
import type { Badges, Boss, Fiche, Lecon, Notebook, Notions, Parcours, Symboles } from '../schemas/contenu.ts';

export const badges = brutBadges as Badges;
export const parcours = brutParcours as Parcours;
export const notions = brutNotions as Notions;
export const symboles = brutSymboles as Symboles;

const fichiers = import.meta.glob<{ default: unknown }>([
  '../../contenu/monde-*/{lecons,fiches,notebooks}/*.yaml',
  '../../contenu/monde-*/boss.yaml',
]);
/** monde-1/lecons/1-02.yaml donne 1-02, monde-1/boss.yaml donne boss-1. */
const identifiant = (chemin: string) =>
  chemin.replace(/^.*monde-(\d)\/boss\.yaml$/, 'boss-$1').replace(/^.*\/([^/]+)\.yaml$/, '$1');
const parId = new Map(Object.entries(fichiers).map(([chemin, charger]) => [identifiant(chemin), charger]));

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
/** Toutes les fiches écrites, dans l'ordre du parcours. */
export const chargerFiches = () => Promise.all(etapesEcrites.filter((e) => e.type === 'fiche').map((e) => chargerFiche(e.id)));
export const chargerBoss = (id: string) => charger(id) as Promise<Boss>;
export const chargerNotebook = (id: string) => charger(id) as Promise<Notebook>;
/** Questions de révision d'une leçon, d'une fiche ou d'un notebook. */
export async function chargerQuestions(id: string): Promise<QuestionNotion[]> {
  const contenu = (await charger(id)) as Lecon | Fiche | Notebook;
  const bibliotheques = 'bibliotheques' in contenu ? contenu.bibliotheques : [];
  return contenu.revision.map((q) => ({ ...q, bibliotheques }));
}

/** Les étapes qui enseignent quelque chose et qui sont écrites. */
export const etapesEcrites = etapes.filter((e) => estEcrite(e.id));
export const etapeDe = new Map(etapes.flatMap((e) => e.enseigne.map((n) => [n, e])));
