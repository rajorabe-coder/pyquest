/** Texte sans accents ni majuscules, pour trouver « Écart » en tapant « ecart ». */
export const simplifier = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[’']/g, ' ');

/** Garde les éléments qui contiennent tous les mots tapés. Un « s » final tapé en trop ne gêne pas. */
export function chercher<T>(saisie: string, elements: T[], textes: (e: T) => string[]): T[] {
  const mots = simplifier(saisie).split(/\s+/).filter(Boolean).map((m) => (m.length > 3 ? m.replace(/s$/, '') : m));
  return elements.filter((e) => {
    const texte = simplifier(textes(e).join(' '));
    return mots.every((m) => texte.includes(m));
  });
}
