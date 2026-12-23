/** Typographie française : espaces insécables devant « : ; ? ! » et apostrophes courbes. Jamais dans le code. */
export function typographie(texte: string): string {
  return texte
    .replace(/ (?=[:;?!»%€])/g, '\u00a0')
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')
    .replace(/« /g, '«\u00a0')
    .replace(/(\p{L})'/gu, '$1’');
}

/** Décalage de la suite d'une ligne trop longue. Il est limité : sur iPhone, un grand décalage ne laisserait plus de place au texte. */
export const retraitDeSuite = (ligne: string) => `${Math.min(/^ */.exec(ligne)![0].length, 12) + 2}ch`;
