// Transforme un notebook écrit en YAML en fichier .ipynb, lisible par VS Code, Jupyter et Microsoft Fabric.
import type { Notebook } from '../schemas/contenu.ts';

interface Cellule {
  id: string;
  cell_type: 'markdown' | 'code';
  metadata: object;
  source: string[];
  execution_count?: null;
  outputs?: [];
}

/** Le format .ipynb veut une liste de lignes, chacune avec son retour à la ligne, sauf la dernière. */
const enLignes = (texte: string) => texte.trimEnd().split(/(?<=\n)/);

export const nomNotebook = (id: string) => `pyquest-${id}.ipynb`;

/** Le fichier donné à l'apprenant : aucun résultat ni aucune solution dedans, il les produira lui-même. */
export function enIpynb(n: Notebook, titre: string): string {
  const cellules: Cellule[] = [];
  const texte = (t: string) => cellules.push({ id: `c${cellules.length}`, cell_type: 'markdown', metadata: {}, source: enLignes(t) });
  const code = (c: string) => cellules.push({ id: `c${cellules.length}`, cell_type: 'code', metadata: {}, source: enLignes(c), execution_count: null, outputs: [] });

  texte(`# ${titre}\n\n${n.but}`);
  texte('Lance les cellules **dans l’ordre**, avec Maj + Entrée. Les solutions expliquées sont dans l’app PyQuest.');
  code(`# Si la cellule suivante dit « No module named », enlève le # ci-dessous,\n# lance cette cellule une fois, puis redémarre le noyau.\n# %pip install ${n.paquets.join(' ')}`);
  for (const partie of n.parties) {
    texte(`## ${partie.titre}`);
    for (const c of partie.cellules) {
      if (c.type === 'texte') texte(c.texte);
      else if (c.type === 'code') code(c.code);
      else {
        texte(`### Exercice : ${c.titre}\n\n${c.consigne}\n\n${c.indices.map((t, i) => `<details><summary>Indice ${i + 1}</summary>\n\n${t}\n\n</details>`).join('\n')}`);
        code(c.depart);
        code(`# Contrôle : lance cette cellule sans la modifier.\n${c.controle.trimEnd()}\nprint("Réussi !")`);
      }
    }
  }
  texte(`## En trois lignes\n\n${n.resume.map((l) => `- ${l}`).join('\n')}\n\nRetourne dans l’app PyQuest pour les questions et les points.`);
  return `${JSON.stringify(
    {
      cells: cellules,
      metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' }, language_info: { name: 'python' } },
      nbformat: 4,
      nbformat_minor: 5,
    },
    null,
    1,
  )}\n`;
}
