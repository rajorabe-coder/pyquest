// Mélange toujours identique pour un même exercice : l'apprenant retrouve les lignes à la même place.
function graine(texte: string) {
  let h = 2166136261;
  for (const c of texte) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}

/** Positions des lignes dans un ordre mélangé, jamais dans le bon ordre. */
export function melanger(id: string, nombre: number): number[] {
  const ordre = Array.from({ length: nombre }, (_, i) => i);
  let h = graine(id);
  for (let i = nombre - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((h / 2 ** 32) * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j]!, ordre[i]!];
  }
  if (ordre.every((v, i) => v === i)) ordre.reverse();
  return ordre;
}
