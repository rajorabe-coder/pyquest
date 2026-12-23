import { expect, it } from 'vitest';
import { chercher, simplifier } from '../../src/contenu/recherche.ts';

const trouver = (saisie: string, textes: string[]) => chercher(saisie, textes, (t) => [t]);
const TEXTES = ['Écart-type', 'Vecteurs et normes', 'Loi de Poisson', 'Dérivée d’une puissance'];

it('ignore accents, majuscules et apostrophes courbes', () => {
  expect(simplifier('Dérivée d’ŒUF')).toBe('derivee d oeuf');
  expect(trouver('ecart', TEXTES)).toEqual(['Écart-type']);
  expect(trouver("DERIVEE d'une", TEXTES)).toEqual(['Dérivée d’une puissance']);
});

it('demande tous les mots, dans n’importe quel ordre', () => {
  expect(trouver('type ecart', TEXTES)).toEqual(['Écart-type']);
  expect(trouver('loi vecteur', TEXTES)).toEqual([]);
});

it('accepte un pluriel tapé en trop, et rend tout si rien n’est tapé', () => {
  expect(trouver('écarts types', TEXTES)).toEqual(['Écart-type']);
  expect(trouver('  ', TEXTES)).toEqual(TEXTES);
});
