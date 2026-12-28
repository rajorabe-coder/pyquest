// Règles de validation du contenu. Utilisées à la construction de l'app et par les tests :
// un fichier de contenu qui ne les respecte pas bloque la publication.
import { z } from 'zod';
import { GRAPHIQUES, type NomGraphique } from '../graphiques/index.ts';

const texte = z.string().trim().min(1);
const identifiant = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'minuscules, chiffres et tirets seulement');

export const BIBLIOTHEQUES = ['numpy', 'pandas', 'matplotlib', 'scikit-learn'] as const;

const indices = z.array(texte).length(3, 'il faut exactement 3 indices, du plus vague au plus précis');

const question = z
  .strictObject({
    question: texte,
    code: texte.optional(),
    choix: z.array(texte).min(2).max(5),
    bonne: z.int().min(0),
    explication: texte,
  })
  .refine((q) => q.bonne < q.choix.length, 'bonne doit être la position d’un choix (0 pour le premier)')
  .refine((q) => new Set(q.choix).size === q.choix.length, 'deux choix sont identiques');

const test = z.strictObject({ verifie: texte, code: texte, aide: texte });

const exerciceCode = z.strictObject({
  id: identifiant,
  type: z.enum(['completer', 'bug', 'libre']),
  titre: texte,
  consigne: texte,
  depart: texte,
  solution: texte,
  explication: texte,
  indices,
  tests: z.array(test).min(1),
});

/** Lignes données dans le désordre. « lignes » est la bonne réponse ; tout autre ordre qui passe les tests est accepté. */
const exerciceOrdre = z.strictObject({
  id: identifiant,
  type: z.literal('ordre'),
  titre: texte,
  consigne: texte,
  lignes: z.array(z.string().min(1)).min(3).max(9),
  explication: texte,
  indices,
  tests: z.array(test).min(1),
});

/** Fichiers fournis au programme, par exemple un petit CSV fictif. */
const fichiers = z.record(z.string().regex(/^[a-z0-9_-]+\.(csv|txt)$/), z.string().min(1).max(4000)).default({});

const revision = z
  .array(question.safeExtend({ notion: identifiant, verification: z.string().min(1).optional() }))
  .min(1);

export const schemaLecon = z.strictObject({
  id: identifiant,
  prerequis: z.array(identifiant),
  duree_min: z.int().min(5).max(10),
  bibliotheques: z.array(z.enum(BIBLIOTHEQUES)).default([]),
  fichiers,
  situation: texte,
  exemple: z.strictObject({ intro: texte, code: texte, a_essayer: texte }),
  prediction: question.refine((q) => q.code, 'une prédiction porte toujours sur un code'),
  exercices: z.array(z.union([exerciceCode, exerciceOrdre])).min(2).max(3),
  resume: z.array(texte).length(3, 'le résumé fait exactement 3 lignes'),
  revision,
});

/** Projet de fin de monde : un seul programme, construit étape par étape. */
export const schemaBoss = z.strictObject({
  id: identifiant,
  prerequis: z.array(identifiant),
  duree_min: z.int().min(20).max(90),
  bibliotheques: z.array(z.enum(BIBLIOTHEQUES)).default([]),
  fichiers,
  mission: texte,
  exercices: z.array(exerciceCode).min(3).max(8),
  bilan: texte,
  resume: z.array(texte).length(3, 'le résumé fait exactement 3 lignes'),
});

const verification = texte.describe('expression Python qui doit valoir True');

const formule = z.strictObject({ nom: texte.max(48), latex: texte, lecture: texte, symboles: z.array(identifiant).min(1) });

const calcul = z.strictObject({
  intro: texte,
  etapes: z.array(z.strictObject({ latex: texte, note: texte.optional(), verification })).min(2),
});

const exerciceNumerique = z.strictObject({
  id: identifiant,
  type: z.literal('numerique'),
  titre: texte,
  consigne: texte,
  reponse: z.number().min(0, 'le clavier à chiffres de l’iPhone n’a pas de signe moins'),
  tolerance: z.number().min(0).default(0),
  verification,
  indices,
  explication: texte,
});

const exerciceChoix = question.safeExtend({
  id: identifiant,
  type: z.enum(['lecture', 'dimensions', 'erreur']),
  titre: texte,
  verification: verification.optional(),
  indices,
});

export const schemaFiche = z.strictObject({
  id: identifiant,
  prerequis: z.array(identifiant),
  duree_min: z.int().min(5).max(10),
  bibliotheques: z.array(z.enum(BIBLIOTHEQUES)).default([]),
  intuition: texte,
  formules: z.array(formule).min(1),
  calculs: z.array(calcul).min(1),
  python: z.strictObject({ intro: texte, code: texte, sortie: texte, remarque: texte.optional() }),
  graphique: z
    .discriminatedUnion('type', [
      z.strictObject({
        type: z.literal('somme'),
        consigne: texte,
        etiquettes: z.array(texte).min(2),
        valeurs: z.array(z.number().min(0)).min(2),
        unite: texte,
      }),
      z.strictObject({ type: z.enum(Object.keys(GRAPHIQUES) as [NomGraphique, ...NomGraphique[]]), consigne: texte }),
    ])
    .optional(),
  utilite: z.array(z.strictObject({ vers: identifiant, pourquoi: texte })).min(1),
  hypotheses: z.array(texte).min(1),
  exercices: z.array(z.union([exerciceNumerique, exerciceChoix, exerciceCode])).min(2).max(4),
  resume: z.array(texte).length(3, 'le résumé fait exactement 3 lignes'),
  revision,
  approfondir: z
    .array(z.strictObject({ titre: texte, intro: texte, etapes: calcul.shape.etapes, conclusion: texte }))
    .default([]),
});

