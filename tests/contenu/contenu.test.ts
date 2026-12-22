import { beforeAll, describe, expect, it } from 'vitest';
import type { ExerciceCode } from '../../src/schemas/contenu.ts';
import { etapes, fiches, lecons, notions, parcours, rang, symboles } from './lire.ts';
import { demarrer } from './python.ts';

let python: Awaited<ReturnType<typeof demarrer>>;
beforeAll(async () => {
  python = await demarrer();
}, 60_000);

const estCode = (e: { type: string }): e is ExerciceCode => ['completer', 'bug', 'libre'].includes(e.type);

/** Éléments de Python autorisés à une étape : ceux des étapes précédentes et les siens. */
function autorises(id: string) {
  const limite = rang.get(id)!;
  return new Set(
    etapes.slice(0, limite + 1).flatMap((e) => e.enseigne.flatMap((n) => notions[n]?.python ?? [])),
  );
}
function nonEnseignes(id: string, code: string) {
  const permis = autorises(id);
  return python.elements(code).filter((e) => !permis.has(e));
}

function verifierExerciceCode(id: string, exercice: ExerciceCode) {
  const solution = python.executer(exercice.solution, exercice.tests);
  expect(solution.erreur, 'la solution ne doit pas lever d’erreur').toBeNull();
  exercice.tests.forEach((t, i) => expect(solution.tests[i], `solution, test « ${t.verifie} »`).toBe(true));
  const depart = python.executer(exercice.depart, exercice.tests);
  expect(depart.tests.every(Boolean), 'le code de départ doit échouer').toBe(false);
  expect(nonEnseignes(id, exercice.solution), 'éléments pas encore enseignés').toEqual([]);
}

