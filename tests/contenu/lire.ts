// Lit et valide tout le dossier contenu/ pour les tests.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import {
  schemaFiche,
  schemaLecon,
  schemaNotions,
  schemaParcours,
  schemaSymboles,
  type Fiche,
  type Lecon,
} from '../../src/schemas/contenu.ts';

const DOSSIER = path.resolve(import.meta.dirname, '../../contenu');
const lire = (chemin: string) => parse(readFileSync(path.join(DOSSIER, chemin), 'utf8'));

export const parcours = schemaParcours.parse(lire('parcours.yaml'));
export const notions = schemaNotions.parse(lire('notions.yaml'));
export const symboles = schemaSymboles.parse(lire('symboles.yaml'));

function tous(type: 'lecons' | 'fiches') {
  return readdirSync(DOSSIER, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.includes(`/${type}/`) && f.endsWith('.yaml'))
    .map((f) => ({ fichier: f, monde: Number(/^monde-(\d)/.exec(f)?.[1]), brut: lire(f) }));
}

export const lecons: { fichier: string; monde: number; lecon: Lecon }[] = tous('lecons').map(
  ({ fichier, monde, brut }) => ({ fichier, monde, lecon: schemaLecon.parse(brut) }),
);
export const fiches: { fichier: string; monde: number; fiche: Fiche }[] = tous('fiches').map(
  ({ fichier, monde, brut }) => ({ fichier, monde, fiche: schemaFiche.parse(brut) }),
);

/** Toutes les étapes, dans l'ordre du parcours. */
export const etapes = parcours.mondes.flatMap((m) => m.etapes.map((e) => ({ ...e, monde: m.numero })));
export const rang = new Map(etapes.map((e, i) => [e.id, i]));
