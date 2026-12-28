import { beforeAll, describe, expect, it } from 'vitest';
import { melanger, melangerChoix } from '../../src/contenu/melange.ts';
import { enIpynb } from '../../src/contenu/notebook.ts';
import type { ExerciceCode, ExerciceOrdre } from '../../src/schemas/contenu.ts';
import { badges, etapes, fiches, lecons, lesBoss, notebooks, notions, parcours, rang, symboles } from './lire.ts';
import { demarrer } from './python.ts';

let python: Awaited<ReturnType<typeof demarrer>>;
beforeAll(async () => {
  python = await demarrer();
  await python.charger(['numpy']);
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

/** Une bibliothèque utilisée sans être annoncée ne serait pas chargée dans l'app. */
const PAQUETS: Record<string, string> = { numpy: 'numpy', pandas: 'pandas', matplotlib: 'matplotlib', sklearn: 'scikit-learn' };
function nonAnnoncees(codes: (string | undefined)[], bibliotheques: string[]) {
  const importees = codes.flatMap((c) => [...(c ?? '').matchAll(/^\s*(?:import|from)\s+(\w+)/gm)].map((m) => PAQUETS[m[1]!]));
  return importees.filter((p) => p && !bibliotheques.includes(p));
}

type Fichiers = Record<string, string>;

/** La solution doit rester loin des 10 secondes, car un iPhone est plus lent que cette machine. */
const DUREE_MAX = 3000;

function verifierExerciceCode(id: string, exercice: ExerciceCode, fichiers: Fichiers = {}) {
  const debut = performance.now();
  const solution = python.executer(exercice.solution, exercice.tests, fichiers);
  expect(performance.now() - debut, 'durée de la solution').toBeLessThan(DUREE_MAX);
  expect(solution.erreur, 'la solution ne doit pas lever d’erreur').toBeNull();
  exercice.tests.forEach((t, i) => expect(solution.tests[i], `solution, test « ${t.verifie} »`).toBe(true));
  const depart = python.executer(exercice.depart, exercice.tests, fichiers);
  expect(depart.tests.every(Boolean), 'le code de départ doit échouer').toBe(false);
  expect(nonEnseignes(id, exercice.solution), 'éléments pas encore enseignés').toEqual([]);
}

function verifierExerciceOrdre(id: string, exercice: ExerciceOrdre, fichiers: Fichiers) {
  const { lignes, tests } = exercice;
  const bon = python.executer(lignes.join('\n'), tests, fichiers);
  expect(bon.erreur, 'le bon ordre ne doit pas lever d’erreur').toBeNull();
  tests.forEach((t, i) => expect(bon.tests[i], `bon ordre, test « ${t.verifie} »`).toBe(true));
  const melange = melanger(exercice.id, lignes.length).map((i) => lignes[i]);
  const desordre = python.executer(melange.join('\n'), tests, fichiers);
  expect(desordre.tests.every(Boolean), 'les lignes mélangées doivent échouer').toBe(false);
  expect(nonEnseignes(id, lignes.join('\n')), 'éléments pas encore enseignés').toEqual([]);
}

/** Chaque notion enseignée a ses questions, et chaque réponse est vérifiée en lançant le code. */
/** Les réponses sont mélangées à l'écran : une explication ne peut pas dire « la deuxième réponse ». */
function sansPlaceDeReponse(q: { explication: string }) {
  expect(q.explication).not.toMatch(/(premi|deuxi|second|troisi|quatri|derni)\S+ (réponse|choix|proposition)/i);
}

function verifierRevision(id: string, revision: (typeof lecons)[number]['lecon']['revision']) {
  const enseigne = etapes.find((e) => e.id === id)!.enseigne;
  for (const n of enseigne) {
    expect(revision.filter((q) => q.notion === n).length, `questions sur ${n}`).toBeGreaterThanOrEqual(2);
  }
  expect(revision.filter((q) => !enseigne.includes(q.notion))).toEqual([]);
  for (const q of revision) {
    sansPlaceDeReponse(q);
    if (q.verification) expect(python.evaluer(q.verification), q.question).toBe(true);
    if (!q.code) continue;
    const r = python.executer(q.code);
    const attendu = r.erreur ? 'une erreur' : r.sortie.trim();
    expect(attendu, q.question).toBe(q.choix[q.bonne]);
    // Un code qui plante exprès peut citer un attribut qui n'existe pas.
    const inconnus = nonEnseignes(id, q.code).filter((e) => !(r.erreur && e.startsWith('Attribut:')));
    expect(inconnus, `${q.question} : éléments pas encore enseignés`).toEqual([]);
  }
}

function verifierExerciceReponse(exercice: Exclude<(typeof fiches)[number]['fiche']['exercices'][number], ExerciceCode>) {
  if (exercice.type === 'numerique') {
    expect(exercice.verification, 'la vérification doit contenir la réponse').toContain(String(exercice.reponse));
  } else sansPlaceDeReponse(exercice);
  if (exercice.verification) expect(python.evaluer(exercice.verification)).toBe(true);
}

describe('parcours', () => {
  it('n’a que des identifiants uniques', () => {
    expect(rang.size).toBe(etapes.length);
  });
  it('compte 56 leçons, 42 fiches, 6 notebooks et 6 boss', () => {
    const compte = (type: string) => etapes.filter((e) => e.type === type).length;
    expect([compte('lecon'), compte('fiche'), compte('notebook'), compte('boss')]).toEqual([56, 42, 6, 6]);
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
      ...notebooks.map((n) => ({ ...n, id: n.notebook.id, type: 'notebook' })),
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

describe('réponses mélangées', () => {
  it('garde chaque réponse une seule fois et change l’ordre', () => {
    const choix = ['a', 'b', 'c', 'd'];
    const ordres = Array.from({ length: 200 }, () => melangerChoix(choix));
    for (const o of ordres) expect(o.toSorted()).toEqual([0, 1, 2, 3]);
    // Chaque réponse passe par chaque place.
    for (const place of [0, 1, 2, 3]) expect(new Set(ordres.map((o) => o[place])).size).toBe(4);
  });
  it('laisse les numéros de ligne dans l’ordre', () => {
    expect(melangerChoix(['Ligne 1', 'Ligne 2', 'Ligne 3'], () => 0)).toEqual([0, 1, 2]);
  });
});

describe('badges', () => {
  it('reposent sur des notions ou des boss du parcours', () => {
    const enseignees = new Set(etapes.flatMap((e) => e.enseigne));
    for (const b of badges) {
      expect(b.notions.filter((n) => !enseignees.has(n)), b.id).toEqual([]);
      if (b.boss) expect(etapes.find((e) => e.id === b.boss)?.type, b.id).toBe('boss');
    }
  });
  it('couvrent toutes les notions des étapes écrites, une seule fois', () => {
    const ecrites = new Set([...lecons.map((l) => l.lecon.id), ...fiches.map((f) => f.fiche.id), ...notebooks.map((n) => n.notebook.id)]);
    const attendues = etapes.filter((e) => ecrites.has(e.id)).flatMap((e) => e.enseigne);
    expect(badges.flatMap((b) => b.notions).sort()).toEqual(attendues.sort());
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
  it('annonce les bibliothèques qu’elle utilise', () => {
    const codes = [lecon.exemple.code, lecon.prediction.code, ...lecon.exercices.map((e) => (e.type === 'ordre' ? e.lignes.join('\n') : e.solution)), ...lecon.revision.map((q) => q.code)];
    expect(nonAnnoncees(codes, lecon.bibliotheques)).toEqual([]);
  });
  beforeAll(() => python.charger(lecon.bibliotheques), 60_000);
  it('a ses prérequis plus tôt dans le parcours', () => {
    expect(prerequisAvant(lecon.id, lecon.prerequis)).toEqual([]);
  });
  it('a un exemple qui s’exécute, avec des éléments déjà enseignés', () => {
    const r = python.executer(lecon.exemple.code, [], lecon.fichiers);
    expect(r.erreur).toBeNull();
    expect(r.sortie + r.images.join('')).not.toBe('');
    expect(r.sortie, 'un avertissement s’affiche à la place du résultat').not.toMatch(/Warning/);
    expect(nonEnseignes(lecon.id, lecon.exemple.code)).toEqual([]);
  });
  it('a une prédiction égale à la vraie sortie', () => {
    sansPlaceDeReponse(lecon.prediction);
    const { code, choix, bonne } = lecon.prediction;
    expect(python.executer(code!).sortie.trim()).toBe(choix[bonne]);
    expect(nonEnseignes(lecon.id, code!)).toEqual([]);
  });
  it.each(lecon.exercices)('exercice $id : la solution passe, le départ échoue', (exercice) => {
    if (exercice.type === 'ordre') verifierExerciceOrdre(lecon.id, exercice, lecon.fichiers);
    else verifierExerciceCode(lecon.id, exercice, lecon.fichiers);
  });
  it('a des exercices aux identifiants uniques', () => {
    expect(new Set(lecon.exercices.map((e) => e.id)).size).toBe(lecon.exercices.length);
  });
  it('a au moins deux questions de révision justes par notion', () => verifierRevision(lecon.id, lecon.revision));
});

describe('liens entre la théorie et la pratique', () => {
  const ecrites = new Map([...lecons.map((l) => l.lecon), ...fiches.map((f) => f.fiche), ...notebooks.map((n) => n.notebook), ...lesBoss.map((b) => b.boss)].map((e) => [e.id, e.prerequis]));
  it.each(fiches)('$fiche.id : chaque étape annoncée dans « à quoi ça sert » la cite dans ses prérequis', ({ fiche }) => {
    expect(fiche.utilite.map((u) => u.vers).filter((v) => ecrites.has(v) && !ecrites.get(v)!.includes(fiche.id))).toEqual([]);
  });
  // À partir du Monde 4, chaque algorithme est relié à sa fiche, dans les deux sens.
  const suites = lecons.map((l) => l.lecon).filter((l) => Number(l.id[0]) >= 4);
  it.each(suites)('leçon $id : ses fiches du même monde mènent à elle', ({ id, prerequis }) => {
    const siennes = fiches.map((f) => f.fiche).filter((f) => prerequis.includes(f.id) && f.id.startsWith(`t${id[0]}-`));
    expect(siennes.filter((f) => !f.utilite.some((u) => u.vers === id)).map((f) => f.id)).toEqual([]);
  });
});

describe.each(lesBoss)('boss $boss.id', ({ boss, monde }) => {
  beforeAll(() => python.charger(boss.bibliotheques), 60_000);
  it('termine son monde', () => {
    expect(boss.id).toBe(`boss-${monde}`);
    expect(parcours.mondes[monde - 1]!.etapes.at(-1)!.id).toBe(boss.id);
    expect(prerequisAvant(boss.id, boss.prerequis)).toEqual([]);
  });
  it.each(boss.exercices)('étape $id : la solution passe, le départ échoue', (exercice) => {
    verifierExerciceCode(boss.id, exercice, boss.fichiers);
  });
});

it('le bilan du boss 5 compare honnêtement le réseau à une forêt', () => {
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-5')!;
  expect(boss.bilan).toContain('avec 200 arbres et les mêmes données, obtient 1 920 euros sur le printemps, contre 2 100');
  const seuil = boss.exercices.find((e) => e.id === 'choisir-le-seuil')!;
  const foret = `
from sklearn.ensemble import RandomForestClassifier
foret = RandomForestClassifier(n_estimators=200, random_state=0).fit(X_train, y_train)
q = foret.predict_proba(X_val)[:, 1]
print(facture(q, y_val, choisir_seuil(q, y_val)), facture(p_val, y_val, seuil))`;
  const r = python.executer(seuil.solution + foret, [], boss.fichiers);
  expect([r.erreur, r.sortie.trim().split('\n').at(-1)]).toEqual([null, '1920 2100']);
});

it('les mesures données par la leçon 6-07 sont refaites sur les questions du boss 6', async () => {
  await python.charger(['pandas']);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-6')!;
  const mesures = lecons.find((l) => l.lecon.id === '6-07')!.lecon.fichiers['essais.csv']!;
  const refaire = `
import numpy as np
import pandas as pd

def decouper(texte):
    for signe in ".,:?'-":
        texte = texte.lower().replace(signe, " ")
    return texte.split()

pages = pd.read_csv("procedures.csv", sep=";").dropna().drop_duplicates().reset_index(drop=True)
textes = (pages["titre"] + " " + pages["texte"]).tolist()
vocab = {m: i for i, m in enumerate(dict.fromkeys(m for t in textes for m in decouper(t)))}

def compter(texte):
    v = np.zeros(len(vocab))
    for m in decouper(texte):
        if m in vocab:
            v[vocab[m]] += 1
    return v

C = np.array([compter(t) for t in textes])
rarete = np.log(len(textes) / (C > 0).sum(axis=0))
questions = pd.concat([pd.read_csv(f, sep=";") for f in ["reglage.csv", "examen.csv"]])
questions = questions[questions["page"] != "aucune"]

def rangs(poids):
    D = C * poids
    D = D / np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-9)
    liste = []
    for q, page in zip(questions["question"], questions["page"]):
        ordre = np.argsort(-(D @ (compter(q) * poids)), kind="stable")
        r = pages["id"].iloc[ordre].tolist().index(page) + 1
        liste.append(r if r <= 10 else 0)
    return liste

print("question,moteur_a,moteur_b")
for i, (a, b) in enumerate(zip(rangs(np.ones(len(vocab))), rangs(rarete)), 1):
    print(f"{i},{a},{b}")`;
  const r = python.executer(refaire, [], boss.fichiers);
  expect([r.erreur, r.sortie.trim()]).toEqual([null, mesures.trim()]);
});

const REPERE = /\\sym\{([a-z0-9-]+)\}\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g;
/** Mise en forme et signes déjà connus. Tout le reste doit être un symbole expliqué. */
const NEUTRES = /\\text\{[^{}]*\}|\\(?:begin|end)\{aligned\}|\\\\|\\(times|frac|sqrt|dots|left|right|to|Rightarrow|mid|pm|approx|neq|le|ge|qquad|quad|[,;%{} ])/g;

describe.each(fiches)('fiche $fiche.id', ({ fiche }) => {
  beforeAll(() => python.charger(fiche.bibliotheques), 60_000);
  it('annonce les bibliothèques qu’elle utilise', () => {
    const codes = [fiche.python.code, ...fiche.exercices.flatMap((e) => (estCode(e) ? [e.solution] : [])), ...fiche.revision.map((q) => q.code)];
    expect(nonAnnoncees(codes, fiche.bibliotheques)).toEqual([]);
  });
  it('explique chaque symbole qu’elle introduit', () => {
    const tout = JSON.stringify(fiche).replaceAll('\\\\', '\\');
    const cites = new Set([...tout.matchAll(REPERE)].map((m) => m[1]!));
    expect(Object.entries(symboles).filter(([id, s]) => s.fiche === fiche.id && !cites.has(id)).map(([id]) => id)).toEqual([]);
  });
  it('a ses prérequis plus tôt dans le parcours', () => {
    expect(prerequisAvant(fiche.id, fiche.prerequis)).toEqual([]);
  });
  it('ne contient aucun symbole sans définition dans ses formules', () => {
    for (const f of fiche.formules) {
      const utilises = [...f.latex.matchAll(REPERE)].map((m) => m[1]!);
      expect(new Set(utilises), f.latex).toEqual(new Set(f.symboles));
      const reste = f.latex.replace(REPERE, '').replace(NEUTRES, '');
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
  it('a au moins deux questions de révision justes par notion', () => verifierRevision(fiche.id, fiche.revision));
  it('mène à des étapes qui existent', () => {
    expect(fiche.utilite.filter((u) => !rang.has(u.vers))).toEqual([]);
  });
  it.each(fiche.exercices)('exercice $id', (exercice) => {
    if (estCode(exercice)) verifierExerciceCode(fiche.id, exercice);
    else verifierExerciceReponse(exercice);
  });
});

// Le code des notebooks utilise PyTorch : il est lancé pour de vrai par tests/notebooks/lancer.py.
describe.each(notebooks)('notebook $notebook.id', ({ notebook }) => {
  const cellules = notebook.parties.flatMap((p) => p.cellules);
  it('a ses prérequis plus tôt dans le parcours', () => {
    expect(prerequisAvant(notebook.id, notebook.prerequis)).toEqual([]);
  });
  it('annonce exactement les paquets qu’il utilise', () => {
    // mlflow n'est pas annoncé : la cellule qui s'en sert fonctionne aussi sans lui.
    const code = cellules.map((c) => (c.type === 'code' ? c.code : c.type === 'exercice' ? c.solution : '')).join('\n');
    const importes = [...code.matchAll(/^\s*(?:import|from) (torch|transformers|numpy|pandas|matplotlib|sklearn)\b/gm)].map((m) => PAQUETS[m[1]!] ?? m[1]!);
    expect([...new Set(importes)].sort()).toEqual([...notebook.paquets].sort());
  });
  it('a des exercices aux identifiants uniques', () => {
    const ids = [...cellules.flatMap((c) => (c.type === 'exercice' ? [c.id] : [])), ...notebook.exercices.map((e) => e.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('donne un fichier .ipynb sans solution, sans contrôle caché et sans résultat', () => {
    const fichier = enIpynb(notebook, 'Titre');
    const { cells, nbformat, metadata } = JSON.parse(fichier);
    expect([nbformat, metadata.language_info.name]).toEqual([4, 'python']);
    expect(new Set(cells.map((c: { id: string }) => c.id)).size).toBe(cells.length);
    const sources: string[] = cells.map((c: { source: string[] }) => c.source.join(''));
    const codes = cells.filter((c: { cell_type: string }) => c.cell_type === 'code');
    expect(codes.every((c: { outputs: unknown[]; execution_count: unknown }) => c.outputs.length === 0 && c.execution_count === null)).toBe(true);
    for (const c of cellules) {
      if (c.type === 'code') {
        expect(sources).toContain(c.code.trimEnd());
        if (c.attendu) expect(sources).not.toContain(c.attendu.trimEnd());
      }
      if (c.type === 'exercice') {
        expect(sources).toContain(c.depart.trimEnd());
        expect(sources).not.toContain(c.solution.trimEnd());
      }
    }
  });
  it('a au moins deux questions de révision justes par notion', () => verifierRevision(notebook.id, notebook.revision));
  it.each(notebook.exercices)('question $id', (exercice) => verifierExerciceReponse(exercice));
});