describe('parcours', () => {
  it('n’a que des identifiants uniques', () => {
    expect(rang.size).toBe(etapes.length);
  });
  it('compte 56 leçons, 42 fiches et 6 notebooks', () => {
    const compte = (type: string) => etapes.filter((e) => e.type === type).length;
    expect([compte('lecon'), compte('fiche'), compte('notebook')]).toEqual([56, 42, 6]);
  });
  it('n’introduit chaque notion qu’une fois, et toutes existent', () => {
    const enseignees = etapes.flatMap((e) => e.enseigne);
    expect(new Set(enseignees).size).toBe(enseignees.length);
    expect(enseignees.filter((n) => !(n in notions))).toEqual([]);
  });
  it('range chaque fichier de contenu dans le bon monde', () => {
    for (const { fichier, monde, id, type } of [
      ...lecons.map((l) => ({ ...l, id: l.lecon.id, type: 'lecon' })),
      ...fiches.map((f) => ({ ...f, id: f.fiche.id, type: 'fiche' })),
    ]) {
      const etape = etapes.find((e) => e.id === id);
      expect(etape, `${fichier} absent de parcours.yaml`).toBeDefined();
      expect([etape!.monde, etape!.type], fichier).toEqual([monde, type]);
      expect(fichier.endsWith(`/${id}.yaml`), `${fichier} doit porter le nom ${id}.yaml`).toBe(true);
    }
  });
  it('a six mondes numérotés dans l’ordre', () => {
    expect(parcours.mondes.map((m) => m.numero)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('symboles', () => {
  it('sont tous rattachés à une fiche du parcours', () => {
    for (const [id, s] of Object.entries(symboles)) {
      expect(etapes.some((e) => e.id === s.fiche && e.type === 'fiche'), id).toBe(true);
    }
  });
});

const prerequisAvant = (id: string, prerequis: string[]) =>
  prerequis.filter((p) => !(rang.has(p) && rang.get(p)! < rang.get(id)!));

describe.each(lecons)('leçon $lecon.id', ({ lecon }) => {
  it('a ses prérequis plus tôt dans le parcours', () => {
    expect(prerequisAvant(lecon.id, lecon.prerequis)).toEqual([]);
  });
  it('a un exemple qui s’exécute, avec des éléments déjà enseignés', async () => {
    if (lecon.bibliotheques.length) await python.charger([...lecon.bibliotheques]);
    const r = python.executer(lecon.exemple.code);
    expect(r.erreur).toBeNull();
    expect(r.sortie).not.toBe('');
    expect(nonEnseignes(lecon.id, lecon.exemple.code)).toEqual([]);
  });
  it('a une prédiction égale à la vraie sortie', () => {
    const { code, choix, bonne } = lecon.prediction;
    expect(python.executer(code!).sortie.trim()).toBe(choix[bonne]);
    expect(nonEnseignes(lecon.id, code!)).toEqual([]);
  });
  it.each(lecon.exercices)('exercice $id : la solution passe, le départ échoue', (exercice) => {
    verifierExerciceCode(lecon.id, exercice);
  });
  it('a une question de révision juste pour chaque notion enseignée', () => {
    const enseigne = etapes.find((e) => e.id === lecon.id)!.enseigne;
    expect(new Set(lecon.revision.map((q) => q.notion))).toEqual(new Set(enseigne));
    for (const q of lecon.revision) {
      if (!q.code) continue;
      const r = python.executer(q.code);
      const attendu = r.erreur ? 'une erreur' : r.sortie.trim();
      expect(attendu, q.question).toBe(q.choix[q.bonne]);
    }
  });
});

const REPERE = /\\sym\{([a-z0-9-]+)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g;

describe.each(fiches)('fiche $fiche.id', ({ fiche }) => {
  it('a ses prérequis plus tôt dans le parcours', () => {
    expect(prerequisAvant(fiche.id, fiche.prerequis)).toEqual([]);
  });
  it('ne contient aucun symbole sans définition dans ses formules', () => {
    for (const f of fiche.formules) {
      const utilises = [...f.latex.matchAll(REPERE)].map((m) => m[1]!);
      expect(new Set(utilises), f.latex).toEqual(new Set(f.symboles));
      const reste = f.latex.replace(REPERE, '').replace(/\\(times|cdot|frac|left|right|text|,|;|quad)/g, '');
      expect(reste.match(/[a-zA-Z\\]+/g) ?? [], `lettres sans définition dans ${f.latex}`).toEqual([]);
    }
  });
  it('n’utilise que des symboles déjà enseignés', () => {
    const tout = JSON.stringify(fiche).replaceAll('\\\\', '\\');
    for (const [, id] of tout.matchAll(REPERE)) {
      expect(symboles[id!], `symbole ${id} absent du glossaire`).toBeDefined();
      expect(rang.get(symboles[id!]!.fiche)!, id).toBeLessThanOrEqual(rang.get(fiche.id)!);
    }
  });
  it('a des calculs vérifiés par Python', () => {
    const etapesCalcul = [...fiche.calculs, ...fiche.approfondir].flatMap((c) => c.etapes);
    for (const e of etapesCalcul) expect(python.evaluer(e.verification), e.latex).toBe(true);
  });
  it('a un code Python qui retrouve le calcul à la main', () => {
    const r = python.executer(fiche.python.code);
    expect(r.erreur).toBeNull();
    expect(r.sortie.trim()).toBe(fiche.python.sortie.trim());
    expect(nonEnseignes(fiche.id, fiche.python.code)).toEqual([]);
  });
  it('mène à des étapes qui existent', () => {
    expect(fiche.utilite.filter((u) => !rang.has(u.vers))).toEqual([]);
  });
  it.each(fiche.exercices)('exercice $id', (exercice) => {
    if (estCode(exercice)) {
      verifierExerciceCode(fiche.id, exercice);
    } else {
      if (exercice.verification) expect(python.evaluer(exercice.verification)).toBe(true);
      if (exercice.type === 'numerique') {
        expect(exercice.verification, 'la vérification doit contenir la réponse').toContain(String(exercice.reponse));
      }
    }
  });
});
