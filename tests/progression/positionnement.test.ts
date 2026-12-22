import { describe, expect, it } from 'vitest';
import { avancer, choisirQuestions, debut, type Avancee, type QuestionNotion } from '../../src/progression/positionnement.ts';

const q = (question: string, notion: string): QuestionNotion => ({ question, notion, choix: ['a', 'b'], bonne: 0, explication: 'x' });
const etapes = ['1-01', '1-02', '1-03', '1-04', '1-05'].map((id) => ({ id, questions: [1, 2] }));
const jouer = (reponses: boolean[]) => reponses.reduce<Avancee>((a, juste) => avancer(a, etapes, juste), debut);

describe('test de positionnement', () => {
  it('prend deux questions sur des notions différentes', () => {
    const l = [q('1', 'types'), q('2', 'types'), q('3', 'textes')];
    expect(choisirQuestions(l).map((x) => x.question)).toEqual(['1', '3']);
    expect(choisirQuestions([q('1', 'a'), q('2', 'a')]).map((x) => x.question)).toEqual(['1', '2']);
    expect(choisirQuestions([q('1', 'a')])).toHaveLength(1);
    expect(choisirQuestions([])).toEqual([]);
  });
  it('valide une étape quand ses deux réponses sont justes', () => {
    expect(jouer([true, true])).toMatchObject({ etape: 1, question: 0, validees: ['1-01'], fini: false });
    expect(jouer([true, false])).toMatchObject({ etape: 1, validees: [], echecs: 1 });
  });
  it('passe à l’étape suivante dès la première erreur, et s’arrête après trois échecs de suite', () => {
    expect(jouer([false])).toMatchObject({ etape: 1, question: 0 });
    expect(jouer([false, false, true, true, false])).toMatchObject({ echecs: 1, fini: false, validees: ['1-03'] });
    expect(jouer([true, true, false, false, true, false])).toMatchObject({ etape: 4, echecs: 3, fini: true, validees: ['1-01'] });
  });
  it('finit à la dernière étape', () => {
    expect(jouer(Array(10).fill(true))).toMatchObject({ fini: true, validees: etapes.map((e) => e.id) });
  });
});