/** Bibliothèques qu'un notebook peut demander. Elles s'installent sur le Mac ou dans Fabric, jamais dans l'app. */
export const PAQUETS = ['torch', 'transformers', 'numpy', 'pandas', 'matplotlib', 'scikit-learn'] as const;

const cellule = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('texte'), texte }),
  // « attendu » : contrôle lancé par les tests après cette cellule. Il prouve les nombres cités dans le texte, et ne va pas dans le notebook.
  z.strictObject({ type: z.literal('code'), code: texte, attendu: texte.optional() }),
  z.strictObject({
    type: z.literal('exercice'),
    id: identifiant,
    titre: texte,
    consigne: texte,
    depart: texte,
    solution: texte,
    controle: texte,
    explication: texte,
    indices,
  }),
]);

/** Notebook à ouvrir sur le Mac ou dans Fabric. L'app le montre, le donne, et pose les questions qui rapportent des points. */
export const schemaNotebook = z.strictObject({
  id: identifiant,
  prerequis: z.array(identifiant),
  duree_min: z.int().min(20).max(90),
  paquets: z.array(z.enum(PAQUETS)).min(1),
  /** Modèles déjà entraînés que le notebook télécharge au premier lancement. */
  modeles: z.array(z.strictObject({ nom: texte, taille: texte, role: texte })).default([]),
  but: texte,
  parties: z.array(z.strictObject({ titre: texte, cellules: z.array(cellule).min(1) })).min(2),
  exercices: z.array(z.union([exerciceNumerique, exerciceChoix])).min(2).max(4),
  resume: z.array(texte).length(3, 'le résumé fait exactement 3 lignes'),
  revision,
});

export const schemaParcours = z.strictObject({
  mondes: z
    .array(
      z.strictObject({
        numero: z.int().min(1).max(6),
        titre: texte,
        promesse: texte,
        etapes: z.array(
          z.strictObject({
            id: identifiant,
            type: z.enum(['lecon', 'fiche', 'notebook', 'boss']),
            titre: texte,
            enseigne: z.array(identifiant).default([]),
          }),
        ),
      }),
    )
    .length(6),
});

export const schemaNotions = z.record(
  identifiant,
  z.strictObject({ nom: texte, domaine: z.enum(['python', 'maths', 'ia']), python: z.array(texte).default([]) }),
);

/** Badges : chacun correspond à une compétence, donc à des notions ou à un projet boss. */
export const schemaBadges = z.array(
  z
    .strictObject({
      id: identifiant,
      nom: texte,
      competence: texte,
      notions: z.array(identifiant).default([]),
      boss: identifiant.optional(),
    })
    .refine((b) => (b.notions.length > 0) !== Boolean(b.boss), 'un badge demande des notions ou un boss, pas les deux'),
);

export const schemaSymboles = z.record(
  identifiant,
  z.strictObject({ latex: texte, nom: texte, lecture: texte, definition: texte, fiche: identifiant }),
);

export type Lecon = z.output<typeof schemaLecon>;
export type Boss = z.output<typeof schemaBoss>;
export type Badges = z.output<typeof schemaBadges>;
export type Fiche = z.output<typeof schemaFiche>;
export type Notebook = z.output<typeof schemaNotebook>;
export type Parcours = z.output<typeof schemaParcours>;
export type Notions = z.output<typeof schemaNotions>;
export type Symboles = z.output<typeof schemaSymboles>;
export type Question = z.output<typeof question>;
export type ExerciceCode = z.output<typeof exerciceCode>;
export type ExerciceOrdre = z.output<typeof exerciceOrdre>;
export type ExerciceNumerique = z.output<typeof exerciceNumerique>;
export type ExerciceChoix = z.output<typeof exerciceChoix>;
export type Calcul = z.output<typeof calcul>;
export type GraphiqueSomme = Extract<Fiche['graphique'], { type: 'somme' }>;

/** Choisit la règle qui correspond à l'emplacement d'un fichier de contenu. */
export function schemaPour(chemin: string) {
  if (chemin.endsWith('/parcours.yaml')) return schemaParcours;
  if (chemin.endsWith('/notions.yaml')) return schemaNotions;
  if (chemin.endsWith('/symboles.yaml')) return schemaSymboles;
  if (chemin.endsWith('/badges.yaml')) return schemaBadges;
  if (chemin.endsWith('/boss.yaml')) return schemaBoss;
  if (chemin.includes('/lecons/')) return schemaLecon;
  if (chemin.includes('/fiches/')) return schemaFiche;
  if (chemin.includes('/notebooks/')) return schemaNotebook;
  throw new Error(`Emplacement de contenu inconnu : ${chemin}`);
}
