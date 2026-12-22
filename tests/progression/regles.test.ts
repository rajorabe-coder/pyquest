import { describe, expect, it } from 'vitest';
import {
  ajouterJours, dues, ecartJours, etapeVide, etatBadge, jour, lundi, niveau, pointsEtape, pointsExercice, pointsTotal,
  semaines, seuil, suivreNotion, suivreNotions, type Progression, type ProgressionEtape, type Reponse, type SuiviExercice,
} from '../../src/progression/regles.ts';

/** Midi, heure locale : loin des changements de jour. */
const le = (j: string, heure = 12) => new Date(`${j}T${String(heure).padStart(2, '0')}:00:00`).toISOString();
const reussi = (j: string, plus: Partial<SuiviExercice> = {}): SuiviExercice => ({ reussi: le(j, 11), indices: 0, solutionVue: false, ...plus });
const etape = (id: string, plus: Partial<ProgressionEtape>): ProgressionEtape => ({ ...etapeVide(id), ...plus });
const reponse = (notion: string, j: string, juste: boolean): Reponse => ({ id: `${notion}|${le(j)}`, notion, le: le(j), juste });
const progression = (etapes: ProgressionEtape[], reponses: Reponse[] = []): Progression => ({
  etapes: Object.fromEntries(etapes.map((e) => [e.id, e])),
  reponses,
});

