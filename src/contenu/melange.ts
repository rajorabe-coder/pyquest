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

/** Positions des réponses dans un ordre neuf à chaque affichage : on retient la réponse, pas sa place. */
export function melangerChoix(choix: string[], hasard: () => number = Math.random): number[] {
  const ordre = choix.map((_, i) => i);
  // « Ligne 1, Ligne 2, Ligne 3 » se lit dans l'ordre.
  if (choix.every((c) => /^Ligne \d+$/.test(c))) return ordre;
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j]!, ordre[i]!];
  }
  return ordre;
}
