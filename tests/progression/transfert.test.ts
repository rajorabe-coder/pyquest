import { describe, expect, it } from 'vitest';
import { etapeVide, joursActifs, pointsTotal, type Progression, type ProgressionEtape, type SuiviExercice } from '../../src/progression/regles.ts';
import { exporter, fusionner, lireFichier, nomFichier } from '../../src/progression/transfert.ts';

const maintenant = new Date('2026-12-22T18:00:00Z');
const T = (n: number) => `2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`;
const e = (id: string, plus: Partial<ProgressionEtape>): ProgressionEtape => ({ ...etapeVide(id), ...plus });
const p = (etapes: ProgressionEtape[], reponses: Progression['reponses'] = []): Progression => ({
  etapes: Object.fromEntries(etapes.map((x) => [x.id, x])),
  reponses,
});
const r = (notion: string, n: number, juste: boolean) => ({ id: `${notion}|${T(n)}`, notion, le: T(n), juste });

const mac = p(
  [
    e('1-01', { position: 0, terminee: T(3), modifie: T(3), exercices: { a: { reussi: T(3), indices: 1, solutionVue: false } }, brouillons: { a: 'mac' } }),
    e('1-02', { position: 4, modifie: T(9), exercices: { a: { reussi: null, indices: 2, solutionVue: false } }, brouillons: { a: 'récent', b: 'x' } }),
  ],
  [r('variables', 10, true)],
);
const iphone = p(
  [
    e('1-01', { position: 2, terminee: T(5), modifie: T(5), exercices: { a: { reussi: T(5), indices: 0, solutionVue: false } } }),
    e('1-02', { position: 1, modifie: T(8), exercices: { a: { reussi: T(8), indices: 3, solutionVue: true } }, brouillons: { a: 'ancien', c: 'y' } }),
    e('1-03', { terminee: T(6), parTest: true, modifie: T(6) }),
  ],
  [r('variables', 10, true), r('calculs', 11, false)],
);

describe('export et import', () => {
  it('relit exactement ce qui a été exporté', () => {
    const { progression, exporte } = lireFichier(exporter(iphone, maintenant));
    expect(progression).toEqual(iphone);
    expect(exporte).toBe(maintenant.toISOString());
    expect(nomFichier(maintenant)).toBe('pyquest-progression-2026-12-22.json');
  });
  it('refuse avec une explication ce qui n’est pas un fichier de progression', () => {
    expect(() => lireFichier('pas du json')).toThrow(/illisible/);
    expect(() => lireFichier('[]')).toThrow(/ne vient pas de PyQuest/);
    expect(() => lireFichier('{"format":"autre"}')).toThrow(/ne vient pas de PyQuest/);
    expect(() => lireFichier('{"format":"pyquest-progression","version":99}')).toThrow(/version plus récente/);
  });
  it('ignore les morceaux abîmés sans perdre le reste', () => {
    const { progression } = lireFichier(
      JSON.stringify({
        format: 'pyquest-progression',
        version: 1,
        etapes: [
          { id: '1-01', position: -3, terminee: 'hier', exercices: { a: { reussi: T(3), indices: 99 }, 'Pas bon': {}, b: 7 }, brouillons: { a: 4, b: 'ok' }, autre: 1 },
          { id: '../x' },
          null,
        ],
        reponses: [{ notion: 'variables', le: T(3), juste: 'oui' }, { notion: 'calculs', le: T(3), juste: true, id: 'faux' }],
      }),
    );
    expect(progression.etapes).toEqual({
      '1-01': { id: '1-01', position: 0, terminee: null, exercices: { a: { reussi: T(3), indices: 3, solutionVue: false } }, brouillons: { b: 'ok' } },
    });
    expect(progression.reponses).toEqual([r('calculs', 3, true)]);
  });
});

describe('fusion', () => {
  const f = fusionner(mac, iphone);
  it('garde le meilleur de chaque exercice et la première date de fin', () => {
    expect(f.etapes['1-01']!.exercices.a).toEqual({ reussi: T(5), indices: 0, solutionVue: false, avant: T(3) });
    expect(f.etapes['1-01']!.terminee).toBe(T(3));
    expect(f.etapes['1-02']!.exercices.a!.reussi).toBe(T(8));
    expect(f.etapes['1-03']!.parTest).toBe(true);
  });
  it('garde les brouillons les plus récents, sans jeter les autres', () => {
    expect(f.etapes['1-02']).toMatchObject({ position: 4, brouillons: { a: 'récent', b: 'x', c: 'y' }, modifie: T(9) });
  });
  it('réunit les réponses sans doublon', () => {
    expect(f.reponses.map((x) => x.id).sort()).toEqual([`calculs|${T(11)}`, `variables|${T(10)}`]);
  });
  it('donne le même résultat dans les deux sens, et ne change plus si on recommence', () => {
    expect(fusionner(iphone, mac)).toEqual(f);
    expect(fusionner(f, iphone)).toEqual(f);
    expect(fusionner(f, mac)).toEqual(f);
  });
  it('une étape vraiment suivie l’emporte sur une étape validée par le test', () => {
    const suivie = p([e('1-03', { terminee: T(9), modifie: T(9) })]);
    expect(fusionner(iphone, suivie).etapes['1-03']!.parTest).toBeUndefined();
    expect(fusionner(suivie, iphone).etapes['1-03']!.parTest).toBeUndefined();
  });
  it('ne fait jamais perdre de points ni de jours actifs, quels que soient les suivis', () => {
    const dates = [null, T(2), T(4)];
    const suivis: SuiviExercice[] = [];
    for (const reussi of dates) for (const avant of dates) for (const indices of [0, 3]) for (const solutionVue of [false, true]) {
      if (reussi && avant && avant >= reussi) continue;
      suivis.push({ reussi, indices, solutionVue, ...(avant && { avant }) });
    }
    for (const a of suivis) for (const b of suivis) {
      const [pa, pb] = [p([e('1-01', { exercices: { x: a } })]), p([e('1-01', { exercices: { x: b } })])];
      const fusion = fusionner(pa, pb);
      const cas = JSON.stringify([a, b, fusion.etapes['1-01']]);
      expect(pointsTotal(fusion), cas).toBe(Math.max(pointsTotal(pa), pointsTotal(pb)));
      expect(fusionner(fusion, pb), cas).toEqual(fusion);
      expect(fusionner(pb, pa).etapes['1-01']!.exercices, cas).toEqual(fusion.etapes['1-01']!.exercices);
      expect(Boolean(fusion.etapes['1-01']!.exercices.x!.reussi), cas).toBe(Boolean(a.reussi || b.reussi));
      const premier = [...joursActifs(pa), ...joursActifs(pb)].sort()[0];
      expect([...joursActifs(fusion)].sort()[0], cas).toBe(premier);
    }
  });
});