describe('dates', () => {
  it('compte en jours locaux, même au changement d’heure', () => {
    expect(ajouterJours('2027-03-27', 1)).toBe('2027-03-28');
    expect(ajouterJours('2027-03-28', 1)).toBe('2027-03-29');
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01');
    expect(ajouterJours('2028-02-28', 1)).toBe('2028-02-29');
    expect(ecartJours('2027-03-27', '2027-03-29')).toBe(2);
    expect(jour(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('fait commencer la semaine le lundi', () => {
    expect(lundi('2026-12-22')).toBe('2026-12-21');
    expect(lundi('2026-12-21')).toBe('2026-12-21');
    expect(lundi('2026-12-27')).toBe('2026-12-21');
  });
});

describe('points et niveaux', () => {
  it('donne moins de points quand on est aidé, mais toujours quelque chose', () => {
    expect([0, 1, 2, 3].map((indices) => pointsExercice(reussi('2026-12-22', { indices })))).toEqual([10, 8, 6, 4]);
    expect(pointsExercice(reussi('2026-12-22', { indices: 3, solutionVue: true }))).toBe(2);
    expect(pointsExercice({ reussi: null, indices: 3, solutionVue: true })).toBe(0);
    expect(pointsExercice(reussi('2026-12-22', { indices: 1 }), true)).toBe(16);
  });
  it('ne retire rien quand on refait un exercice sans aide', () => {
    expect(pointsExercice({ reussi: null, indices: 0, solutionVue: false, avant: le('2026-12-20') })).toBe(2);
    expect(pointsExercice(reussi('2026-12-22', { avant: le('2026-12-20') }))).toBe(10);
  });
  it('récompense une étape complète, pas une étape passée ni validée par le test', () => {
    const complete = etape('1-01', { terminee: le('2026-12-22'), exercices: { a: reussi('2026-12-22'), b: reussi('2026-12-22') } });
    expect(pointsEtape(complete)).toBe(40);
    expect(pointsEtape({ ...complete, exercices: { a: reussi('2026-12-22'), b: { reussi: null, indices: 0, solutionVue: false } } })).toBe(10);
    expect(pointsEtape(etape('1-02', { terminee: le('2026-12-22'), parTest: true }))).toBe(0);
    expect(pointsTotal(progression([complete, { ...complete, id: 'boss-1' }], [reponse('x', '2026-12-22', true), reponse('x', '2026-12-23', false)]))).toBe(40 + 90 + 7);
  });
  it('monte de niveau exactement au seuil', () => {
    expect([1, 2, 3, 4, 5].map(seuil)).toEqual([0, 100, 250, 450, 700]);
    expect(niveau(99)).toMatchObject({ numero: 1, titre: 'Apprenti', depuis: 99, taille: 100 });
    expect(niveau(100)).toMatchObject({ numero: 2, titre: 'Apprenti', depuis: 0, taille: 150 });
    expect(niveau(250)).toMatchObject({ numero: 3, titre: 'Aide' });
    expect(niveau(100_000).titre).toBe('Architecte');
  });
});

describe('semaines', () => {
  const mardi = new Date(2026, 11, 22, 12);
  const actifs = (...jours: string[]) => progression([], jours.map((j) => reponse('x', j, true)));
  it('compte trois jours différents, pas trois exercices le même jour', () => {
    const p = progression([etape('1-01', { exercices: { a: reussi('2026-12-22'), b: reussi('2026-12-22'), c: reussi('2026-12-22') } })]);
    expect(semaines(p, mardi)).toMatchObject({ faits: 1, serie: 0, jours: [false, true, false, false, false, false, false] });
  });
  it('ne casse pas la série pendant la semaine en cours', () => {
    const p = actifs('2026-12-07', '2026-12-09', '2026-12-13', '2026-12-14', '2026-12-16', '2026-12-18');
    expect(semaines(p, mardi)).toMatchObject({ faits: 0, serie: 2 });
  });
  it('repart de zéro après une semaine sans travail', () => {
    const p = actifs('2026-12-07', '2026-12-09', '2026-12-13');
    expect(semaines(p, mardi).serie).toBe(0);
  });
});

describe('révisions', () => {
  const facile = etape('1-04', { terminee: le('2026-12-01'), exercices: { a: reussi('2026-12-01') } });
  const passee = etape('1-04', { terminee: le('2026-12-01'), exercices: { a: { reussi: null, indices: 0, solutionVue: false } } });
  const voir = (e: ProgressionEtape, reponses: Reponse[], aujourdhui: string) => suivreNotion('boucles', '1-04', progression([e], reponses), aujourdhui);

  it('revoit après 1 jour ce qui a posé problème, après 7 jours le reste', () => {
    expect(voir(facile, [], '2026-12-01')).toMatchObject({ etat: 'apprise', echeance: '2026-12-08' });
    expect(voir(passee, [], '2026-12-01')).toMatchObject({ etat: 'apprise', echeance: '2026-12-02' });
    expect(voir(passee, [], '2026-12-02').etat).toBe('a-revoir');
    for (const s of [{ indices: 2 }, { solutionVue: true }, { reussi: le('2026-12-05') }]) {
      expect(voir({ ...facile, exercices: { a: reussi('2026-12-01', s) } }, [], '2026-12-01').echeance).toBe('2026-12-02');
    }
  });
  it('suit les paliers 1, 3, 7 puis 21 jours, puis s’arrête', () => {
    const r: Reponse[] = [];
    const dates = ['2026-12-02', '2026-12-05', '2026-12-12', '2027-01-02'];
    for (const d of dates) {
      expect(voir(passee, r, d)).toMatchObject({ etat: 'a-revoir', echeance: d });
      r.push(reponse('boucles', d, true));
    }
    expect(voir(passee, r, '2027-06-01')).toMatchObject({ etat: 'acquise', echeance: null, reponses: 4 });
  });
  it('revient à 1 jour après une erreur', () => {
    const r = [reponse('boucles', '2026-12-08', true), reponse('boucles', '2026-12-29', false)];
    expect(voir(facile, r.slice(0, 1), '2026-12-08')).toMatchObject({ etat: 'acquise', echeance: '2026-12-29' });
    expect(voir(facile, r, '2026-12-29')).toMatchObject({ etat: 'a-revoir', echeance: '2026-12-30' });
  });
  it('ne repousse pas une révision grâce à un entraînement en avance', () => {
    expect(voir(facile, [reponse('boucles', '2026-12-03', true)], '2026-12-03')).toMatchObject({ etat: 'apprise', echeance: '2026-12-08' });
    expect(voir(facile, [reponse('boucles', '2026-12-03', false)], '2026-12-03')).toMatchObject({ etat: 'a-revoir', echeance: '2026-12-04' });
  });
  it('reste due si on est en retard, la plus ancienne d’abord', () => {
    const p = progression([facile, etape('1-01', { terminee: le('2026-11-20'), exercices: { a: reussi('2026-11-20') } })]);
    const suivis = suivreNotions([{ id: '1-01', enseigne: ['variables', 'calculs'] }, { id: '1-04', enseigne: ['boucles'] }, { id: '1-05', enseigne: ['listes'] }], p, new Date(2026, 11, 22));
    expect(dues(suivis, new Date(2026, 11, 22)).map((s) => s.notion)).toEqual(['variables', 'calculs', 'boucles']);
    expect(suivis.at(-1)!.etat).toBe('a-decouvrir');
  });
});

describe('badges', () => {
  const badge = { id: 'b', nom: 'B', competence: 'c', notions: ['boucles'] };
  const etapes = [{ id: '1-04', enseigne: ['boucles'] }];
  const etat = (e: Partial<ProgressionEtape>, r: Reponse[] = []) => {
    const p = progression([etape('1-04', e)], r);
    return etatBadge(badge, suivreNotions(etapes, p, new Date(2026, 11, 22)), p).etat;
  };
  const terminee = le('2026-12-10');
  it('demande des exercices réussis sans la solution', () => {
    expect(etat({ exercices: { a: reussi('2026-12-10') } })).toBe('a-gagner');
    expect(etat({ terminee, exercices: { a: reussi('2026-12-10', { indices: 3 }) } })).toBe('obtenu');
    expect(etat({ terminee, exercices: { a: reussi('2026-12-10', { solutionVue: true }) } })).toBe('a-gagner');
    expect(etat({ terminee, exercices: {} })).toBe('a-gagner');
  });
  it('s’obtient aussi par une révision réussie, qui le confirme', () => {
    expect(etat({ terminee, parTest: true })).toBe('a-gagner');
    expect(etat({ terminee, parTest: true }, [reponse('boucles', '2026-12-18', true)])).toBe('confirme');
    expect(etat({ terminee, exercices: { a: reussi('2026-12-10') } }, [reponse('boucles', '2026-12-18', true)])).toBe('confirme');
  });
  it('de boss demande tout le projet sans la solution', () => {
    const b = { id: 'c', nom: 'C', competence: 'c', notions: [], boss: 'boss-1' };
    const avec = (e: Partial<ProgressionEtape>) => etatBadge(b, [], progression([etape('boss-1', e)])).etat;
    expect(avec({ terminee, exercices: { a: reussi('2026-12-10'), b: { reussi: null, indices: 0, solutionVue: false } } })).toBe('a-gagner');
    expect(avec({ terminee, exercices: { a: reussi('2026-12-10') } })).toBe('confirme');
  });
});
