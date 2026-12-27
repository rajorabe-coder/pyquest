// Lit et valide tout le dossier contenu/ pour les tests.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import {
  schemaBadges,
  schemaBoss,
  schemaFiche,
  schemaLecon,
  schemaNotebook,
  schemaNotions,
  schemaParcours,
  schemaSymboles,
  type Boss,
  type Fiche,
  type Lecon,
  type Notebook,
} from '../../src/schemas/contenu.ts';

const DOSSIER = path.resolve(import.meta.dirname, '../../contenu');
const lire = (chemin: string) => parse(readFileSync(path.join(DOSSIER, chemin), 'utf8'));

export const parcours = schemaParcours.parse(lire('parcours.yaml'));
export const notions = schemaNotions.parse(lire('notions.yaml'));
export const symboles = schemaSymboles.parse(lire('symboles.yaml'));
export const badges = schemaBadges.parse(lire('badges.yaml'));

function tous(motif: RegExp) {
  return readdirSync(DOSSIER, { recursive: true, encoding: 'utf8' })
    .filter((f) => motif.test(f))
    .sort()
    .map((f) => ({ fichier: f, monde: Number(/^monde-(\d)/.exec(f)?.[1]), brut: lire(f) }));
}

export const lecons: { fichier: string; monde: number; lecon: Lecon }[] = tous(/\/lecons\/.+\.yaml$/).map(
  ({ fichier, monde, brut }) => ({ fichier, monde, lecon: schemaLecon.parse(brut) }),
);
export const fiches: { fichier: string; monde: number; fiche: Fiche }[] = tous(/\/fiches\/.+\.yaml$/).map(
  ({ fichier, monde, brut }) => ({ fichier, monde, fiche: schemaFiche.parse(brut) }),
);
export const lesBoss: { fichier: string; monde: number; boss: Boss }[] = tous(/\/boss\.yaml$/).map(
  ({ fichier, monde, brut }) => ({ fichier, monde, boss: schemaBoss.parse(brut) }),
);

export const notebooks: { fichier: string; monde: number; notebook: Notebook }[] = tous(/\/notebooks\/.+\.yaml$/).map(
  ({ fichier, monde, brut }) => ({ fichier, monde, notebook: schemaNotebook.parse(brut) }),
);

/** Toutes les étapes, dans l'ordre du parcours. */
export const etapes = parcours.mondes.flatMap((m) => m.etapes.map((e) => ({ ...e, monde: m.numero })));
export const rang = new Map(etapes.map((e, i) => [e.id, i]));
