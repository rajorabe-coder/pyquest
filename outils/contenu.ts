// Extension Vite : transforme chaque fichier YAML de contenu/ en données validées.
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import { prettifyError } from 'zod';
import { schemaPour } from '../src/schemas/contenu.ts';

export function contenu(): Plugin {
  return {
    name: 'pyquest-contenu',
    transform: {
      filter: { id: /\.yaml$/ },
      handler(code, id) {
        const resultat = schemaPour(id).safeParse(parse(code));
        if (!resultat.success) this.error(`Contenu invalide : ${id}\n${prettifyError(resultat.error)}`);
        return { code: `export default ${JSON.stringify(resultat.data)}`, map: null, moduleType: 'js' };
      },
    },
  };
}
